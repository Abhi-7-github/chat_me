import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Archive,
  ArrowLeft,
  BellOff,
  FileText,
  Image as ImageIcon,
  Info,
  Mic,
  MoreVertical,
  Paperclip,
  Phone,
  Pin,
  Search,
  Send,
  Smile,
  Video,
  X,
} from 'lucide-react';
import Avatar from '../common/Avatar';
import ChatMessageItem from './ChatMessageItem';
import { socketService } from '../../services/socketService';

const EMOJIS = ['😀', '🔥', '🚀', '👍', '❤️', '🎉', '✅', '🙏', '😎', '💡'];

export default function ChatWindow({
  conversation,
  currentUser,
  isTyping,
  onSendMessage,
  onReply,
  replyTo,
  onClearReply,
  onToggleReaction,
  onToggleStar,
  onPin,
  onMute,
  onArchive,
  onStartCall,
  onToggleInfo,
  onBackMobile,
}) {
  const [draft, setDraft] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [messageQuery, setMessageQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [pendingAttachment, setPendingAttachment] = useState(null);

  const endRef = useRef(null);
  const imageInputRef = useRef(null);
  const docInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordStartRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation?.id, conversation?.messages?.length, isTyping]);

  const filteredMessages = useMemo(() => {
    if (!conversation) return [];
    if (!messageQuery.trim()) return conversation.messages;
    return conversation.messages.filter((m) =>
      m.text.toLowerCase().includes(messageQuery.toLowerCase())
    );
  }, [conversation, messageQuery]);

  if (!conversation) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-[var(--bg-main)]">
        <div className="w-14 h-14 rounded-2xl bg-[var(--bg-active)] flex items-center justify-center text-[#FF7A18] mb-4">
          <Send size={24} />
        </div>
        <h2 className="font-heading text-xl font-bold text-[var(--text-primary)]">
          Select a conversation
        </h2>
        <p className="text-sm text-[var(--text-secondary)] max-w-sm mt-1">
          Choose a chat from the sidebar or start a new conversation to message across your devices.
        </p>
      </div>
    );
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed && !pendingAttachment) return;

    onSendMessage(conversation.id, {
      text: trimmed || `Shared ${pendingAttachment.name}`,
      attachment: pendingAttachment,
      replyTo,
      sender: currentUser,
    });
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    socketService.emit('typing:stop', { conversationId: conversation.id });
    setDraft('');
    setPendingAttachment(null);
    setEmojiOpen(false);
    setAttachOpen(false);
    onClearReply();
  };

  const handleFilePick = (kind, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const kb = Math.max(1, Math.round(file.size / 1024));
    const size = kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
    setPendingAttachment({ kind, name: file.name, size, file });
    setAttachOpen(false);
    e.target.value = '';
  };

  const handleVoiceSend = async () => {
    if (!recordingVoice) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        audioChunksRef.current = [];
        recordStartRef.current = Date.now();

        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) audioChunksRef.current.push(e.data);
        };

        recorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          const elapsedSec = Math.max(
            1,
            Math.round((Date.now() - (recordStartRef.current || Date.now())) / 1000),
          );
          const mins = Math.floor(elapsedSec / 60);
          const secs = String(elapsedSec % 60).padStart(2, '0');
          const mimeType = recorder.mimeType || 'audio/webm';
          const blob = new Blob(audioChunksRef.current, { type: mimeType });
          const ext = mimeType.includes('ogg') ? 'ogg' : 'webm';
          const file = new File([blob], `voice-note-${Date.now()}.${ext}`, { type: mimeType });
          const kb = Math.max(1, Math.round(file.size / 1024));

          onSendMessage(conversation.id, {
            text: `Voice message (${mins}:${secs})`,
            attachment: { kind: 'audio', name: file.name, size: `${kb} KB`, file },
            replyTo,
            sender: currentUser,
          });
          onClearReply();
        };

        mediaRecorderRef.current = recorder;
        recorder.start();
        setRecordingVoice(true);
      } catch {
        setRecordingVoice(false);
      }
      return;
    }

    setRecordingVoice(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  let lastDateGroup = null;

  return (
    <section className="flex-1 flex flex-col min-w-0 h-full bg-[var(--bg-main)]">
      {/* Header */}
      <header className="h-16 px-4 border-b border-[var(--border-color)] bg-[var(--bg-sidebar)] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackMobile}
            className="md:hidden p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover-subtle)]"
            aria-label="Back to messages"
          >
            <ArrowLeft size={19} />
          </button>

          <Avatar
            initials={conversation.initials}
            color={conversation.avatarColor}
            online={conversation.online}
            size="md"
          />

          <div className="min-w-0">
            <h2 className="font-heading text-sm sm:text-base font-semibold text-[var(--text-primary)] truncate">
              {conversation.name}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] truncate">
              {isTyping ? (
                <span className="text-[#FF7A18] font-medium">Typing...</span>
              ) : (
                conversation.lastSeen
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 relative">
          <button
            type="button"
            onClick={() =>
              onStartCall({
                contactId: conversation.peerUserId || conversation.id,
                name: conversation.name,
                initials: conversation.initials,
                avatarColor: conversation.avatarColor,
                media: 'audio',
              })
            }
            className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-hover-subtle)] hover:text-[var(--text-primary)] transition-colors"
            title="Audio call"
            aria-label="Audio call"
          >
            <Phone size={18} />
          </button>

          <button
            type="button"
            onClick={() =>
              onStartCall({
                contactId: conversation.peerUserId || conversation.id,
                name: conversation.name,
                initials: conversation.initials,
                avatarColor: conversation.avatarColor,
                media: 'video',
              })
            }
            className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-hover-subtle)] hover:text-[var(--text-primary)] transition-colors"
            title="Video call"
            aria-label="Video call"
          >
            <Video size={18} />
          </button>

          <button
            type="button"
            onClick={() => setSearchOpen((s) => !s)}
            className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-hover-subtle)] hover:text-[var(--text-primary)] transition-colors"
            title="Search in conversation"
            aria-label="Search in conversation"
          >
            <Search size={18} />
          </button>

          <button
            type="button"
            onClick={onToggleInfo}
            className="hidden xl:inline-flex p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-hover-subtle)] hover:text-[var(--text-primary)] transition-colors"
            title="Conversation info"
            aria-label="Conversation info"
          >
            <Info size={18} />
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((m) => !m)}
            className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-hover-subtle)] hover:text-[var(--text-primary)] transition-colors"
            title="More options"
            aria-label="More options"
          >
            <MoreVertical size={18} />
          </button>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
                className="absolute right-0 top-12 w-48 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] shadow-xl p-1.5 z-30"
              >
                <button
                  type="button"
                  onClick={() => {
                    onPin(conversation.id);
                    setMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium hover:bg-[var(--bg-hover-subtle)]"
                >
                  <Pin size={14} className="text-[#FF7A18]" />
                  <span>{conversation.pinned ? 'Unpin chat' : 'Pin chat'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onMute(conversation.id);
                    setMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium hover:bg-[var(--bg-hover-subtle)]"
                >
                  <BellOff size={14} />
                  <span>{conversation.muted ? 'Unmute notifications' : 'Mute notifications'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onArchive(conversation.id);
                    setMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium hover:bg-[var(--bg-hover-subtle)]"
                >
                  <Archive size={14} />
                  <span>{conversation.archived ? 'Unarchive chat' : 'Archive chat'}</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* In-conversation Search Bar */}
      {searchOpen && (
        <div className="px-4 py-2 border-b border-[var(--border-color)] bg-[var(--bg-surface)] flex items-center gap-2">
          <Search size={15} className="text-[var(--text-secondary)]" />
          <input
            type="text"
            value={messageQuery}
            onChange={(e) => setMessageQuery(e.target.value)}
            placeholder="Search messages in this conversation..."
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] focus:outline-none"
            autoFocus
          />
          <button
            type="button"
            onClick={() => {
              setMessageQuery('');
              setSearchOpen(false);
            }}
            className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 flex flex-col gap-3">
        {filteredMessages.length === 0 ? (
          <div className="my-auto text-center py-8">
            <p className="text-sm font-medium text-[var(--text-primary)]">No messages yet</p>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Say hello to start this Lee Chat conversation.
            </p>
          </div>
        ) : (
          filteredMessages.map((msg) => {
            const showDate = msg.dateGroup && msg.dateGroup !== lastDateGroup;
            if (msg.dateGroup) lastDateGroup = msg.dateGroup;

            return (
              <div key={msg.id} className="flex flex-col gap-2">
                {showDate && (
                  <div className="self-center my-2 px-3 py-1 rounded-full text-[11px] font-medium bg-[var(--bg-surface)] border border-[var(--border-color)] text-[var(--text-secondary)]">
                    {msg.dateGroup}
                  </div>
                )}
                <ChatMessageItem
                  message={msg}
                  isOwn={msg.senderId === currentUser.id}
                  showSender={conversation.type === 'group'}
                  onReply={() => onReply({ senderName: msg.senderName, text: msg.text })}
                  onReact={(emoji) => onToggleReaction(conversation.id, msg.id, emoji)}
                  onToggleStar={() => onToggleStar(conversation.id, msg.id)}
                />
              </div>
            );
          })
        )}

        {isTyping && (
          <div className="self-start px-3.5 py-2 rounded-2xl bg-[var(--bg-received)] border border-[var(--border-color)] text-xs text-[var(--text-secondary)]">
            typing...
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Reply / Attachment Preview */}
      {(replyTo || pendingAttachment) && (
        <div className="px-4 py-2 border-t border-[var(--border-color)] bg-[var(--bg-surface)] flex items-center justify-between gap-3 text-xs">
          <div className="min-w-0 border-l-2 border-[#FF7A18] pl-2.5">
            {replyTo && (
              <>
                <div className="font-semibold text-[var(--text-primary)]">
                  Replying to {replyTo.senderName}
                </div>
                <div className="text-[var(--text-secondary)] truncate">{replyTo.text}</div>
              </>
            )}
            {pendingAttachment && (
              <div className="font-medium text-[var(--text-primary)]">
                Attached: {pendingAttachment.name} ({pendingAttachment.size})
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              onClearReply();
              setPendingAttachment(null);
            }}
            className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="relative px-3 sm:px-4 py-3 border-t border-[var(--border-color)] bg-[var(--bg-sidebar)] flex items-center gap-2 shrink-0"
      >
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFilePick('image', e)}
        />
        <input
          ref={docInputRef}
          type="file"
          className="hidden"
          onChange={(e) => handleFilePick('document', e)}
        />

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setEmojiOpen((o) => !o);
              setAttachOpen(false);
            }}
            className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-hover-subtle)] hover:text-[var(--text-primary)]"
            title="Emoji picker"
            aria-label="Emoji picker"
          >
            <Smile size={19} />
          </button>

          {emojiOpen && (
            <div className="absolute bottom-12 left-0 p-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] shadow-xl flex gap-1.5 z-30">
              {EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setDraft((d) => `${d}${em}`)}
                  className="text-lg hover:scale-125 transition-transform"
                >
                  {em}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setAttachOpen((o) => !o);
              setEmojiOpen(false);
            }}
            className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-hover-subtle)] hover:text-[var(--text-primary)]"
            title="Attach image or document"
            aria-label="Attach file"
          >
            <Paperclip size={19} />
          </button>

          {attachOpen && (
            <div className="absolute bottom-12 left-0 w-44 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] shadow-xl p-1.5 z-30">
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium hover:bg-[var(--bg-hover-subtle)]"
              >
                <ImageIcon size={15} className="text-[#FF7A18]" />
                <span>Upload Image</span>
              </button>
              <button
                type="button"
                onClick={() => docInputRef.current?.click()}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium hover:bg-[var(--bg-hover-subtle)]"
              >
                <FileText size={15} className="text-[#2949A6]" />
                <span>Upload Document</span>
              </button>
            </div>
          )}
        </div>

        <input
          type="text"
          value={draft}
          onChange={(e) => {
            const val = e.target.value;
            setDraft(val);
            if (!conversation?.id || String(conversation.id).startsWith('conv_')) return;
            socketService.emit('typing:start', { conversationId: conversation.id });
            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
            typingTimeoutRef.current = setTimeout(() => {
              socketService.emit('typing:stop', { conversationId: conversation.id });
            }, 1500);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmit(e);
            }
          }}
          placeholder={
            recordingVoice
              ? 'Recording voice message... Click mic to send'
              : `Message ${conversation.name}...`
          }
          className="flex-1 min-w-0 px-4 py-2.5 rounded-xl text-sm bg-[#F8FAFC] border border-[#E2E8F0] text-[#172554] placeholder:text-[#64748B] focus:outline-none focus:border-[#FF7A18]"
        />

        <button
          type="button"
          onClick={handleVoiceSend}
          className={`p-2.5 rounded-xl transition-colors ${
            recordingVoice
              ? 'bg-[#FF7A18] text-white'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover-subtle)] hover:text-[var(--text-primary)]'
          }`}
          title={recordingVoice ? 'Send voice message' : 'Record voice message'}
          aria-label="Voice message"
        >
          <Mic size={18} />
        </button>

        <button
          type="submit"
          className="p-2.5 rounded-xl bg-[#FF7A18] text-white hover:opacity-90 transition-opacity"
          title="Send message"
          aria-label="Send message"
        >
          <Send size={18} />
        </button>
      </form>
    </section>
  );
}
