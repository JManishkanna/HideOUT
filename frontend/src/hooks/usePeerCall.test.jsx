import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { callService } from '../services/callService.js';
import { usePeerCall } from './usePeerCall.js';

vi.mock('../services/callService.js', () => ({
  callService: {
    getIceServers: vi.fn(),
    getIncoming: vi.fn(),
    start: vi.fn(),
    getCall: vi.fn(),
    accept: vi.fn(),
    decline: vi.fn(),
    end: vi.fn(),
    heartbeat: vi.fn(),
    sendSignal: vi.fn(),
    getSignals: vi.fn(),
  },
}));

const outgoing = {
  id: 'call-1',
  callerId: 'me',
  callerName: 'Alex',
  calleeId: 'partner',
  calleeName: 'Sam',
  callType: 'AUDIO',
  status: 'RINGING',
};
const incoming = {
  ...outgoing,
  callerId: 'partner',
  callerName: 'Sam',
  calleeId: 'me',
  calleeName: 'Alex',
  callType: 'VIDEO',
};

function installMediaDevices() {
  const audioTrack = { id: 'mic', kind: 'audio', enabled: true, stop: vi.fn() };
  const videoTrack = { id: 'cam', kind: 'video', enabled: true, stop: vi.fn() };
  const stream = {
    getTracks: () => [audioTrack, videoTrack],
    getAudioTracks: () => [audioTrack],
    getVideoTracks: () => [videoTrack],
  };
  const getUserMedia = vi.fn().mockResolvedValue(stream);
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia },
  });
  return { audioTrack, videoTrack, getUserMedia, stream };
}

function installPeerConnection() {
  class FakePeerConnection {
    constructor() {
      this.connectionState = 'new';
      this.localDescription = null;
      this.remoteDescription = null;
    }

    addTrack() {}
    createOffer() { return Promise.resolve({ type: 'offer', sdp: 'local-offer' }); }
    createAnswer() { return Promise.resolve({ type: 'answer', sdp: 'local-answer' }); }
    setLocalDescription(description) { this.localDescription = description; return Promise.resolve(); }
    setRemoteDescription(description) { this.remoteDescription = description; return Promise.resolve(); }
    addIceCandidate() { return Promise.resolve(); }
    close() { this.connectionState = 'closed'; }
  }
  Object.defineProperty(window, 'RTCPeerConnection', { configurable: true, value: FakePeerConnection });
}

describe('usePeerCall', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    callService.getIceServers.mockResolvedValue([{ urls: ['stun:stun.example.test:3478'] }]);
    callService.getIncoming.mockResolvedValue([]);
    callService.getCall.mockResolvedValue({ ...outgoing });
    callService.getSignals.mockResolvedValue([]);
    callService.heartbeat.mockResolvedValue({});
    callService.sendSignal.mockResolvedValue({});
    callService.end.mockResolvedValue({});
    installPeerConnection();
  });

  it('only requests microphone access after an explicit start and sends an offer', async () => {
    const media = installMediaDevices();
    callService.start.mockResolvedValue(outgoing);
    const { result, unmount } = renderHook(() => usePeerCall());

    expect(media.getUserMedia).not.toHaveBeenCalled();
    await act(async () => {
      await result.current.startCall('AUDIO');
    });

    expect(media.getUserMedia).toHaveBeenCalledWith({ audio: true, video: false });
    expect(callService.start).toHaveBeenCalledWith('AUDIO');
    expect(callService.sendSignal).toHaveBeenCalledWith('call-1', 'OFFER', expect.stringContaining('local-offer'));
    expect(result.current.call.phase).toBe('calling');

    unmount();
    await waitFor(() => expect(media.audioTrack.stop).toHaveBeenCalled());
    expect(callService.end).toHaveBeenCalledWith('call-1');
  });

  it('waits for the user to accept an incoming video call before requesting camera and mic', async () => {
    const media = installMediaDevices();
    callService.getIncoming.mockResolvedValue([incoming]);
    callService.accept.mockResolvedValue({ ...incoming, status: 'ACTIVE' });
    const { result } = renderHook(() => usePeerCall());

    await waitFor(() => expect(result.current.incomingCall?.id).toBe('call-1'));
    expect(media.getUserMedia).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.acceptCall();
    });

    expect(media.getUserMedia).toHaveBeenCalledWith({ audio: true, video: true });
    expect(callService.accept).toHaveBeenCalledWith('call-1');
    expect(result.current.call.role).toBe('callee');
    expect(result.current.incomingCall).toBeNull();
  });
});
