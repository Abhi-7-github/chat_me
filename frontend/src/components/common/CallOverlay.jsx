import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Mic, MicOff, PhoneOff, Video, VideoOff, Volume2, VolumeX } from 'lucide-react';
import { useChatStore } from '../../store/useChatStore';
import Avatar from './Avatar';

export default function CallOverlay() {
  const activeCall = useChatStore((s) => s.activeCall);
  const endCall = useChatStore((s) => s.endCall);

  const [seconds, setSeconds] = useState(0);
  const [micMuted, setMicMuted] = useState(false);
  const [cameraOn, setCameraOn] = useState(true);
  const [speakerOn, setSpeakerOn] = useState(true);

  useEffect(() => {
    if (!activeCall) {
      setSeconds(0);
      return undefined;
    }
    setCameraOn(activeCall.media === 'video');
    const interval = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [activeCall]);

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');

  return (
    <AnimatePresence>
      {activeCall && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="w-full max-w-sm rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] text-[#172554] p-6 flex flex-col items-center text-center shadow-xl"
            initial={{ scale: 0.94, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.94, y: 12 }}
          >
            <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-[#F1F5FF] text-[#FF7A18] mb-5">
              {activeCall.media === 'video' ? 'Video Call Demo' : 'Voice Call Demo'}
            </span>

            <Avatar
              initials={activeCall.initials}
              color={activeCall.avatarColor}
              size="xl"
              online
            />

            <h3 className="font-heading text-xl font-bold text-[#071D70] mt-4">{activeCall.name}</h3>
            <p className="text-sm text-[#64748B] mt-1">
              {seconds < 2 ? 'Calling...' : `Connected · ${mm}:${ss}`}
            </p>

            <div className="flex items-center gap-3 mt-7">
              <button
                type="button"
                onClick={() => setMicMuted((m) => !m)}
                className={`w-11 h-11 rounded-full flex items-center justify-center border transition-colors ${
                  micMuted
                    ? 'bg-[#FF7A18] text-white border-transparent'
                    : 'bg-[#F5F6FA] hover:bg-[#F1F5FF] text-[#071D70] border-[#E2E8F0]'
                }`}
                title={micMuted ? 'Unmute microphone' : 'Mute microphone'}
              >
                {micMuted ? <MicOff size={18} /> : <Mic size={18} />}
              </button>

              <button
                type="button"
                onClick={() => setCameraOn((c) => !c)}
                className={`w-11 h-11 rounded-full flex items-center justify-center border transition-colors ${
                  !cameraOn
                    ? 'bg-[#FF7A18] text-white border-transparent'
                    : 'bg-[#F5F6FA] hover:bg-[#F1F5FF] text-[#071D70] border-[#E2E8F0]'
                }`}
                title={cameraOn ? 'Turn camera off' : 'Turn camera on'}
              >
                {cameraOn ? <Video size={18} /> : <VideoOff size={18} />}
              </button>

              <button
                type="button"
                onClick={() => setSpeakerOn((s) => !s)}
                className="w-11 h-11 rounded-full flex items-center justify-center bg-[#F5F6FA] hover:bg-[#F1F5FF] text-[#071D70] border border-[#E2E8F0] transition-colors"
                title={speakerOn ? 'Mute speaker' : 'Enable speaker'}
              >
                {speakerOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
              </button>

              <button
                type="button"
                onClick={endCall}
                className="w-12 h-11 rounded-full flex items-center justify-center bg-red-600 hover:bg-red-500 text-white transition-colors"
                title="End call"
              >
                <PhoneOff size={18} />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
