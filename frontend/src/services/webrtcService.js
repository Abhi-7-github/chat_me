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
    this.cleanup();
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
      event.streams[0]?.getTracks().forEach((track) => {
        this.remoteStream.addTrack(track);
      });
      this.onRemoteStream?.(this.remoteStream);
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

  async handleRemoteIceCandidate(candidate) {
    if (!candidate) return;
    if (!this.pc || !this.pc.remoteDescription) {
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
