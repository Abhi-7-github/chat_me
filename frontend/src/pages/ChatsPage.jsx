import { useMemo, useState } from 'react';
import ChatWindow from '../components/ChatWindow';
import ConversationList from '../components/ConversationList';

export default function ChatsPage({
  conversations,
  activeConversationId,
  onSelectConversation,
  onSendMessage,
  onCreateConversation,
  onStartCall,
  currentUserId,
  typingConvId,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [mobileHasActive, setMobileHasActive] = useState(true);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [newContactName, setNewContactName] = useState('');

  const filteredConversations = useMemo(() => {
    return conversations.filter((conv) => {
      const matchesType = filterType === 'all' || conv.type === filterType;
      const matchesSearch = conv.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesType && matchesSearch;
    });
  }, [conversations, filterType, searchQuery]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) || null,
    [conversations, activeConversationId]
  );

  const handleSelect = (id) => {
    onSelectConversation(id);
    setMobileHasActive(true);
  };

  const handleCreateDirectChat = (e) => {
    e.preventDefault();
    const trimmed = newContactName.trim();
    if (!trimmed) return;
    onCreateConversation({ name: trimmed, type: 'direct' });
    setNewContactName('');
    setShowNewChatModal(false);
    setMobileHasActive(true);
  };

  return (
    <div className={`chats-layout ${mobileHasActive && activeConversation ? 'has-active-chat' : ''}`}>
      <ConversationList
        conversations={filteredConversations}
        activeConversationId={activeConversationId}
        onSelectConversation={handleSelect}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        filterType={filterType}
        onFilterChange={setFilterType}
        onOpenNewChat={() => setShowNewChatModal(true)}
      />

      <ChatWindow
        conversation={activeConversation}
        currentUserId={currentUserId}
        onSendMessage={onSendMessage}
        onStartCall={onStartCall}
        onBackMobile={() => setMobileHasActive(false)}
        isTyping={typingConvId === activeConversation?.id}
      />

      {showNewChatModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="New Direct Chat">
          <form className="modal-card" onSubmit={handleCreateDirectChat}>
            <h3 style={{ margin: 0 }}>Start New Conversation</h3>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Enter a contact name or @handle to open an encrypted Lee Chat thread.
            </p>
            <div className="form-group">
              <label className="form-label" htmlFor="new-contact-name">Contact Name</label>
              <input
                id="new-contact-name"
                type="text"
                className="form-input"
                placeholder="e.g. Priya Sharma"
                value={newContactName}
                onChange={(e) => setNewContactName(e.target.value)}
                autoFocus
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowNewChatModal(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Start Chat
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
