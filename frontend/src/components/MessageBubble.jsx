import { FileIcon } from './Icons';

export default function MessageBubble({ message, isOwn, showSender }) {
  return (
    <div className={`message-row ${isOwn ? 'sent' : 'received'}`}>
      {!isOwn && showSender && (
        <span className="message-sender">{message.senderName}</span>
      )}

      <div className="message-bubble">
        <div>{message.text}</div>
        {message.attachment && (
          <div className="message-attachment">
            <FileIcon size={16} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {message.attachment.name}
              </div>
              <div style={{ fontSize: '0.7rem', opacity: 0.75 }}>{message.attachment.size}</div>
            </div>
          </div>
        )}
      </div>

      <div className="message-meta">
        <span>{message.time}</span>
        {message.deviceLabel && (
          <span className="device-tag">· {message.deviceLabel}</span>
        )}
        {isOwn && (
          <span>{message.status === 'read' ? '✓✓' : '✓'}</span>
        )}
      </div>
    </div>
  );
}
