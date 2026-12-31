import { create } from 'zustand';
import { authService } from '../services/authService';
import { chatService } from '../services/chatService';
import { socketService } from '../services/socketService';
import { webrtcService } from '../services/webrtcService';
import { startRingtone, stopRingtone } from '../utils/ringtone';

function getInitials(name = '') {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'LC'
  );
}

const palette = ['#071D70', '#172D75', '#2949A6', '#FF7A18', '#0D1740'];

function formatTime(dateInput) {
  if (!dateInput) return 'Just now';
  try {
    return new Date(dateInput).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  } catch {
    return 'Just now';
  }
}

function getCurrentUserId() {
  try {
    const raw = localStorage.getItem('lee_chat_auth_session');
    if (raw) return JSON.parse(raw)?.user?.id || null;
  } catch {
    // ignore
  }
  return null;
}

function mapMessage(msg, participants = [], currentUserId = null) {
  const senderId = String(msg.senderId?._id ?? msg.senderId);
  const participant = participants.find(
    (p) => String(p.userId?._id ?? p.userId) === senderId
  );
  const senderName =
    msg.senderId?.displayName ||
    msg.senderId?.username ||
    participant?.userId?.displayName ||
    participant?.userId?.username ||
    'User';

  let replyTo = null;
  if (msg.replyToMessageId && typeof msg.replyToMessageId === 'object') {
    const r = msg.replyToMessageId;
    replyTo = {
      id: r._id || r.id,
      senderName: r.senderId?.displayName || r.senderId?.username || 'User',
      text: r.deletedForEveryoneAt
        ? 'This message was deleted'
        : r.encryptedPayload?.ciphertext || '',
    };
  }

  const myId = currentUserId || getCurrentUserId();
  const starred = Array.isArray(msg.starredBy)
    ? msg.starredBy.some((id) => String(id) === String(myId))
    : false;

  return {
    id: msg._id || msg.id,
    clientMessageId: msg.clientMessageId || null,
    dateGroup: 'Today',
    senderId,
    senderName,
    text: msg.deletedForEveryoneAt
      ? 'This message was deleted'
      : msg.encryptedPayload?.ciphertext || '',
    time: formatTime(msg.createdAt),
    status: msg.readBy?.length ? 'read' : msg.deliveredTo?.length ? 'delivered' : 'sent',
    attachment: msg.attachment?.attachmentId ? msg.attachment : null,
    replyTo,
    reactions: (msg.reactions || []).map((r) => r.emoji),
    starred,
  };
}

function mapConversation(conv, currentUserId, groupMap = new Map(), idx = 0) {
  const isGroup = conv.type === 'group';
  const group = isGroup && conv.groupId ? groupMap.get(String(conv.groupId)) : null;

  const otherParticipant = !isGroup
    ? conv.participants?.find(
        (p) => String(p.userId?._id ?? p.userId) !== String(currentUserId)
      )
    : null;

  const otherUser = otherParticipant?.userId;
  const peerUserId = !isGroup && otherUser?._id ? String(otherUser._id) : null;
  const name = isGroup
    ? group?.name || 'Group Chat'
    : otherUser?.displayName || otherUser?.username || 'Direct Chat';

  const selfState = conv.selfState || {};
  const isOnline = isGroup ? false : Boolean(otherUser?.isOnline);

  return {
    id: conv._id,
    peerUserId,
    groupId: conv.groupId || null,
    type: isGroup ? 'group' : 'personal',
    name,
    initials: getInitials(name),
    avatarColor: palette[idx % palette.length],
    online: isOnline,
    lastSeen: isGroup
      ? `${conv.participants?.length || 1} members`
      : isOnline
        ? 'Online'
        : otherUser?.lastSeenAt
          ? `Last seen ${formatTime(otherUser.lastSeenAt)}`
          : 'Offline',
    pinned: Boolean(selfState.isPinned),
    muted: Boolean(selfState.mutedUntil),
    archived: Boolean(selfState.isArchived),
    unreadCount: selfState.unreadCount || 0,
    lastMessageTime: formatTime(conv.lastMessageAt || conv.updatedAt),
    description: group?.description || '',
    members: isGroup
      ? (conv.participants || []).map((p) => ({
          id: String(p.userId?._id ?? p.userId),
          name: p.userId?.displayName || p.userId?.username || 'Member',
          role: p.role === 'owner' || p.role === 'admin' ? 'Admin' : 'Member',
          initials: getInitials(p.userId?.displayName || p.userId?.username || 'M'),
          online: true,
        }))
      : undefined,
    messages: [],
    _rawParticipants: conv.participants || [],
  };
}

