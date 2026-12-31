import { useState } from 'react';
import { LockIcon, PlusIcon, UsersIcon } from '../components/Icons';

export default function GroupsPage({ conversations, onOpenGroupChat, onCreateGroup }) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');

  const groups = conversations.filter((c) => c.type === 'group');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = groupName.trim();
    if (!trimmed) return;
    onCreateGroup({
      name: trimmed,
      description: groupDesc.trim() || 'Shared group synced across Web & Mobile devices',
    });
    setGroupName('');
    setGroupDesc('');
    setShowCreateModal(false);
  };

  return (
    <div className="page-scroll">
      <div className="page-container">
        <div className="page-header">
          <div>
            <h1>Groups</h1>
            <p>End-to-end encrypted group rooms synchronized across your Web and Flutter devices.</p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            <PlusIcon size={16} />
            <span>New Group</span>
          </button>
        </div>

        <div className="cards-grid">
          {groups.map((group) => {
            const lastMsg = group.messages[group.messages.length - 1];
            return (
              <article key={group.id} className="card">
                <div className="card-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div className="avatar avatar-lg" style={{ backgroundColor: group.avatarColor }}>
                      {group.initials}
                    </div>
                    <div>
                      <h3 style={{ margin: '0 0 4px 0', fontSize: '1.02rem' }}>{group.name}</h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        <UsersIcon size={13} />
                        <span>{group.membersCount || 3} members</span>
                        <span>·</span>
                        <LockIcon size={12} />
                        <span>E2EE</span>
                      </div>
                    </div>
                  </div>
                  {group.unreadCount > 0 && (
                    <span className="unread-pill">{group.unreadCount}</span>
                  )}
                </div>

                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  {group.description || 'Synchronized multi-device group conversation.'}
                </p>

                {lastMsg && (
                  <div className="mono-box" style={{ fontFamily: 'var(--font-sans)' }}>
                    <strong>{lastMsg.senderName}:</strong> {lastMsg.text}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 'auto' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onOpenGroupChat(group.id)}
                  >
                    Open Group Chat
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Create Group">
          <form className="modal-card" onSubmit={handleSubmit}>
            <h3 style={{ margin: 0 }}>Create New Group</h3>
            <div className="form-group">
              <label className="form-label" htmlFor="group-name">Group Name</label>
              <input
                id="group-name"
                type="text"
                className="form-input"
                placeholder="e.g. Mobile Release Crew"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                autoFocus
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="group-desc">Description</label>
              <input
                id="group-desc"
                type="text"
                className="form-input"
                placeholder="What is this group about?"
                value={groupDesc}
                onChange={(e) => setGroupDesc(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowCreateModal(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Create Group
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
