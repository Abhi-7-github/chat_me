import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Archive, ArchiveRestore, MessageSquare } from 'lucide-react';
import Avatar from '../../components/common/Avatar';
import { useChatStore } from '../../store/useChatStore';

export default function ArchivedChatsPage() {
  const navigate = useNavigate();
  const conversations = useChatStore((s) => s.conversations);
  const toggleArchiveConversation = useChatStore((s) => s.toggleArchiveConversation);
  const selectConversation = useChatStore((s) => s.selectConversation);

  const archived = conversations.filter((c) => c.archived);

  return (
    <div className="flex-1 overflow-y-auto p-5 sm:p-8">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-3xl mx-auto space-y-5"
      >
        <div>
          <h1 className="font-heading text-2xl font-bold">Archived Chats</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Conversations hidden from your main inbox stay synced here.
          </p>
        </div>

        {archived.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-10 text-center">
            <Archive size={28} className="mx-auto text-[#FF7A18] mb-3" />
            <h2 className="font-heading text-base font-semibold">No archived conversations</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Archive any chat from its options menu to keep your main list focused.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {archived.map((conv) => {
              const lastMsg = conv.messages[conv.messages.length - 1];
              return (
                <div
                  key={conv.id}
                  className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar initials={conv.initials} color={conv.avatarColor} online={conv.online} />
                    <div className="min-w-0">
                      <div className="font-semibold text-sm truncate">{conv.name}</div>
                      <div className="text-xs text-[var(--text-secondary)] truncate">
                        {lastMsg ? lastMsg.text : 'No messages'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        selectConversation(conv.id);
                        navigate('/chats');
                      }}
                      className="px-3 py-1.5 rounded-xl text-xs font-medium border border-[var(--border-color)] hover:bg-[var(--bg-hover-subtle)] flex items-center gap-1.5"
                    >
                      <MessageSquare size={14} />
                      <span>Open</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleArchiveConversation(conv.id)}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#FF7A18] text-white flex items-center gap-1.5"
                    >
                      <ArchiveRestore size={14} />
                      <span>Unarchive</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </motion.div>
    </div>
  );
}