let boundSocket = null;

export const useChatStore = create((set, get) => ({
  conversations: [],
  activeConversationId: null,
  contacts: [],
  calls: [],
  devices: [],
  activeCall: null,
  localStream: null,
  remoteStream: null,
  pendingOffer: null,
  typingConvId: null,
  toasts: [],
  settings: {
    lastSeen: 'Everyone',
    onlineVisibility: 'Everyone',
    profilePhotoVisibility: 'My Contacts',
    readReceipts: true,
    twoFactorEnabled: true,
    securityNotifications: true,
    messageNotifications: true,
    groupNotifications: true,
    soundEnabled: true,
    desktopNotifications: false,
    blockedUsers: [],
  },

  resetStore: () => {
    boundSocket = null;
    set({
      conversations: [],
      activeConversationId: null,
      contacts: [],
      calls: [],
      devices: [],
      activeCall: null,
      typingConvId: null,
    });
  },

  hydrateFromBackend: async () => {
    if (!authService.getAccessToken()) return;
    const currentUserId = getCurrentUserId();

    const [convRes, groupRes, contactRes, deviceRes, callRes, privacyRes] =
      await Promise.allSettled([
        chatService.fetchConversations(),
        chatService.fetchGroups(),
        chatService.fetchContacts(),
        chatService.fetchDevices(),
        chatService.fetchCalls(),
        chatService.getPrivacySettings(),
      ]);

    const groupMap = new Map();
    if (groupRes.status === 'fulfilled') {
      for (const g of groupRes.value?.groups || []) {
        groupMap.set(String(g._id), g);
      }
    }

    if (convRes.status === 'fulfilled') {
      const rawConvs = convRes.value?.conversations || [];
      const mappedConvs = rawConvs.map((c, idx) =>
        mapConversation(c, currentUserId, groupMap, idx)
      );
      const firstId = mappedConvs[0]?.id || null;
      set({
        conversations: mappedConvs,
        activeConversationId: firstId,
      });

      if (firstId) {
        get().selectConversation(firstId);
      }
    }

    if (contactRes.status === 'fulfilled') {
      const mappedContacts = (contactRes.value?.contacts || []).map((c, idx) => {
        const u = c.contactUserId || {};
        const name = c.nickname || u.displayName || u.username || 'Contact';
        return {
          id: String(u._id || c._id),
          name,
          username: u.username ? `@${u.username}` : '@user',
          initials: getInitials(name),
          avatarColor: palette[idx % palette.length],
          online: Boolean(u.isOnline),
          lastSeen: u.isOnline
            ? 'Online'
            : u.lastSeenAt
              ? `Last seen ${formatTime(u.lastSeenAt)}`
              : 'Offline',
          about: u.bio || 'Using Lee Chat',
          phone: '',
          email: '',
        };
      });
      set({ contacts: mappedContacts });
    }

    if (deviceRes.status === 'fulfilled') {
      const mappedDevices = (deviceRes.value?.devices || []).map((d) => ({
        id: d._id,
        name: d.deviceName,
        os: d.platform,
        category: d.platform === 'web' ? 'Browser' : 'Mobile',
        isCurrent: Boolean(d.isCurrent),
        status: d.isCurrent ? 'Current session' : 'Active',
        online: true,
        location: d.ipAddress || 'Active session',
        lastActive: formatTime(d.lastActiveAt),
      }));
      set({ devices: mappedDevices });
    }

    if (callRes.status === 'fulfilled') {
      const mappedCalls = (callRes.value?.calls || []).map((c) => {
        const isOutgoing = String(c.callerId?._id ?? c.callerId) === String(currentUserId);
        const peer = isOutgoing ? c.calleeIds?.[0] : c.callerId;
        const peerName = peer?.displayName || peer?.username || 'User';
        return {
          id: c._id,
          contactId: String(peer?._id ?? peer ?? ''),
          name: peerName,
          initials: getInitials(peerName),
          avatarColor: '#172D75',
          direction: isOutgoing ? 'outgoing' : 'incoming',
          media: c.callType,
          status: c.status,
          duration: c.durationSeconds ? `${c.durationSeconds}s` : c.status,
          timestamp: formatTime(c.createdAt),
        };
      });
      set({ calls: mappedCalls });
    }

    if (privacyRes.status === 'fulfilled' && privacyRes.value?.privacy) {
      const p = privacyRes.value.privacy;
      const cap = (v) =>
        v === 'nobody' ? 'Nobody' : v === 'contacts' ? 'My Contacts' : 'Everyone';
      set((state) => ({
        settings: {
          ...state.settings,
          lastSeen: cap(p.lastSeenVisibility),
          onlineVisibility: cap(p.onlineVisibility),
          profilePhotoVisibility: cap(p.profilePhotoVisibility),
          readReceipts: Boolean(p.readReceipts),
        },
      }));
    }

    // Ensure real-time Socket.IO listeners are bound if socket is already connected
    get().bindSocketListeners();
  },

  bindSocketListeners: () => {
    // Bind real-time Socket.IO listeners whenever a new socket instance is created
    if (socketService.socket && boundSocket !== socketService.socket) {
      boundSocket = socketService.socket;

      socketService.on('message:new', ({ message }) => {
        if (!message) return;
        const convId = String(message.conversationId);
        const existingConv = get().conversations.find((c) => c.id === convId);

        if (!existingConv) {
          // New conversation started by another user — hydrate so it appears immediately
          get().hydrateFromBackend();
          return;
        }

        const myId = getCurrentUserId();
        const isIncoming = String(message.senderId?._id ?? message.senderId) !== String(myId);
        const isViewingConv = get().activeConversationId === convId;

        set((state) => ({
          conversations: state.conversations.map((c) => {
            if (c.id !== convId) return c;

            // Deduplicate against both server _id and optimistic clientMessageId
            const matchIdx = c.messages.findIndex(
              (m) =>
                m.id === message._id ||
                (message.clientMessageId &&
                  (m.id === message.clientMessageId ||
                    m.clientMessageId === message.clientMessageId)),
            );

            const mapped = mapMessage(message, c._rawParticipants);
            if (matchIdx >= 0) {
              const updatedMessages = [...c.messages];
              updatedMessages[matchIdx] = mapped;
              return {
                ...c,
                messages: updatedMessages,
                lastMessageTime: mapped.time,
              };
            }

            return {
              ...c,
              messages: [...c.messages, mapped],
              lastMessageTime: mapped.time,
              unreadCount: isViewingConv ? 0 : c.unreadCount + 1,
            };
          }),
        }));

        if (isIncoming && authService.getAccessToken()) {
          if (isViewingConv) {
            chatService.markConversationRead(convId, message._id).catch(() => {});
          } else {
            socketService.emit('message:delivered', { messageId: message._id });
          }
        }
      });

      socketService.on('message:status', ({ conversationId, messageId, status, userId }) => {
        if (!conversationId || !status) return;
        const myId = getCurrentUserId();
        if (String(userId) === String(myId)) return;

        set((state) => ({
          conversations: state.conversations.map((c) => {
            if (c.id !== String(conversationId)) return c;
            return {
              ...c,
              messages: c.messages.map((m) => {
                if (String(m.senderId) !== String(myId)) return m;
                if (status === 'read') {
                  return { ...m, status: 'read' };
                }
                if (status === 'delivered' && m.id === messageId && m.status === 'sent') {
                  return { ...m, status: 'delivered' };
                }
                return m;
              }),
            };
          }),
        }));
      });

      socketService.on('typing:update', ({ conversationId, isTyping }) => {
        set({ typingConvId: isTyping ? conversationId : null });
      });

      socketService.on('message:reaction', ({ conversationId, messageId, reactions }) => {
        set((state) => ({
          conversations: state.conversations.map((c) => {
            if (c.id !== conversationId) return c;
            return {
              ...c,
              messages: c.messages.map((m) =>
                m.id === messageId
                  ? { ...m, reactions: (reactions || []).map((r) => r.emoji) }
                  : m
              ),
            };
          }),
        }));
      });

      socketService.on('presence:snapshot', ({ userIds }) => {
        if (!Array.isArray(userIds)) return;
        const onlineSet = new Set(userIds.map(String));
        set((state) => ({
          conversations: state.conversations.map((c) => {
            if (c.type === 'group' || !c.peerUserId) return c;
            const isOnline = onlineSet.has(c.peerUserId);
            return {
              ...c,
              online: isOnline,
              lastSeen: isOnline ? 'Online' : c.lastSeen === 'Online' ? 'Offline' : c.lastSeen,
            };
          }),
          contacts: state.contacts.map((cnt) => {
            const isOnline = onlineSet.has(String(cnt.id));
            return {
              ...cnt,
              online: isOnline,
              lastSeen: isOnline ? 'Online' : cnt.lastSeen === 'Online' ? 'Offline' : cnt.lastSeen,
            };
          }),
        }));
      });

      socketService.on('presence:update', ({ userId, status, lastSeenAt }) => {
        if (!userId) return;
        const isOnline = status === 'online';
        const nextLastSeen = isOnline
          ? 'Online'
          : lastSeenAt
            ? `Last seen ${formatTime(lastSeenAt)}`
            : 'Offline';

        set((state) => ({
          conversations: state.conversations.map((c) =>
            c.type === 'personal' && c.peerUserId === String(userId)
              ? { ...c, online: isOnline, lastSeen: nextLastSeen }
              : c
          ),
          contacts: state.contacts.map((cnt) =>
            String(cnt.id) === String(userId)
              ? { ...cnt, online: isOnline, lastSeen: nextLastSeen }
              : cnt
          ),
        }));
      });

      socketService.on('device:revoked', () => {
        get().addToast('This device session was revoked', 'error');
      });

      socketService.on('conversation:update', ({ conversationId }) => {
        const exists = get().conversations.some((c) => c.id === String(conversationId));
        if (!exists) {
          get().hydrateFromBackend();
        }
      });

      socketService.on('call:incoming', ({ call }) => {
        if (!call) return;
        const callerName = call.callerId?.displayName || call.callerId?.username || 'Incoming Call';
        const callRecord = {
          id: call._id,
          contactId: String(call.callerId?._id ?? call.callerId),
          name: callerName,
          initials: getInitials(callerName),
          avatarColor: '#172D75',
          direction: 'incoming',
          media: call.callType,
          status: 'ringing',
          duration: 'Ringing',
          timestamp: 'Just now',
        };
        startRingtone('incoming');
        set((state) => ({
          activeCall: { ...callRecord, media: call.callType },
          calls: [callRecord, ...state.calls],
        }));
      });

      socketService.on('call:offer', async ({ callId, fromUserId, sdp, media }) => {
        if (!sdp) return;
        const offer = { callId, fromUserId, sdp, media };
        set({ pendingOffer: offer });

        // If user already clicked Accept before the caller's webcam offer arrived, complete WebRTC now
        const active = get().activeCall;
        if (active && active.status === 'ongoing' && !webrtcService.pc) {
          try {
            await webrtcService.acceptIncomingCall({
              targetUserId: fromUserId || active.contactId,
              callId: active.id,
              offerSdp: sdp,
              media: active.media,
              onLocalStream: (stream) => set({ localStream: stream }),
              onRemoteStream: (stream) => set({ remoteStream: stream }),
            });
          } catch (err) {
            get().addToast(err.message || 'Could not access microphone/camera', 'error');
            get().endCall();
          }
        }
      });

      socketService.on('call:answer', async ({ sdp }) => {
        if (!sdp) return;
        stopRingtone();
        set((state) => ({
          activeCall: state.activeCall ? { ...state.activeCall, status: 'ongoing' } : null,
        }));
        await webrtcService.handleRemoteAnswer(sdp);
      });

      socketService.on('call:ice-candidate', async ({ candidate, callId }) => {
        await webrtcService.handleRemoteIceCandidate(candidate, callId);
      });

      socketService.on('call:status', ({ call }) => {
        if (!call) return;
        if (call.status === 'ongoing') {
          stopRingtone();
          set((state) => ({
            activeCall:
              state.activeCall?.id === call._id
                ? { ...state.activeCall, status: 'ongoing' }
                : state.activeCall,
          }));
        }
        if (['ended', 'missed', 'rejected'].includes(call.status)) {
          stopRingtone();
          webrtcService.cleanup();
          set((state) => ({
            activeCall: state.activeCall?.id === call._id ? null : state.activeCall,
            localStream: null,
            remoteStream: null,
            pendingOffer: null,
          }));
        }
      });
    }
  },

  addToast: (message, tone = 'info') => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    set((state) => ({ toasts: [...state.toasts, { id, message, tone }] }));
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, 3200);
  },

  dismissToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

  selectConversation: async (id) => {
    set((state) => ({
      activeConversationId: id,
      conversations: state.conversations.map((c) =>
        c.id === id ? { ...c, unreadCount: 0 } : c
      ),
    }));

    if (!authService.getAccessToken() || !id || String(id).startsWith('conv_')) return;

    try {
      const res = await chatService.fetchMessages(id);
      const conv = get().conversations.find((c) => c.id === id);
      const mapped = (res?.messages || []).map((m) =>
        mapMessage(m, conv?._rawParticipants || [])
      );
      set((state) => ({
        conversations: state.conversations.map((c) =>
          c.id === id ? { ...c, messages: mapped } : c
        ),
      }));
      const lastMsg = mapped[mapped.length - 1];
      chatService.markConversationRead(id, lastMsg?.id).catch(() => {});
    } catch {
      // ignore
    }
  },

  sendMessage: async (convId, { text, attachment = null, replyTo = null, sender }) => {
    const now = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const clientMessageId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const newMessage = {
      id: clientMessageId,
      clientMessageId,
      dateGroup: 'Today',
      senderId: sender.id,
      senderName: sender.fullName,
      text,
      time: now,
      status: 'sent',
      attachment,
      replyTo,
      reactions: [],
      starred: false,
    };

    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === convId
          ? {
              ...c,
              messages: [...c.messages, newMessage],
              lastMessageTime: now,
              unreadCount: 0,
            }
          : c
      ),
    }));

    if (!authService.getAccessToken() || String(convId).startsWith('conv_')) {
      return;
    }

    try {
      let messageType = 'text';
      let ciphertext = text || '';
      let attachmentMeta = null;

      if (attachment?.file) {
        const uploadRes = await chatService.uploadMedia(convId, attachment.file);
        const att = uploadRes?.attachment;
        messageType = attachment.kind === 'image' ? 'image' : attachment.kind === 'audio' ? 'voice' : 'document';
        ciphertext = text || `[Attachment: ${att?.originalName || attachment.name}]`;
        if (att?._id) {
          attachmentMeta = {
            attachmentId: att._id,
            kind: attachment.kind,
            name: att.originalName || attachment.name,
            size: attachment.size,
            mimeType: att.mimeType,
          };
        }
      } else if (attachment) {
        messageType = attachment.kind === 'audio' ? 'voice' : 'document';
        ciphertext = text || attachment.name || '[attachment]';
      }

      const res = await chatService.sendMessage(convId, {
        clientMessageId,
        messageType,
        encryptedPayload: {
          ciphertext,
        },
        ...(attachmentMeta ? { attachment: attachmentMeta } : {}),
        ...(replyTo?.id ? { replyToMessageId: replyTo.id } : {}),
      });

      const saved = res?.message;
      if (saved?._id) {
        set((state) => ({
          conversations: state.conversations.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === clientMessageId
                      ? { ...m, id: saved._id, ...(attachmentMeta ? { attachment: attachmentMeta } : {}) }
                      : m
                  ),
                }
              : c
          ),
        }));
      }
    } catch (err) {
      get().addToast(err.message || 'Failed to send message', 'error');
    }
  },

  toggleReaction: async (convId, msgId, emoji) => {
    set((state) => ({
      conversations: state.conversations.map((c) => {
        if (c.id !== convId) return c;
        return {
          ...c,
          messages: c.messages.map((m) => {
            if (m.id !== msgId) return m;
            const exists = m.reactions?.includes(emoji);
            return {
              ...m,
              reactions: exists
                ? m.reactions.filter((r) => r !== emoji)
                : [...(m.reactions || []), emoji],
            };
          }),
        };
      }),
    }));

    if (authService.getAccessToken() && !String(msgId).startsWith('msg_')) {
      chatService.toggleReaction(msgId, emoji).catch(() => {});
    }
  },

  toggleStarMessage: (convId, msgId) => {
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id !== convId
          ? c
          : {
              ...c,
              messages: c.messages.map((m) =>
                m.id === msgId ? { ...m, starred: !m.starred } : m
              ),
            }
      ),
    }));
    if (authService.getAccessToken() && !String(msgId).startsWith('msg_')) {
      chatService.toggleStarMessage(msgId).catch(() => {});
    }
    get().addToast('Updated starred messages', 'success');
  },

  togglePinConversation: (convId) => {
    const conv = get().conversations.find((c) => c.id === convId);
    const nextPinned = !conv?.pinned;
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === convId ? { ...c, pinned: nextPinned } : c
      ),
    }));
    if (authService.getAccessToken() && !String(convId).startsWith('conv_')) {
      chatService.updateConversationPreferences(convId, { isPinned: nextPinned }).catch(() => {});
    }
  },

  toggleMuteConversation: (convId) => {
    const conv = get().conversations.find((c) => c.id === convId);
    const nextMuted = !conv?.muted;
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === convId ? { ...c, muted: nextMuted } : c
      ),
    }));
    if (authService.getAccessToken() && !String(convId).startsWith('conv_')) {
      const mutedUntil = nextMuted ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() : null;
      chatService.updateConversationPreferences(convId, { mutedUntil }).catch(() => {});
    }
  },

  toggleArchiveConversation: (convId) => {
    const conv = get().conversations.find((c) => c.id === convId);
    const nextArchived = !conv?.archived;
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === convId ? { ...c, archived: nextArchived } : c
      ),
    }));
    if (authService.getAccessToken() && !String(convId).startsWith('conv_')) {
      chatService.updateConversationPreferences(convId, { isArchived: nextArchived }).catch(() => {});
    }
    get().addToast('Conversation archive status updated', 'info');
  },

  createConversation: async ({
    name,
    type = 'personal',
    description = '',
    members = [],
    participantId = null,
  }) => {
    if (!authService.getAccessToken()) {
      get().addToast('Please sign in first', 'error');
      return null;
    }

    try {
      if (type === 'group') {
        const memberIds = members.map((m) => m.id).filter(Boolean);
        const res = await chatService.createGroup({ name, description, memberIds });
        const g = res?.group;
        if (g) {
          await get().hydrateFromBackend();
          set({ activeConversationId: g.conversationId });
          get().addToast(`Created group "${name}"`, 'success');
          return g.conversationId;
        }
        return null;
      }

      let targetUserId = participantId;
      let targetDisplayName = name;

      if (!targetUserId) {
        const searchRes = await chatService.searchUsers(name.replace(/^@/, ''));
        const foundUser = searchRes?.users?.[0];
        if (!foundUser?._id) {
          get().addToast(`No user found matching "${name}"`, 'error');
          return null;
        }
        targetUserId = foundUser._id;
        targetDisplayName = foundUser.displayName || foundUser.username;
      }

      const convRes = await chatService.createDirectConversation(targetUserId);
      const conv = convRes?.conversation;
      if (conv?._id) {
        await get().hydrateFromBackend();
        set({ activeConversationId: conv._id });
        get().addToast(`Started chat with "${targetDisplayName}"`, 'success');
        return conv._id;
      }
      return null;
    } catch (err) {
      get().addToast(err.message || 'Could not create conversation', 'error');
      return null;
    }
  },

  addGroupMember: async (convId, member) => {
    const conv = get().conversations.find((c) => c.id === convId);
    if (authService.getAccessToken() && conv?.groupId && member?.id) {
      try {
        await chatService.addGroupMembers(conv.groupId, [member.id]);
      } catch (err) {
        get().addToast(err.message || 'Failed to add member', 'error');
        return;
      }
    }
    set((state) => ({
      conversations: state.conversations.map((c) => {
        if (c.id !== convId || c.type !== 'group') return c;
        const exists = c.members?.some((m) => m.id === member.id);
        if (exists) return c;
        return {
          ...c,
          members: [...(c.members || []), { ...member, role: 'Member' }],
        };
      }),
    }));
    get().addToast(`Added ${member.name} to group`, 'success');
  },

  removeGroupMember: async (convId, memberId) => {
    const conv = get().conversations.find((c) => c.id === convId);
    if (authService.getAccessToken() && conv?.groupId) {
      try {
        await chatService.removeGroupMember(conv.groupId, memberId);
      } catch (err) {
        get().addToast(err.message || 'Failed to remove member', 'error');
        return;
      }
    }
    set((state) => ({
      conversations: state.conversations.map((c) => {
        if (c.id !== convId || c.type !== 'group') return c;
        return {
          ...c,
          members: (c.members || []).filter((m) => m.id !== memberId),
        };
      }),
    }));
    get().addToast('Removed member from group', 'info');
  },

  addContact: async ({ name }) => {
    if (!authService.getAccessToken()) {
      get().addToast('Please sign in first', 'error');
      return;
    }

    try {
      const searchRes = await chatService.searchUsers(name.replace(/^@/, ''));
      const found = searchRes?.users?.[0];
      if (!found?._id) {
        get().addToast(`No user found matching "${name}"`, 'error');
        return;
      }
      await chatService.addContact({ contactUserId: found._id, nickname: name });
      await get().hydrateFromBackend();
      get().addToast(`Added ${name} to contacts`, 'success');
    } catch (err) {
      get().addToast(err.message || 'Could not add contact', 'error');
    }
  },

  startCall: async ({ contactId, name, initials, avatarColor, media }) => {
    let callId = `call_${Date.now()}`;
    if (authService.getAccessToken() && contactId && !String(contactId).startsWith('cnt_')) {
      try {
        const res = await chatService.startCall({
          calleeIds: [contactId],
          callType: media === 'video' ? 'video' : 'audio',
        });
        if (res?.call?._id) callId = res.call._id;
      } catch (err) {
        get().addToast(err.message || 'Could not start call', 'error');
        return;
      }
    }

    const callRecord = {
      id: callId,
      contactId,
      name,
      initials,
      avatarColor,
      direction: 'outgoing',
      media,
      status: 'ringing',
      duration: 'Calling',
      timestamp: 'Just now',
    };
    startRingtone('outgoing');
    set((state) => ({
      activeCall: { ...callRecord, media },
      calls: [callRecord, ...state.calls],
    }));

    if (contactId && !String(contactId).startsWith('cnt_')) {
      try {
        await webrtcService.startOutgoingCall({
          targetUserId: contactId,
          callId,
          media,
          onLocalStream: (stream) => set({ localStream: stream }),
          onRemoteStream: (stream) => set({ remoteStream: stream }),
        });
      } catch (err) {
        stopRingtone();
        webrtcService.cleanup();
        set({ activeCall: null, localStream: null, remoteStream: null });
        get().addToast(err.message || 'Microphone/camera permission denied', 'error');
      }
    }
  },

  acceptCall: async () => {
    const active = get().activeCall;
    const offer = get().pendingOffer;
    if (!active) return;

    stopRingtone();
    set((state) => ({
      activeCall: state.activeCall ? { ...state.activeCall, status: 'ongoing' } : null,
    }));

    if (authService.getAccessToken() && !String(active.id).startsWith('call_')) {
      chatService.updateCallStatus(active.id, 'ongoing').catch(() => {});
    }

    if (offer?.sdp) {
      try {
        await webrtcService.acceptIncomingCall({
          targetUserId: offer.fromUserId || active.contactId,
          callId: active.id,
          offerSdp: offer.sdp,
          media: active.media,
          onLocalStream: (stream) => set({ localStream: stream }),
          onRemoteStream: (stream) => set({ remoteStream: stream }),
        });
      } catch (err) {
        get().addToast(err.message || 'Could not access microphone/camera', 'error');
        get().endCall();
      }
    }
  },

  endCall: () => {
    const active = get().activeCall;
    stopRingtone();
    webrtcService.cleanup();
    if (authService.getAccessToken() && active?.id && !String(active.id).startsWith('call_')) {
      const nextStatus =
        active.direction === 'incoming' && active.status === 'ringing' ? 'rejected' : 'ended';
      chatService.updateCallStatus(active.id, nextStatus).catch(() => {});
    }
    set({ activeCall: null, localStream: null, remoteStream: null, pendingOffer: null });
  },

  linkDemoDevice: ({ name, os, category }) => {
    const newDevice = {
      id: `dev_${Date.now()}`,
      name,
      os,
      category,
      isCurrent: false,
      status: 'Connected (Demo)',
      online: true,
      location: 'Web',
      lastActive: 'Just now',
    };
    set((state) => ({ devices: [newDevice, ...state.devices] }));
    get().addToast(`Device "${name}" added`, 'success');
  },

  removeDevice: async (deviceId) => {
    if (authService.getAccessToken() && !String(deviceId).startsWith('dev_')) {
      try {
        await chatService.revokeDevice(deviceId);
      } catch (err) {
        get().addToast(err.message || 'Failed to revoke device', 'error');
        return;
      }
    }
    set((state) => ({
      devices: state.devices.filter((d) => d.id !== deviceId),
    }));
    get().addToast('Device session logged out', 'info');
  },

  updateSettings: (partial) => {
    set((state) => ({ settings: { ...state.settings, ...partial } }));
    if (authService.getAccessToken()) {
      const mapVisibility = (v) =>
        v === 'Nobody' ? 'nobody' : v === 'My Contacts' ? 'contacts' : 'everyone';
      const privacyPayload = {};
      if (partial.lastSeen !== undefined) privacyPayload.lastSeenVisibility = mapVisibility(partial.lastSeen);
      if (partial.onlineVisibility !== undefined) privacyPayload.onlineVisibility = mapVisibility(partial.onlineVisibility);
      if (partial.profilePhotoVisibility !== undefined) privacyPayload.profilePhotoVisibility = mapVisibility(partial.profilePhotoVisibility);
      if (partial.readReceipts !== undefined) privacyPayload.readReceipts = partial.readReceipts;
      if (Object.keys(privacyPayload).length > 0) {
        chatService.updatePrivacySettings(privacyPayload).catch(() => {});
      }
    }
  },
}));
