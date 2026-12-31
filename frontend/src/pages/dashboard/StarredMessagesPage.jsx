import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, Star } from 'lucide-react';
import { useChatStore } from '../../store/useChatStore';

export default function StarredMessagesPage() {
  const navigate = useNavigate();
  const conversations = useChatStore((s) => s.conversations);
  const toggleStarMessage = useChatStore((s) => s.toggleStarMessage);
  const selectConversation = useChatStore((s) => s.selectConversation);

  const starredItems = conversations.flatMap((conv) =>
    conv.messages
      .filter((m) => m.starred)
      .map((msg) => ({ convId: conv.id, convName: conv.name, msg }))
  );

  return (
    <div className="flex-1 overflow-y-auto p-5 sm:p-8">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-3xl mx-auto space-y-5"
      >
        <div>
          <h1 className="font-heading text-2xl font-bold">Starred Messages</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Important messages bookmarked across your personal and group conversations.
          </p>
        </div>

        {starredItems.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-10 text-center">
            <Star size={28} className="mx-auto text-[#FF7A18] mb-3" />
            <h2 className="font-heading text-base font-semibold">No starred messages</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Use the message menu in any chat to star key messages for quick reference.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {starredItems.map(({ convId, convName, msg }) => (
              <div
                key={msg.id}
                className="p-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-2"
              >
                <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span>
                    <strong className="text-[var(--text-primary)]">{msg.senderName}</strong> in{' '}
                    <strong className="text-[#FF7A18]">{convName}</strong>
                  </span>
                  <span>{msg.time}</span>
                </div>
                <p className="text-sm text-[var(--text-primary)]">{msg.text}</p>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => toggleStarMessage(convId, msg.id)}
                    className="px-2.5 py-1 rounded-lg text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover-subtle)]"
                  >
                    Unstar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      selectConversation(convId);
                      navigate('/chats');
                    }}
                    className="px-3 py-1 rounded-lg text-xs font-semibold bg-[var(--bg-active)] text-[var(--text-primary)] flex items-center gap-1"
                  >
                    <span>Jump to chat</span>
                    <ArrowUpRight size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
