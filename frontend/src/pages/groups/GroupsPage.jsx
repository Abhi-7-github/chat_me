import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MessageSquare, Plus, Shield, Trash2, UserPlus, UsersRound } from 'lucide-react';
import Avatar from '../../components/common/Avatar';
import Modal from '../../components/common/Modal';
import { useChatStore } from '../../store/useChatStore';

export default function GroupsPage() {
  const navigate = useNavigate();
  const {
    conversations,
    contacts,
    createConversation,
    selectConversation,
    addGroupMember,
    removeGroupMember,
  } = useChatStore();

  const groups = conversations.filter((c) => c.type === 'group');
  const [selectedGroupId, setSelectedGroupId] = useState(groups[0]?.id || null);
  const [createOpen, setCreateOpen] = useState(false);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');

  const selectedGroup = groups.find((g) => g.id === selectedGroupId) || groups[0] || null;

  const handleCreateGroup = (e) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    const id = createConversation({
      name: groupName.trim(),
      type: 'group',
      description: groupDesc.trim() || 'Lee Chat multi-device group workspace.',
    });
    setSelectedGroupId(id);
    setGroupName('');
    setGroupDesc('');
    setCreateOpen(false);
  };

  return (
    <div className="flex-1 overflow-y-auto p-5 sm:p-8">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-5xl mx-auto space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl font-bold">Groups</h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              Manage team rooms, members, admins, and group conversations.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-[#FF7A18] text-white text-xs font-semibold flex items-center gap-2 hover:opacity-95"
          >
            <Plus size={16} />
            <span>Create Group</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Group List */}
          <div className="space-y-2.5">
            {groups.map((group) => (
              <button
                key={group.id}
                type="button"
                onClick={() => setSelectedGroupId(group.id)}
                className={`w-full flex items-center gap-3 p-3.5 rounded-2xl border text-left transition-colors ${
                  selectedGroup?.id === group.id
                    ? 'bg-[var(--bg-active)] border-[#FF7A18]/50'
                    : 'bg-[var(--bg-surface)] border-[var(--border-color)] hover:border-[#2949A6]'
                }`}
              >
                <Avatar initials={group.initials} color={group.avatarColor} online={group.online} />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-sm truncate">{group.name}</div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {group.members?.length || 0} members
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Group Details & Members */}
          <div className="lg:col-span-2">
            {selectedGroup ? (
              <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[var(--border-color)]">
                  <div className="flex items-center gap-3.5">
                    <Avatar
                      initials={selectedGroup.initials}
                      color={selectedGroup.avatarColor}
                      size="lg"
                      online={selectedGroup.online}
                    />
                    <div>
                      <h2 className="font-heading text-xl font-bold">{selectedGroup.name}</h2>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                        {selectedGroup.description}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      selectConversation(selectedGroup.id);
                      navigate('/chats');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[var(--bg-active)] text-xs font-semibold flex items-center gap-1.5 hover:opacity-90"
                  >
                    <MessageSquare size={14} className="text-[#FF7A18]" />
                    <span>Open Group Chat</span>
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <UsersRound size={16} className="text-[#FF7A18]" />
                    <span>Members ({selectedGroup.members?.length || 0})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAddMemberOpen(true)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-[var(--border-color)] hover:bg-[var(--bg-hover-subtle)] flex items-center gap-1.5"
                  >
                    <UserPlus size={14} />
                    <span>Add Member</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {(selectedGroup.members || []).map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)]"
                    >
                      <div className="flex items-center gap-2.5">
                        <Avatar initials={member.initials} size="sm" online={member.online} />
                        <div>
                          <div className="text-sm font-medium">{member.name}</div>
                          <div className="text-[11px] text-[var(--text-secondary)] flex items-center gap-1">
                            {member.role === 'Admin' && (
                              <Shield size={11} className="text-[#FF7A18]" />
                            )}
                            <span>{member.role}</span>
                          </div>
                        </div>
                      </div>

                      {member.role !== 'Admin' && (
                        <button
                          type="button"
                          onClick={() => removeGroupMember(selectedGroup.id, member.id)}
                          className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-red-400 hover:bg-red-500/10"
                          title="Remove member"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-10 text-center">
                <p className="text-sm text-[var(--text-secondary)]">Create a group to get started.</p>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create New Group">
        <form onSubmit={handleCreateGroup} className="space-y-3">
          <input
            type="text"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder="Group Name"
            className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
            required
          />
          <textarea
            rows={3}
            value={groupDesc}
            onChange={(e) => setGroupDesc(e.target.value)}
            placeholder="Group description..."
            className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
          />
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--border-color)]"
            >
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF7A18] text-white">
              Create Group
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={addMemberOpen} onClose={() => setAddMemberOpen(false)} title="Add Group Member">
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {contacts.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                if (selectedGroup) {
                  addGroupMember(selectedGroup.id, c);
                }
                setAddMemberOpen(false);
              }}
              className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-[var(--bg-hover-subtle)] text-left"
            >
              <div className="flex items-center gap-2.5">
                <Avatar initials={c.initials} color={c.avatarColor} size="sm" online={c.online} />
                <span className="text-sm font-medium">{c.name}</span>
              </div>
              <span className="text-xs font-semibold text-[#FF7A18]">Add</span>
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}
