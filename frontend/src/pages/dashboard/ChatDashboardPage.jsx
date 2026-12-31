import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import ChatWindow from '../../components/chat/ChatWindow';
import ContactInfoPanel from '../../components/chat/ContactInfoPanel';
import ConversationSidebar from '../../components/chat/ConversationSidebar';
import Modal from '../../components/common/Modal';
import { useAuthStore } from '../../store/useAuthStore';
import { useChatStore } from '../../store/useChatStore';

export default function ChatDashboardPage() {
  const user = useAuthStore((s) => s.user);
  const {
    conversations,
    activeConversationId,
    typingConvId,
    selectConversation,
    sendMessage,
    toggleReaction,
    toggleStarMessage,
    togglePinConversation,
    toggleMuteConversation,
    toggleArchiveConversation,
    createConversation,
    startCall,
  } = useChatStore();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [replyTo, setReplyTo] = useState(null);
  const [showInfo, setShowInfo] = useState(false);
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [newChatName, setNewChatName] = useState('');

  const filteredConversations = useMemo(() => {
    const activeConvs = conversations.filter((c) => !c.archived);
    const byFilter = activeConvs.filter((c) => {
      if (filter === 'unread') return c.unreadCount > 0;
      if (filter === 'personal') return c.type === 'personal';
      if (filter === 'group') return c.type === 'group';
      return true;
    });
    const bySearch = byFilter.filter((c) =>
      c.name.toLowerCase().includes(search.toLowerCase())
    );
    return [...bySearch].sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [conversations, filter, search]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) || null,
    [conversations, activeConversationId]
  );

  const handleSelect = (id) => {
    selectConversation(id);
    setReplyTo(null);
    setMobileShowThread(true);
  };

  const handleCreateChat = (e) => {
    e.preventDefault();
    if (!newChatName.trim()) return;
    createConversation({ name: newChatName.trim(), type: 'personal' });
    setNewChatName('');
    setNewChatOpen(false);
    setMobileShowThread(true);
  };

  return (
    <div className="relative flex flex-1 h-full min-h-0 overflow-hidden">
      {/* Middle Conversation Sidebar */}
      <div className={`${mobileShowThread ? 'hidden md:flex' : 'flex'} w-full md:w-auto h-full`}>
        <ConversationSidebar
          conversations={filteredConversations}
          activeId={activeConversationId}
          onSelect={handleSelect}
          search={search}
          onSearchChange={setSearch}
          filter={filter}
          onFilterChange={setFilter}
          onNewChat={() => setNewChatOpen(true)}
        />
      </div>

      {/* Main Chat Window */}
      <div className={`${mobileShowThread ? 'flex' : 'hidden md:flex'} flex-1 min-w-0 h-full`}>
        <ChatWindow
          conversation={activeConversation}
          currentUser={user}
          isTyping={typingConvId === activeConversation?.id}
          onSendMessage={sendMessage}
          onReply={setReplyTo}
          replyTo={replyTo}
          onClearReply={() => setReplyTo(null)}
          onToggleReaction={toggleReaction}
          onToggleStar={toggleStarMessage}
          onPin={togglePinConversation}
          onMute={toggleMuteConversation}
          onArchive={toggleArchiveConversation}
          onStartCall={startCall}
          onToggleInfo={() => setShowInfo((s) => !s)}
          onBackMobile={() => setMobileShowThread(false)}
        />
      </div>

      {/* Optional Right Info Panel */}
      {showInfo && activeConversation && (
        <ContactInfoPanel
          conversation={activeConversation}
          onClose={() => setShowInfo(false)}
        />
      )}

      {/* Mobile Floating New Chat Button */}
      {!mobileShowThread && (
        <button
          type="button"
          onClick={() => setNewChatOpen(true)}
          className="md:hidden fixed bottom-20 right-4 w-12 h-12 rounded-full bg-[#FF7A18] text-white shadow-lg flex items-center justify-center z-20"
          aria-label="New conversation"
        >
          <Plus size={22} />
        </button>
      )}

      <Modal
        open={newChatOpen}
        onClose={() => setNewChatOpen(false)}
        title="New Conversation"
        subtitle="Start a direct chat with a contact"
      >
        <form onSubmit={handleCreateChat} className="space-y-4">
          <input
            type="text"
            value={newChatName}
            onChange={(e) => setNewChatName(e.target.value)}
            placeholder="Contact name (e.g. Rohan Mehta)"
            className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNewChatOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--border-color)] text-[var(--text-secondary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF7A18] text-white"
            >
              Start Chat
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
