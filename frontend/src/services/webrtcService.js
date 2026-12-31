import { socketService } from './socketService';

const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

class WebRTCService {
  constructor() {
    this.pc = null;
    this.localStream = null;
    this.remoteStream = null;
    this.pendingCandidates = [];
    this.targetUserId = null;
    this.callId = null;
    this.onRemoteStream = null;
    this.onLocalStream = null;
  }

  async initPeerConnection({ targetUserId, callId, media, onLocalStream, onRemoteStream }) {
    const preservedCandidates =
      this.pendingCandidatesCallId === callId ? [...this.pendingCandidates] : [];
    this.cleanup();
    this.pendingCandidates = preservedCandidates;
    this.pendingCandidatesCallId = callId;
    this.targetUserId = targetUserId;
    this.callId = callId;
    this.onLocalStream = onLocalStream;
    this.onRemoteStream = onRemoteStream;

    this.localStream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: media === 'video',
    });
    this.onLocalStream?.(this.localStream);

    this.pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    this.remoteStream = new MediaStream();

    this.localStream.getTracks().forEach((track) => {
      this.pc.addTrack(track, this.localStream);
    });

    this.pc.ontrack = (event) => {
      const incomingTrack = event.track;
      if (incomingTrack && !this.remoteStream.getTracks().some((t) => t.id === incomingTrack.id)) {
        this.remoteStream.addTrack(incomingTrack);
      }
      event.streams[0]?.getTracks().forEach((track) => {
        if (!this.remoteStream.getTracks().some((t) => t.id === track.id)) {
          this.remoteStream.addTrack(track);
        }
      });
      this.onRemoteStream?.(new MediaStream(this.remoteStream.getTracks()));
    };

    this.pc.onicecandidate = (event) => {
      if (event.candidate && this.targetUserId) {
        socketService.emit('call:ice-candidate', {
          targetUserId: this.targetUserId,
          callId: this.callId,
          candidate: event.candidate,
        });
      }
    };

    return this.pc;
  }

  async startOutgoingCall({ targetUserId, callId, media, onLocalStream, onRemoteStream }) {
    const pc = await this.initPeerConnection({
      targetUserId,
      callId,
      media,
      onLocalStream,
      onRemoteStream,
    });
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    socketService.emit('call:offer', {
      targetUserId,
      callId,
      sdp: offer,
      media,
    });
  }

  async acceptIncomingCall({ targetUserId, callId, offerSdp, media, onLocalStream, onRemoteStream }) {
    const pc = await this.initPeerConnection({
      targetUserId,
      callId,
      media,
      onLocalStream,
      onRemoteStream,
    });
    await pc.setRemoteDescription(new RTCSessionDescription(offerSdp));
    await this.flushPendingCandidates();

    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    socketService.emit('call:answer', {
      targetUserId,
      callId,
      sdp: answer,
    });
  }

  async handleRemoteAnswer(sdp) {
    if (!this.pc || !sdp) return;
    await this.pc.setRemoteDescription(new RTCSessionDescription(sdp));
    await this.flushPendingCandidates();
  }

  async handleRemoteIceCandidate(candidate, callId = null) {
    if (!candidate) return;
    if (!this.pc || !this.pc.remoteDescription) {
      if (callId && this.pendingCandidatesCallId && this.pendingCandidatesCallId !== callId) {
        this.pendingCandidates = [];
      }
      if (callId) this.pendingCandidatesCallId = callId;
      this.pendingCandidates.push(candidate);
      return;
    }
    try {
      await this.pc.addIceCandidate(new RTCIceCandidate(candidate));
    } catch {
      // Ignore stale ICE candidates
    }
  }

  async flushPendingCandidates() {
    while (this.pendingCandidates.length > 0) {
      const candidate = this.pendingCandidates.shift();
      try {
        await this.pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // Ignore stale ICE candidates
      }
    }
  }

  setMicMuted(muted) {
    this.localStream?.getAudioTracks().forEach((track) => {
      track.enabled = !muted;
    });
  }

  setCameraEnabled(enabled) {
    this.localStream?.getVideoTracks().forEach((track) => {
      track.enabled = enabled;
    });
  }

  cleanup() {
    this.pendingCandidates = [];
    this.pendingCandidatesCallId = null;
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }
    if (this.pc) {
      this.pc.close();
      this.pc = null;
    }
    this.remoteStream = null;
    this.targetUserId = null;
    this.callId = null;
  }
}

export const webrtcService = new WebRTCService();
