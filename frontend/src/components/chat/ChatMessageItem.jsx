import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  CheckCheck,
  CornerUpLeft,
  FileText,
  Forward,
  Image as ImageIcon,
  MoreHorizontal,
  Star,
} from 'lucide-react';
import { chatService } from '../../services/chatService';

const QUICK_REACTIONS = ['👍', '❤️', '🔥', '😂', '✅'];

export default function ChatMessageItem({
  message,
  isOwn,
  showSender,
  onReply,
  onReact,
  onToggleStar,
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16 }}
      className={`group flex flex-col max-w-[82%] sm:max-w-[70%] ${
        isOwn ? 'self-end items-end' : 'self-start items-start'
      }`}
    >
      {!isOwn && showSender && (
        <span className="text-[11px] font-semibold text-[#FF7A18] mb-1 px-1">
          {message.senderName}
        </span>
      )}

      <div className="relative flex items-end gap-1.5">
        {isOwn && (
          <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="p-1 rounded-lg text-[#64748B] hover:bg-[#F5F6FA]"
              title="Message actions"
            >
              <MoreHorizontal size={15} />
            </button>
          </div>
        )}

        <div
          className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed border ${
            isOwn
              ? 'bg-[#071D70] text-white border-transparent rounded-br-sm'
              : 'bg-[#F1F5F9] text-[#172554] border-[#E2E8F0] rounded-bl-sm'
          }`}
        >
          {message.forwarded && (
            <div className="flex items-center gap-1 text-[11px] opacity-75 italic mb-1">
              <Forward size={11} />
              <span>Forwarded</span>
            </div>
          )}

          {message.replyTo && (
            <div className="mb-2 pl-2.5 border-l-2 border-[#FF7A18] text-xs opacity-85">
              <div className="font-semibold">{message.replyTo.senderName}</div>
              <div className="truncate max-w-[240px]">{message.replyTo.text}</div>
            </div>
          )}

          <p className="whitespace-pre-wrap break-words">{message.text}</p>

          {message.attachment && (
            <button
              type="button"
              onClick={async () => {
                if (!message.attachment?.attachmentId) return;
                try {
                  const blob = await chatService.downloadMediaBlob(
                    message.attachment.attachmentId
                  );
                  const url = URL.createObjectURL(blob);
                  window.open(url, '_blank', 'noopener,noreferrer');
                  setTimeout(() => URL.revokeObjectURL(url), 60000);
                } catch {
                  // ignore download error
                }
              }}
              className={`mt-2 w-full text-left flex items-center gap-2.5 p-2 rounded-xl border text-xs cursor-pointer hover:opacity-90 ${
                isOwn
                  ? 'bg-white/10 border-white/20 text-white'
                  : 'bg-[#FFFFFF] border-[#E2E8F0] text-[#172554]'
              }`}
              title={message.attachment.attachmentId ? 'Click to view attachment' : undefined}
            >
              {message.attachment.kind === 'image' ? (
                <ImageIcon size={16} className="text-[#FF7A18] shrink-0" />
              ) : (
                <FileText size={16} className="text-[#FF7A18] shrink-0" />
              )}
              <div className="min-w-0">
                <div className="font-medium truncate">{message.attachment.name}</div>
                <div className="text-[10px] opacity-75">{message.attachment.size}</div>
              </div>
            </button>
          )}

          {message.reactions && message.reactions.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1.5">
              {message.reactions.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => onReact(emoji)}
                  className={`px-1.5 py-0.5 rounded-full text-xs ${
                    isOwn ? 'bg-white/15 hover:bg-white/25' : 'bg-[#FFFFFF] border border-[#E2E8F0] hover:bg-[#F5F6FA]'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </div>

        {!isOwn && (
          <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="p-1 rounded-lg text-[#64748B] hover:bg-[#F5F6FA]"
              title="Message actions"
            >
              <MoreHorizontal size={15} />
            </button>
          </div>
        )}

        {menuOpen && (
          <div
            className={`absolute top-full mt-1 z-30 w-44 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] shadow-lg p-1.5 ${
              isOwn ? 'right-0' : 'left-0'
            }`}
          >
            <div className="flex items-center justify-around py-1 border-b border-[#E2E8F0] mb-1">
              {QUICK_REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    onReact(emoji);
                    setMenuOpen(false);
                  }}
                  className="hover:scale-125 transition-transform text-sm"
                >
                  {emoji}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                onReply();
                setMenuOpen(false);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-[#172554] hover:bg-[#F5F6FA]"
            >
              <CornerUpLeft size={13} className="text-[#071D70]" />
              <span>Reply</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onToggleStar();
                setMenuOpen(false);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-[#172554] hover:bg-[#F5F6FA]"
            >
              <Star size={13} className={message.starred ? 'text-[#FF7A18] fill-[#FF7A18]' : 'text-[#071D70]'} />
              <span>{message.starred ? 'Unstar message' : 'Star message'}</span>
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5 mt-1 px-1 text-[11px] text-[#64748B]">
        {message.starred && <Star size={10} className="text-[#FF7A18] fill-[#FF7A18]" />}
        <span>{message.time}</span>
        {isOwn && (
          <span className={message.status === 'read' ? 'text-[#FF7A18]' : 'text-[#64748B]'}>
            {message.status === 'read' || message.status === 'delivered' ? (
              <CheckCheck size={13} />
            ) : (
              <Check size={13} />
            )}
          </span>
        )}
      </div>
    </motion.div>
  );
}
