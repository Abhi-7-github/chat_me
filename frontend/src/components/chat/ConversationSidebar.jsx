import { BellOff, Pin, Plus, Search } from 'lucide-react';
import Avatar from '../common/Avatar';

export default function ConversationSidebar({
  conversations,
  activeId,
  onSelect,
  search,
  onSearchChange,
  filter,
  onFilterChange,
  onNewChat,
}) {
  const filters = [
    { id: 'all', label: 'All' },
    { id: 'unread', label: 'Unread' },
    { id: 'personal', label: 'Personal' },
    { id: 'group', label: 'Groups' },
  ];

  return (
    <section className="flex flex-col h-full w-full md:w-[310px] lg:w-[340px] shrink-0 bg-[#FFFFFF] border-r border-[#E2E8F0]">
      <div className="p-4 border-b border-[#E2E8F0] space-y-3 bg-[#FFFFFF]">
        <div className="flex items-center justify-between">
          <h1 className="font-heading text-xl font-bold text-[#071D70]">Messages</h1>
          <button
            type="button"
            onClick={onNewChat}
            className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#FF7A18] text-white hover:opacity-90 transition-opacity"
            title="New conversation"
            aria-label="New conversation"
          >
            <Plus size={17} />
          </button>
        </div>

        <div className="relative">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search conversations..."
            className="w-full pl-9 pr-3 py-2 rounded-xl text-sm bg-[#F8FAFC] border border-[#E2E8F0] text-[#172554] placeholder:text-[#64748B] focus:outline-none focus:border-[#FF7A18]"
          />
        </div>

        <div className="grid grid-cols-4 gap-1 bg-[#F5F6FA] p-1 rounded-xl border border-[#E2E8F0]">
          {filters.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onFilterChange(tab.id)}
              className={`py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filter === tab.id
                  ? 'bg-[#FFFFFF] text-[#071D70] font-semibold shadow-xs'
                  : 'text-[#64748B] hover:text-[#172554]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1 bg-[#FFFFFF]">
        {conversations.length === 0 ? (
          <div className="py-12 px-4 text-center">
            <p className="text-sm font-medium text-[#172554]">No conversations found</p>
            <p className="text-xs text-[#64748B] mt-1">
              Try a different search term or start a new chat.
            </p>
          </div>
        ) : (
          conversations.map((conv) => {
            const lastMsg = conv.messages[conv.messages.length - 1];
            const isActive = conv.id === activeId;
            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => onSelect(conv.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                  isActive
                    ? 'bg-[#F1F5FF]'
                    : 'bg-[#FFFFFF] hover:bg-[#F5F6FA]'
                }`}
              >
                <Avatar
                  initials={conv.initials}
                  color={conv.avatarColor}
                  online={conv.online}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#172554] truncate">
                      {conv.name}
                    </span>
                    <span className="text-[11px] text-[#64748B] shrink-0">
                      {conv.lastMessageTime}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <span className="text-xs text-[#64748B] truncate">
                      {lastMsg ? lastMsg.text : 'No messages yet'}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {conv.pinned && (
                        <Pin size={12} className="text-[#FF7A18]" title="Pinned" />
                      )}
                      {conv.muted && (
                        <BellOff size={12} className="text-[#64748B]" title="Muted" />
                      )}
                      {conv.unreadCount > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF7A18] text-white text-[10px] font-bold flex items-center justify-center">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}
