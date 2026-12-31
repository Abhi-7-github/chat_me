import { PlusIcon, SearchIcon } from './Icons';

export default function ConversationList({
  conversations,
  activeConversationId,
  onSelectConversation,
  searchQuery,
  onSearchChange,
  filterType,
  onFilterChange,
  onOpenNewChat,
}) {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-title-row">
          <h2>Messages</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onOpenNewChat}
            title="Start new conversation"
            aria-label="Start new conversation"
          >
            <PlusIcon size={18} />
          </button>
        </div>

        <div className="search-box">
          <SearchIcon size={16} />
          <input
            type="text"
            className="search-input"
            placeholder="Search people or groups..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        <div className="filter-tabs" role="tablist" aria-label="Conversation filter">
          {[
            { id: 'all', label: 'All' },
            { id: 'direct', label: 'Direct' },
            { id: 'group', label: 'Groups' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filterType === tab.id}
              className={`filter-tab ${filterType === tab.id ? 'active' : ''}`}
              onClick={() => onFilterChange(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="conversation-list">
        {conversations.length === 0 ? (
          <div style={{ padding: '28px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            No conversations match your filter.
          </div>
        ) : (
          conversations.map((conv) => {
            const lastMsg = conv.messages[conv.messages.length - 1];
            const isActive = conv.id === activeConversationId;
            return (
              <button
                key={conv.id}
                type="button"
                className={`conversation-item ${isActive ? 'active' : ''}`}
                onClick={() => onSelectConversation(conv.id)}
              >
                <div className="avatar" style={{ backgroundColor: conv.avatarColor }}>
                  {conv.initials}
                  {conv.online && <span className="online-dot" />}
                </div>

                <div className="conv-meta">
                  <div className="conv-top">
                    <span className="conv-name">{conv.name}</span>
                    <span className="conv-time">{conv.lastMessageTime}</span>
                  </div>
                  <div className="conv-bottom">
                    <span className="conv-preview">
                      {lastMsg ? lastMsg.text : 'No messages yet'}
                    </span>
                    {conv.unreadCount > 0 && (
                      <span className="unread-pill">{conv.unreadCount}</span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
