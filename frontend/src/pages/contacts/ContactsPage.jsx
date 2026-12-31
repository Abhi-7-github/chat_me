import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, MessageSquare, Phone, Search, UserPlus, Users } from 'lucide-react';
import Avatar from '../../components/common/Avatar';
import Modal from '../../components/common/Modal';
import { useChatStore } from '../../store/useChatStore';

export default function ContactsPage() {
  const navigate = useNavigate();
  const { contacts, conversations, addContact, createConversation, selectConversation, startCall } =
    useChatStore();

  const [query, setQuery] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [selectedContact, setSelectedContact] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '', about: '' });

  const grouped = useMemo(() => {
    const filtered = contacts
      .filter(
        (c) =>
          c.name.toLowerCase().includes(query.toLowerCase()) ||
          c.username.toLowerCase().includes(query.toLowerCase())
      )
      .sort((a, b) => a.name.localeCompare(b.name));

    return filtered.reduce((acc, contact) => {
      const letter = contact.name[0]?.toUpperCase() || '#';
      if (!acc[letter]) acc[letter] = [];
      acc[letter].push(contact);
      return acc;
    }, {});
  }, [contacts, query]);

  const handleStartChat = (contact) => {
    const existing = conversations.find(
      (c) => c.type === 'personal' && (c.peerUserId === contact.id || c.name.toLowerCase() === contact.name.toLowerCase())
    );
    if (existing) {
      selectConversation(existing.id);
    } else {
      createConversation({ name: contact.name, type: 'personal', participantId: contact.id });
    }
    navigate('/chats');
  };

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    addContact(form);
    setForm({ name: '', phone: '', email: '', about: '' });
    setAddOpen(false);
  };

  const letters = Object.keys(grouped);

  return (
    <div className="flex-1 overflow-y-auto p-5 sm:p-8">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl mx-auto space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl font-bold">Contacts</h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              {contacts.length} people on Lee Chat
            </p>
          </div>

          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-[#FF7A18] text-white text-xs font-semibold flex items-center gap-2 hover:opacity-95"
          >
            <UserPlus size={16} />
            <span>Add Contact</span>
          </button>
        </div>

        <div className="relative">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search contacts by name or @username..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm bg-[var(--bg-sidebar)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
          />
        </div>

        {letters.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-12 text-center">
            <Users size={30} className="mx-auto text-[#FF7A18] mb-3" />
            <h2 className="font-heading text-base font-semibold">No contacts found</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              {query ? 'Try a different search query.' : 'Add your first contact to start chatting.'}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {letters.map((letter) => (
              <div key={letter} className="space-y-2">
                <div className="text-xs font-bold text-[#FF7A18] px-1">{letter}</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {grouped[letter].map((contact) => (
                    <div
                      key={contact.id}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] hover:border-[#2949A6] transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedContact(contact)}
                        className="flex items-center gap-3 min-w-0 text-left flex-1"
                      >
                        <Avatar
                          initials={contact.initials}
                          color={contact.avatarColor}
                          online={contact.online}
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">{contact.name}</div>
                          <div className="text-xs text-[var(--text-secondary)] truncate">
                            {contact.about}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleStartChat(contact)}
                          className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-hover-subtle)] hover:text-[#FF7A18]"
                          title="Start conversation"
                        >
                          <MessageSquare size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            startCall({
                              contactId: contact.id,
                              name: contact.name,
                              initials: contact.initials,
                              avatarColor: contact.avatarColor,
                              media: 'audio',
                            })
                          }
                          className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-hover-subtle)] hover:text-[var(--text-primary)]"
                          title="Voice call"
                        >
                          <Phone size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Contact">
        <form onSubmit={handleAddSubmit} className="space-y-3">
          <input
            type="text"
            placeholder="Full Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
            required
          />
          <input
            type="tel"
            placeholder="Phone Number"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
          />
          <input
            type="email"
            placeholder="Email Address"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
          />
          <input
            type="text"
            placeholder="About / Status"
            value={form.about}
            onChange={(e) => setForm({ ...form, about: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
          />
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--border-color)]"
            >
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF7A18] text-white">
              Save Contact
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(selectedContact)}
        onClose={() => setSelectedContact(null)}
        title="Contact Profile"
      >
        {selectedContact && (
          <div className="space-y-4">
            <div className="flex items-center gap-3.5">
              <Avatar
                initials={selectedContact.initials}
                color={selectedContact.avatarColor}
                online={selectedContact.online}
                size="lg"
              />
              <div>
                <h4 className="font-heading text-lg font-bold">{selectedContact.name}</h4>
                <p className="text-xs text-[var(--text-secondary)]">
                  {selectedContact.username} · {selectedContact.lastSeen}
                </p>
              </div>
            </div>
            <p className="text-sm text-[var(--text-secondary)]">{selectedContact.about}</p>
            <div className="space-y-2 text-xs text-[var(--text-secondary)]">
              <div className="flex items-center gap-2">
                <Phone size={14} className="text-[#FF7A18]" />
                <span>{selectedContact.phone}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail size={14} className="text-[#FF7A18]" />
                <span>{selectedContact.email}</span>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  handleStartChat(selectedContact);
                  setSelectedContact(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF7A18] text-white"
              >
                Message {selectedContact.name.split(' ')[0]}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
