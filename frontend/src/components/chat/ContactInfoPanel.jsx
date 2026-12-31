import { Mail, Phone, Shield, Users, X } from 'lucide-react';
import Avatar from '../common/Avatar';

export default function ContactInfoPanel({ conversation, onClose }) {
  if (!conversation) return null;

  return (
    <aside className="hidden xl:flex flex-col w-[300px] shrink-0 h-full bg-[var(--bg-sidebar)] border-l border-[var(--border-color)] overflow-y-auto">
      <div className="h-16 px-4 border-b border-[var(--border-color)] flex items-center justify-between">
        <h3 className="font-heading text-sm font-semibold text-[var(--text-primary)]">
          {conversation.type === 'group' ? 'Group Info' : 'Contact Info'}
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover-subtle)]"
          aria-label="Close info panel"
        >
          <X size={16} />
        </button>
      </div>

      <div className="p-5 flex flex-col items-center text-center border-b border-[var(--border-color)]">
        <Avatar
          initials={conversation.initials}
          color={conversation.avatarColor}
          online={conversation.online}
          size="xl"
        />
        <h4 className="font-heading text-lg font-bold mt-3 text-[var(--text-primary)]">
          {conversation.name}
        </h4>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          {conversation.username || conversation.lastSeen}
        </p>
        {(conversation.about || conversation.description) && (
          <p className="text-xs text-[var(--text-secondary)] mt-3 leading-relaxed">
            {conversation.about || conversation.description}
          </p>
        )}
      </div>

      <div className="p-4 space-y-4">
        {conversation.type === 'personal' ? (
          <div className="space-y-3 text-xs">
            <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
              <Phone size={15} className="text-[#FF7A18]" />
              <span>{conversation.phone || '+91 98000 00000'}</span>
            </div>
            <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
              <Mail size={15} className="text-[#FF7A18]" />
              <span>{conversation.email || 'user@leechat.dev'}</span>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] mb-2.5">
              <Users size={14} className="text-[#FF7A18]" />
              <span>Members ({conversation.members?.length || 0})</span>
            </div>
            <div className="space-y-2">
              {(conversation.members || []).map((m) => (
                <div key={m.id} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Avatar initials={m.initials} size="xs" online={m.online} />
                    <span className="text-[var(--text-primary)] font-medium">{m.name}</span>
                  </div>
                  {m.role === 'Admin' && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FF7A18]/15 text-[#FF7A18]">
                      Admin
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] text-xs flex items-start gap-2.5">
          <Shield size={15} className="text-[#22C55E] shrink-0 mt-0.5" />
          <span className="text-[var(--text-secondary)]">
            Synced across your linked Lee Chat devices.
          </span>
        </div>
      </div>
    </aside>
  );
}
