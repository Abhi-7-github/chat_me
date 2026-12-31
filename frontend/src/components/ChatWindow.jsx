import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftIcon,
  LockIcon,
  PaperclipIcon,
  PhoneIcon,
  SendIcon,
  VideoIcon,
} from './Icons';
import MessageBubble from './MessageBubble';

export default function ChatWindow({
  conversation,
  currentUserId,
  onSendMessage,
  onStartCall,
  onBackMobile,
  isTyping,
}) {
  const [draft, setDraft] = useState('');
  const [attachedFile, setAttachedFile] = useState(null);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation?.id, conversation?.messages?.length, isTyping]);

  if (!conversation) {
    return (
      <section className="chat-window" style={{ alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <div style={{ textAlign: 'center', maxWidth: '360px' }}>
          <h3 style={{ margin: '0 0 8px 0' }}>Welcome to Lee Chat</h3>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Select a conversation from the sidebar to start messaging across your linked Web and Mobile devices.
          </p>
        </div>
      </section>
    );
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed && !attachedFile) return;

    onSendMessage(conversation.id, trimmed || `Sent ${attachedFile.name}`, attachedFile);
    setDraft('');
    setAttachedFile(null);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    const formattedSize = sizeKb > 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;
    setAttachedFile({ name: file.name, size: formattedSize });
    e.target.value = '';
  };

  return (
    <section className="chat-window">
      <header className="chat-header">
        <div className="chat-header-info">
          <button
            type="button"
            className="icon-btn mobile-back-btn"
            onClick={onBackMobile}
            aria-label="Back to conversations"
          >
            <ArrowLeftIcon size={18} />
          </button>

          <div className="avatar" style={{ backgroundColor: conversation.avatarColor }}>
            {conversation.initials}
            {conversation.online && <span className="online-dot" />}
          </div>

          <div style={{ minWidth: 0 }}>
            <div className="chat-header-title">
              <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {conversation.name}
              </span>
              {conversation.e2eeVerified && (
                <span className="e2ee-pill" title="End-to-end encrypted per linked device">
                  <LockIcon size={11} />
                  <span>E2EE</span>
                </span>
              )}
            </div>
            <div className="chat-header-sub">
              <span>{isTyping ? 'Typing...' : conversation.statusText}</span>
            </div>
          </div>
        </div>

        <div className="chat-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={() => onStartCall('audio', conversation)}
            title="Start WebRTC voice call"
            aria-label="Start voice call"
          >
            <PhoneIcon size={18} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => onStartCall('video', conversation)}
            title="Start WebRTC video call"
            aria-label="Start video call"
          >
            <VideoIcon size={18} />
          </button>
        </div>
      </header>

      <div className="messages-scroll">
        <div className="e2ee-banner">
          <LockIcon size={13} /> Messages are end-to-end encrypted with independent cryptographic identities for each linked Web &amp; Flutter device.
        </div>

        {conversation.messages.map((msg) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            isOwn={msg.senderId === currentUserId}
            showSender={conversation.type === 'group'}
          />
        ))}

        {isTyping && (
          <div className="message-row received">
            <div className="message-bubble" style={{ color: 'var(--text-secondary)', fontStyle: 'italic' }}>
              typing...
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {attachedFile && (
        <div
          style={{
            padding: '8px 20px',
            background: 'var(--bg-elevated)',
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.82rem',
          }}
        >
          <span>
            Attached: <strong>{attachedFile.name}</strong> ({attachedFile.size})
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setAttachedFile(null)}
          >
            Remove
          </button>
        </div>
      )}

      <form className="composer" onSubmit={handleSubmit}>
        <input
          ref={fileInputRef}
          type="file"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />
        <button
          type="button"
          className="icon-btn"
          onClick={() => fileInputRef.current?.click()}
          title="Attach media or file (Cloudinary / S3)"
          aria-label="Attach file"
        >
          <PaperclipIcon size={18} />
        </button>

        <input
          type="text"
          className="composer-input"
          placeholder={`Message ${conversation.name}...`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />

        <button type="submit" className="send-btn" aria-label="Send message">
          <SendIcon size={17} />
        </button>
      </form>
    </section>
  );
}
