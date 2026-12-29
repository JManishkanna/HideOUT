import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from '../store/useToastStore.js';
import { callService } from '../services/callService.js';

const TERMINAL_STATUSES = new Set(['DECLINED', 'MISSED', 'DISCONNECTED', 'ENDED']);

function mediaPermissionMessage(error, callType) {
  if (error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError') {
    return `Allow ${callType === 'VIDEO' ? 'camera and microphone' : 'microphone'} access in your browser to call.`;
  }
  if (error?.name === 'NotFoundError' || error?.name === 'DevicesNotFoundError') {
    return `No ${callType === 'VIDEO' ? 'camera or microphone' : 'microphone'} was found on this device.`;
  }
  if (error?.name === 'NotReadableError') return 'Your camera or microphone is already in use by another app.';
  if (!window.isSecureContext && window.location.hostname !== 'localhost') {
    return 'Browser calling requires a secure HTTPS connection.';
  }
  return error?.message || 'Could not start the call. Check your browser permissions and try again.';
}

export function usePeerCall(enabled = true) {
  const [call, setCall] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);
  const [busy, setBusy] = useState(false);
  const [callError, setCallError] = useState('');
  const callRef = useRef(null);
  const incomingRef = useRef(null);
  const peerRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const cursorRef = useRef(0);
  const pendingCandidatesRef = useRef([]);
  const signalPollRef = useRef(false);
  const mountedRef = useRef(true);
  const disconnectTimerRef = useRef(null);
  const statusFailuresRef = useRef(0);
  const endCallRef = useRef(null);

  const publishCall = useCallback((next) => {
    callRef.current = next;
    if (mountedRef.current) setCall(next);
  }, []);

  const clearMedia = useCallback(() => {
    if (disconnectTimerRef.current !== null) window.clearTimeout(disconnectTimerRef.current);
    disconnectTimerRef.current = null;
    const peer = peerRef.current;
    peerRef.current = null;
    if (peer) {
      peer.ontrack = null;
      peer.onicecandidate = null;
      peer.onconnectionstatechange = null;
      try { peer.close(); } catch {}
    }
    [localStreamRef.current, remoteStreamRef.current].forEach((stream) => {
      stream?.getTracks?.().forEach((track) => track.stop());
    });
    localStreamRef.current = null;
    remoteStreamRef.current = null;
    pendingCandidatesRef.current = [];
    cursorRef.current = 0;
  }, []);

  const finishCall = useCallback(async ({ tellServer = false, message = '' } = {}) => {
    const currentCall = callRef.current;
    if (!currentCall) return;
    callRef.current = null;
    if (mountedRef.current) setCall(null);
    clearMedia();
    if (tellServer && currentCall.id) {
      await callService.end(currentCall.id).catch(() => {});
    }
    if (message) {
      if (message.startsWith('Your')) toast.info(message);
      else toast.error(message);
    }
  }, [clearMedia]);
  endCallRef.current = finishCall;

  const createPeer = useCallback((callInfo, stream, iceServers) => {
    if (typeof window.RTCPeerConnection !== 'function') {
      throw new Error('This browser does not support WebRTC calling.');
    }
    const peer = new window.RTCPeerConnection({
      iceServers: (iceServers || []).map((server) => ({
        urls: server.urls,
        ...(server.username ? { username: server.username } : {}),
        ...(server.credential ? { credential: server.credential } : {}),
      })),
    });
    peerRef.current = peer;
    stream.getTracks().forEach((track) => peer.addTrack(track, stream));
    peer.onicecandidate = (event) => {
      if (event.candidate) {
        const candidate = event.candidate.toJSON ? event.candidate.toJSON() : event.candidate;
        callService.sendSignal(callInfo.id, 'ICE_CANDIDATE', JSON.stringify(candidate)).catch(() => {});
      }
    };
    peer.ontrack = (event) => {
      let remote = event.streams?.[0];
      if (!remote && event.track) {
        remote = remoteStreamRef.current || new window.MediaStream();
        if (!remote.getTracks().some((track) => track.id === event.track.id)) remote.addTrack(event.track);
      }
      if (!remote) return;
      remoteStreamRef.current = remote;
      const current = callRef.current;
      if (current) publishCall({ ...current, remoteStream: remote, phase: 'active' });
    };
    peer.onconnectionstatechange = () => {
      if (peerRef.current !== peer) return;
      if (peer.connectionState === 'connected') {
        if (disconnectTimerRef.current !== null) window.clearTimeout(disconnectTimerRef.current);
        disconnectTimerRef.current = null;
        const current = callRef.current;
        if (current) publishCall({ ...current, phase: 'active' });
      } else if (peer.connectionState === 'failed' || peer.connectionState === 'closed') {
        endCallRef.current?.({
          tellServer: true,
          message: 'The call connection ended. Try again on a different network if this keeps happening.',
        });
      } else if (peer.connectionState === 'disconnected' && disconnectTimerRef.current === null) {
        disconnectTimerRef.current = window.setTimeout(() => {
          if (peerRef.current === peer && peer.connectionState === 'disconnected') {
            endCallRef.current?.({ tellServer: true, message: 'The call connection was lost.' });
          }
        }, 12000);
      }
    };
    return peer;
  }, [publishCall]);

  const startCall = useCallback(async (callType) => {
    if (busy || callRef.current) return;
    setBusy(true);
    setCallError('');
    let stream;
    let startedCall;
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Browser calling needs HTTPS and a browser with microphone support.');
      }
      stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callType === 'VIDEO',
      });
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      localStreamRef.current = stream;
      const iceServers = await callService.getIceServers();
      const serverCall = await callService.start(callType);
      startedCall = serverCall;
      if (!mountedRef.current) {
        await callService.end(serverCall.id).catch(() => {});
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const nextCall = {
        ...serverCall,
        role: 'caller',
        phase: 'calling',
        localStream: stream,
        remoteStream: null,
        muted: false,
        cameraOff: false,
      };
      publishCall(nextCall);
      const peer = createPeer(serverCall, stream, iceServers);
      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      await callService.sendSignal(serverCall.id, 'OFFER', JSON.stringify(peer.localDescription));
    } catch (error) {
      if (startedCall) await callService.end(startedCall.id).catch(() => {});
      stream?.getTracks?.().forEach((track) => track.stop());
      if (localStreamRef.current === stream) localStreamRef.current = null;
      clearMedia();
      const message = mediaPermissionMessage(error, callType);
      if (mountedRef.current) {
        setCall(null);
        callRef.current = null;
        setCallError(message);
      }
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  }, [busy, clearMedia, createPeer, publishCall]);

  const acceptCall = useCallback(async () => {
    const pending = incomingRef.current;
    if (!pending || busy) return;
    setBusy(true);
    setCallError('');
    let stream;
    let accepted;
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Browser calling needs HTTPS and a browser with microphone support.');
      }
      stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: pending.callType === 'VIDEO',
      });
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      localStreamRef.current = stream;
      const iceServers = await callService.getIceServers();
      accepted = await callService.accept(pending.id);
      const nextCall = {
        ...accepted,
        role: 'callee',
        phase: 'connecting',
        localStream: stream,
        remoteStream: null,
        muted: false,
        cameraOff: false,
      };
      publishCall(nextCall);
      setIncomingCall(null);
      incomingRef.current = null;
      createPeer(accepted, stream, iceServers);
    } catch (error) {
      if (accepted) await callService.end(accepted.id).catch(() => {});
      stream?.getTracks?.().forEach((track) => track.stop());
      if (localStreamRef.current === stream) localStreamRef.current = null;
      clearMedia();
      if (mountedRef.current) {
        setCallError(mediaPermissionMessage(error, pending.callType));
        if (accepted) {
          setCall(null);
          callRef.current = null;
        }
      }
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  }, [busy, clearMedia, createPeer, publishCall]);

  const declineCall = useCallback(async () => {
    const pending = incomingRef.current;
    if (!pending) return;
    incomingRef.current = null;
    setIncomingCall(null);
    await callService.decline(pending.id).catch(() => {});
  }, []);

  const toggleMute = useCallback(() => {
    const current = callRef.current;
    const stream = localStreamRef.current;
    if (!current || !stream) return;
    const muted = !current.muted;
    stream.getAudioTracks().forEach((track) => { track.enabled = !muted; });
    publishCall({ ...current, muted });
  }, [publishCall]);

  const toggleCamera = useCallback(() => {
    const current = callRef.current;
    const stream = localStreamRef.current;
    if (!current || !stream?.getVideoTracks().length) return;
    const cameraOff = !current.cameraOff;
    stream.getVideoTracks().forEach((track) => { track.enabled = !cameraOff; });
    publishCall({ ...current, cameraOff });
  }, [publishCall]);

  const processSignals = useCallback(async (callId, isActive) => {
    if (signalPollRef.current || !peerRef.current || !callRef.current) return;
    signalPollRef.current = true;
    try {
      let signals;
      try {
        signals = await callService.getSignals(callId, cursorRef.current);
      } catch {
        return;
      }
      for (const signal of signals) {
        if (!isActive() || !peerRef.current) break;
        cursorRef.current = Math.max(cursorRef.current, signal.sequence);
        const peer = peerRef.current;
        try {
          const payload = JSON.parse(signal.payload);
          if (signal.kind === 'OFFER' && callRef.current?.role === 'callee') {
            await peer.setRemoteDescription(payload);
            for (const candidate of pendingCandidatesRef.current.splice(0)) {
              await peer.addIceCandidate(candidate).catch(() => {});
            }
            const answer = await peer.createAnswer();
            await peer.setLocalDescription(answer);
            await callService.sendSignal(callId, 'ANSWER', JSON.stringify(peer.localDescription));
          } else if (signal.kind === 'ANSWER' && callRef.current?.role !== 'callee') {
            await peer.setRemoteDescription(payload);
            for (const candidate of pendingCandidatesRef.current.splice(0)) {
              await peer.addIceCandidate(candidate).catch(() => {});
            }
          } else if (signal.kind === 'ICE_CANDIDATE') {
            if (peer.remoteDescription) await peer.addIceCandidate(payload).catch(() => {});
            else pendingCandidatesRef.current.push(payload);
          }
        } catch {
          if (isActive()) {
            endCallRef.current?.({ tellServer: true, message: 'The call could not process its connection details.' });
          }
          break;
        }
      }
    } finally {
      signalPollRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    mountedRef.current = true;
    let active = true;
    const checkIncoming = async () => {
      if (callRef.current) return;
      try {
        const pending = await callService.getIncoming();
        if (!active) return;
        const first = pending?.[0] || null;
        incomingRef.current = first;
        setIncomingCall(first);
      } catch {
        // Incoming-call polling can retry on its next interval.
      }
    };
    checkIncoming();
    const intervalId = window.setInterval(checkIncoming, 3000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [enabled]);

  useEffect(() => {
    if (!call?.id) return undefined;
    let active = true;
    const pollSignals = () => processSignals(call.id, () => active);
    const syncStatus = async () => {
      try {
        const response = await callService.getCall(call.id);
        statusFailuresRef.current = 0;
        if (TERMINAL_STATUSES.has(response.status)) {
          const messages = {
            DECLINED: 'Your call was declined.',
            MISSED: 'The incoming call was not answered.',
            DISCONNECTED: 'The call connection was lost.',
            ENDED: 'The call has ended.',
          };
          endCallRef.current?.({ message: messages[response.status] });
          return;
        }
        const current = callRef.current;
        if (current && current.status !== response.status) publishCall({ ...current, status: response.status });
      } catch {
        statusFailuresRef.current += 1;
        if (statusFailuresRef.current >= 4) {
          endCallRef.current?.({ message: 'The call could not reach the signaling service.' });
        }
      }
    };
    const heartbeat = () => callService.heartbeat(call.id).catch(() => {});
    pollSignals();
    syncStatus();
    heartbeat();
    const signalInterval = window.setInterval(pollSignals, 900);
    const statusInterval = window.setInterval(syncStatus, 2500);
    const heartbeatInterval = window.setInterval(heartbeat, 8000);
    return () => {
      active = false;
      window.clearInterval(signalInterval);
      window.clearInterval(statusInterval);
      window.clearInterval(heartbeatInterval);
    };
  }, [call?.id, processSignals, publishCall]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      const current = callRef.current;
      callRef.current = null;
      clearMedia();
      if (current?.id) callService.end(current.id).catch(() => {});
    };
  }, [clearMedia]);

  return {
    call,
    incomingCall,
    busy,
    callError,
    startCall,
    acceptCall,
    declineCall,
    endCall: () => finishCall({ tellServer: true }),
    toggleMute,
    toggleCamera,
  };
}
