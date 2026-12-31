import { motion } from 'framer-motion';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Phone,
  PhoneMissed,
  Video,
} from 'lucide-react';
import Avatar from '../../components/common/Avatar';
import { useChatStore } from '../../store/useChatStore';

export default function CallsPage() {
  const calls = useChatStore((s) => s.calls);
  const startCall = useChatStore((s) => s.startCall);

  return (
    <div className="flex-1 overflow-y-auto p-5 sm:p-8">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-3xl mx-auto space-y-5"
      >
        <div>
          <h1 className="font-heading text-2xl font-bold">Calls</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Recent voice and video call history (frontend call demo).
          </p>
        </div>

        <div className="space-y-2.5">
          {calls.map((call) => {
            const isMissed = call.status === 'missed';
            return (
              <div
                key={call.id}
                className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar initials={call.initials} color={call.avatarColor} />
                  <div className="min-w-0">
                    <div className={`text-sm font-semibold truncate ${isMissed ? 'text-red-400' : ''}`}>
                      {call.name}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] mt-0.5">
                      {call.direction === 'incoming' && (
                        <ArrowDownLeft size={13} className="text-[#22C55E]" />
                      )}
                      {call.direction === 'outgoing' && (
                        <ArrowUpRight size={13} className="text-[#2949A6]" />
                      )}
                      {call.direction === 'missed' && (
                        <PhoneMissed size={13} className="text-red-400" />
                      )}
                      <span>{call.timestamp}</span>
                      <span>·</span>
                      <span>{call.duration}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      startCall({
                        contactId: call.contactId,
                        name: call.name,
                        initials: call.initials,
                        avatarColor: call.avatarColor,
                        media: 'audio',
                      })
                    }
                    className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-hover-subtle)] hover:text-[#FF7A18]"
                    title="Voice call again"
                  >
                    <Phone size={17} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      startCall({
                        contactId: call.contactId,
                        name: call.name,
                        initials: call.initials,
                        avatarColor: call.avatarColor,
                        media: 'video',
                      })
                    }
                    className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-hover-subtle)] hover:text-[#FF7A18]"
                    title="Video call again"
                  >
                    <Video size={17} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
