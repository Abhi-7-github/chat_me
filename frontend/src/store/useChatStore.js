import { create } from 'zustand';
import {
  initialCalls,
  initialContacts,
  initialConversations,
  initialDevices,
} from '../data/mockData';

function getInitials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

const palette = ['#071D70', '#172D75', '#2949A6', '#FF7A18', '#0D1740'];

export const useChatStore = create((set, get) => ({
  conversations: initialConversations,
  activeConversationId: initialConversations[0].id,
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
    blockedUsers: ['Spam Bot (@spambot99)'],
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

  selectConversation: (id) =>
    set((state) => ({
      activeConversationId: id,
      conversations: state.conversations.map((c) =>
        c.id === id ? { ...c, unreadCount: 0 } : c
      ),
    })),

  sendMessage: (convId, { text, attachment = null, replyTo = null, sender }) => {
    const now = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const msgId = `msg_${Date.now()}`;
    const newMessage = {
      id: msgId,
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
      typingConvId: convId,
    }));

    // Simulated Socket.IO reply for frontend demo
    setTimeout(() => {
      const replyTime = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      set((state) => ({
        typingConvId: state.typingConvId === convId ? null : state.typingConvId,
        conversations: state.conversations.map((c) => {
          if (c.id !== convId) return c;
          const replySender = c.type === 'group' ? 'Maya Lin' : c.name;
          return {
            ...c,
            lastMessageTime: replyTime,
            messages: [
              ...c.messages.map((m) => (m.id === msgId ? { ...m, status: 'read' } : m)),
              {
                id: `msg_${Date.now() + 1}`,
                dateGroup: 'Today',
                senderId: 'usr_remote_demo',
                senderName: replySender,
                text: 'Got it! Synced across my Lee Chat devices.',
                time: replyTime,
                status: 'read',
                reactions: [],
                starred: false,
              },
            ],
          };
        }),
      }));
    }, 1000);
  },

  toggleReaction: (convId, msgId, emoji) =>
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
    })),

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

  togglePinConversation: (convId) =>
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === convId ? { ...c, pinned: !c.pinned } : c
      ),
    })),

  toggleMuteConversation: (convId) =>
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === convId ? { ...c, muted: !c.muted } : c
      ),
    })),

  toggleArchiveConversation: (convId) => {
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === convId ? { ...c, archived: !c.archived } : c
      ),
    }));
    get().addToast('Conversation archive status updated', 'info');
  },

  createConversation: ({ name, type = 'personal', description = '', members = [] }) => {
    const id = `conv_${Date.now()}`;
    const conv = {
      id,
      type,
      name,
      initials: getInitials(name),
      avatarColor: palette[get().conversations.length % palette.length],
      online: true,
      lastSeen: type === 'group' ? `${members.length || 3} members · online` : 'Online',
      pinned: false,
      muted: false,
      archived: false,
      unreadCount: 0,
      lastMessageTime: 'Just now',
      description,
      members:
        type === 'group'
          ? members.length
            ? members
            : [
                { id: 'usr_alex_01', name: 'Alex Lee', role: 'Admin', initials: 'AL', online: true },
                { id: 'usr_maya', name: 'Maya Lin', role: 'Member', initials: 'ML', online: true },
              ]
          : undefined,
      messages: [],
    };
    set((state) => ({
      conversations: [conv, ...state.conversations],
      activeConversationId: id,
    }));
    get().addToast(`Created ${type === 'group' ? 'group' : 'conversation'} "${name}"`, 'success');
    return id;
  },

  addGroupMember: (groupId, member) => {
    set((state) => ({
      conversations: state.conversations.map((c) => {
        if (c.id !== groupId || c.type !== 'group') return c;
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

  removeGroupMember: (groupId, memberId) => {
    set((state) => ({
      conversations: state.conversations.map((c) => {
        if (c.id !== groupId || c.type !== 'group') return c;
        return {
          ...c,
          members: (c.members || []).filter((m) => m.id !== memberId),
        };
      }),
    }));
    get().addToast('Removed member from group', 'info');
  },

  addContact: ({ name, phone, email, about }) => {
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
      phone: phone || '+91 98000 00000',
      email: email || `${name.toLowerCase().replace(/\s+/g, '.')}@leechat.dev`,
    };
    set((state) => ({ contacts: [...state.contacts, contact] }));
    get().addToast(`Added ${name} to contacts`, 'success');
  },

  startCall: ({ contactId, name, initials, avatarColor, media }) => {
    const callRecord = {
      id: `call_${Date.now()}`,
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

  endCall: () => set({ activeCall: null }),

  linkDemoDevice: ({ name, os, category }) => {
    const newDevice = {
      id: `dev_${Date.now()}`,
      name,
      os,
      category,
      isCurrent: false,
      status: 'Connected (Demo)',
      online: true,
      location: 'Bengaluru, IN',
      lastActive: 'Just now',
    };
    set((state) => ({ devices: [newDevice, ...state.devices] }));
    get().addToast(`Demo device "${name}" added`, 'success');
  },

  removeDevice: (deviceId) => {
    set((state) => ({
      devices: state.devices.filter((d) => d.id !== deviceId),
    }));
    get().addToast('Device session logged out', 'info');
  },

  updateSettings: (partial) =>
    set((state) => ({ settings: { ...state.settings, ...partial } })),
}));
