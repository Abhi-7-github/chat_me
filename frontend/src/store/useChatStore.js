import { create } from 'zustand';
import {
  initialCalls,
  initialContacts,
  initialConversations,
  initialDevices,
} from '../data/mockData';
import { authService } from '../services/authService';
import { chatService } from '../services/chatService';
import { socketService } from '../services/socketService';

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

function mapMessage(msg, participants = []) {
  const senderId = String(msg.senderId?._id ?? msg.senderId);
  const participant = participants.find(
    (p) => String(p.userId?._id ?? p.userId) === senderId
  );
  const senderName =
    participant?.userId?.displayName ||
    participant?.userId?.username ||
    'User';

  return {
    id: msg._id || msg.id,
    dateGroup: 'Today',
    senderId,
    senderName,
    text: msg.deletedForEveryoneAt
      ? 'This message was deleted'
      : msg.encryptedPayload?.ciphertext || '',
    time: formatTime(msg.createdAt),
    status: msg.readBy?.length ? 'read' : msg.deliveredTo?.length ? 'delivered' : 'sent',
    attachment: null,
    replyTo: msg.replyToMessageId || null,
    reactions: (msg.reactions || []).map((r) => r.emoji),
    starred: false,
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
  const name = isGroup
    ? group?.name || 'Group Chat'
    : otherUser?.displayName || otherUser?.username || 'Direct Chat';

  const selfState = conv.selfState || {};

  return {
    id: conv._id,
    groupId: conv.groupId || null,
    type: isGroup ? 'group' : 'personal',
    name,
    initials: getInitials(name),
    avatarColor: palette[idx % palette.length],
    online: true,
    lastSeen: isGroup
      ? `${conv.participants?.length || 1} members`
      : otherUser?.lastSeenAt
        ? `Last seen ${formatTime(otherUser.lastSeenAt)}`
        : 'Online',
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

let socketListenersBound = false;

export const useChatStore = create((set, get) => ({
  conversations: initialConversations,
  activeConversationId: initialConversations[0]?.id || null,
  contacts: initialContacts,
  calls: initialCalls,
  devices: initialDevices,
  activeCall: null,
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
          online: true,
          lastSeen: u.lastSeenAt ? formatTime(u.lastSeenAt) : 'Online',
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
      const mappedCalls = (callRes.value?.calls || []).map((c) => ({
        id: c._id,
        contactId: String(c.calleeIds?.[0] || c.callerId),
        name: 'Call',
        initials: 'LC',
        avatarColor: '#172D75',
        direction: String(c.callerId) === String(currentUserId) ? 'outgoing' : 'incoming',
        media: c.callType,
        status: c.status,
        duration: c.durationSeconds ? `${c.durationSeconds}s` : c.status,
        timestamp: formatTime(c.createdAt),
      }));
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

    // Bind real-time Socket.IO listeners once
    if (!socketListenersBound && socketService.socket) {
      socketListenersBound = true;

      socketService.on('message:new', ({ message }) => {
        if (!message) return;
        const convId = String(message.conversationId);
        set((state) => ({
          conversations: state.conversations.map((c) => {
            if (c.id !== convId) return c;
            const exists = c.messages.some((m) => m.id === message._id);
            if (exists) return c;
            const mapped = mapMessage(message, c._rawParticipants);
            return {
              ...c,
              messages: [...c.messages, mapped],
              lastMessageTime: mapped.time,
              unreadCount: state.activeConversationId === convId ? 0 : c.unreadCount + 1,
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

      socketService.on('device:revoked', () => {
        get().addToast('This device session was revoked', 'error');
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
      dateGroup: 'Today',
      senderId: sender.id,
      senderName: sender.fullName,
      text,
      time: now,
      status: 'delivered',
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
      const res = await chatService.sendMessage(convId, {
        clientMessageId,
        messageType: attachment ? 'document' : 'text',
        encryptedPayload: {
          ciphertext: text || attachment?.name || '[attachment]',
        },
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
                    m.id === clientMessageId ? { ...m, id: saved._id } : m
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

  createConversation: async ({ name, type = 'personal', description = '', members = [] }) => {
    if (authService.getAccessToken()) {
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
        } else {
          const searchRes = await chatService.searchUsers(name.replace(/^@/, ''));
          const foundUser = searchRes?.users?.[0];
          if (foundUser?._id) {
            const convRes = await chatService.createDirectConversation(foundUser._id);
            const conv = convRes?.conversation;
            if (conv?._id) {
              await get().hydrateFromBackend();
              set({ activeConversationId: conv._id });
              get().addToast(`Started chat with "${foundUser.displayName || name}"`, 'success');
              return conv._id;
            }
          }
        }
      } catch (err) {
        get().addToast(err.message || 'Could not create conversation on server', 'error');
      }
    }

    const id = `conv_${Date.now()}`;
    const conv = {
      id,
      type,
      name,
      initials: getInitials(name),
      avatarColor: palette[get().conversations.length % palette.length],
      online: true,
      lastSeen: type === 'group' ? `${members.length || 1} members` : 'Online',
      pinned: false,
      muted: false,
      archived: false,
      unreadCount: 0,
      lastMessageTime: 'Just now',
      description,
      members: type === 'group' ? members : undefined,
      messages: [],
    };
    set((state) => ({
      conversations: [conv, ...state.conversations],
      activeConversationId: id,
    }));
    get().addToast(`Created ${type === 'group' ? 'group' : 'conversation'} "${name}"`, 'success');
    return id;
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

  addContact: async ({ name, phone, email, about }) => {
    if (authService.getAccessToken()) {
      try {
        const searchRes = await chatService.searchUsers(name.replace(/^@/, ''));
        const found = searchRes?.users?.[0];
        if (found?._id) {
          await chatService.addContact({ contactUserId: found._id, nickname: name });
          await get().hydrateFromBackend();
          get().addToast(`Added ${name} to contacts`, 'success');
          return;
        }
      } catch (err) {
        get().addToast(err.message || 'Could not add contact', 'error');
        return;
      }
    }

    const id = `cnt_${Date.now()}`;
    const contact = {
      id,
      name,
      username: `@${name.toLowerCase().replace(/\s+/g, '')}`,
      initials: getInitials(name),
      avatarColor: palette[get().contacts.length % palette.length],
      online: true,
      lastSeen: 'Online',
      about: about || 'Using Lee Chat',
      phone: phone || '',
      email: email || '',
    };
    set((state) => ({ contacts: [...state.contacts, contact] }));
    get().addToast(`Added ${name} to contacts`, 'success');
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
      } catch {
        // fallback to local call state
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
      status: 'completed',
      duration: 'Active',
      timestamp: 'Just now',
    };
    set((state) => ({
      activeCall: { ...callRecord, media },
      calls: [callRecord, ...state.calls],
    }));
  },

  endCall: () => {
    const active = get().activeCall;
    if (authService.getAccessToken() && active?.id && !String(active.id).startsWith('call_')) {
      chatService.updateCallStatus(active.id, 'ended').catch(() => {});
    }
    set({ activeCall: null });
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
