import React, { useEffect, useRef } from 'react';
import { Camera, CameraOff, Mic, MicOff, Phone, PhoneOff, Video } from 'lucide-react';
import { Avatar } from '../common/Avatar.jsx';

function useStreamElement(ref, stream) {
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream || null;
  }, [ref, stream]);
}

export function IncomingCallPanel({ incomingCall, busy, error, onAccept, onDecline }) {
  if (!incomingCall) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="incoming-call-title">
      <section className="sanctuary-panel w-full max-w-sm p-6 text-center shadow-2xl">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-burgundy-subtle ring-4 ring-burgundy/30">
          <Avatar name={incomingCall.callerName} url={incomingCall.callerAvatarUrl} size="lg" />
        </div>
        <p className="text-xs uppercase tracking-widest text-rose-dusty">Incoming {incomingCall.callType === 'VIDEO' ? 'video' : 'audio'} call</p>
        <h2 id="incoming-call-title" className="mt-1 text-2xl font-semibold text-ivory">{incomingCall.callerName} is calling</h2>
        <p className="mt-2 text-sm text-ivory-muted">Accepting will ask your browser for {incomingCall.callType === 'VIDEO' ? 'camera and microphone' : 'microphone'} access.</p>
        {error && <p role="alert" className="mt-3 rounded-md border border-burgundy/50 bg-burgundy-subtle p-2 text-xs text-rose-dusty">{error}</p>}
        <div className="mt-6 flex justify-center gap-3">
          <button type="button" onClick={onDecline} disabled={busy} className="btn-danger">
            <PhoneOff className="h-4 w-4" /> Decline
          </button>
          <button type="button" onClick={onAccept} disabled={busy} className="btn-primary">
            {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" /> : <Phone className="h-4 w-4" />}
            Accept
          </button>
        </div>
      </section>
    </div>
  );
}

export function ActiveCallPanel({ call, error, onEnd, onToggleMute, onToggleCamera }) {
  const remoteVideo = useRef(null);
  const localVideo = useRef(null);
  const remoteAudio = useRef(null);
  const isVideo = call?.callType === 'VIDEO';
  const remoteName = call?.role === 'caller' ? call?.calleeName : call?.callerName;
  const remoteAvatar = call?.role === 'caller' ? call?.calleeAvatarUrl : call?.callerAvatarUrl;

  useStreamElement(remoteVideo, isVideo ? call?.remoteStream : null);
  useStreamElement(localVideo, isVideo ? call?.localStream : null);
  useStreamElement(remoteAudio, !isVideo ? call?.remoteStream : null);

  if (!call) return null;

  const label = call.phase === 'calling'
    ? 'Calling…'
    : call.phase === 'active'
      ? 'Connected'
      : call.status === 'ACTIVE'
        ? 'Connecting media…'
        : 'Ringing…';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6" role="dialog" aria-modal="true" aria-labelledby="active-call-title">
      <section className="sanctuary-panel w-full max-w-3xl overflow-hidden shadow-2xl">
        <header className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            {!isVideo && <Avatar name={remoteName} url={remoteAvatar} size="sm" />}
            <div className="min-w-0">
              <h2 id="active-call-title" className="truncate text-lg font-semibold text-ivory">{remoteName || 'Your person'}</h2>
              <p className="flex items-center gap-1.5 text-xs text-ivory-subtle">
                {isVideo ? <Video className="h-3.5 w-3.5" /> : <Phone className="h-3.5 w-3.5" />}
                {label}
              </p>
            </div>
          </div>
          <span className="rounded-full border border-sage/30 bg-sage-subtle px-2.5 py-1 text-[10px] text-sage">Peer-to-peer · not recorded</span>
        </header>

        <div className={`relative flex min-h-64 items-center justify-center bg-obsidian ${isVideo ? 'aspect-video' : 'h-72 sm:h-96'}`}>
          {isVideo ? (
            <>
              <video ref={remoteVideo} autoPlay playsInline className="h-full w-full object-cover" aria-label={`${remoteName || 'Partner'} video`} />
              {!call.remoteStream && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-obsidian text-ivory-muted">
                  <Avatar name={remoteName} url={remoteAvatar} size="lg" />
                  <p className="text-sm">{label}</p>
                </div>
              )}
              <video ref={localVideo} autoPlay playsInline muted className="absolute bottom-3 right-3 aspect-video w-1/4 min-w-24 max-w-40 rounded-lg border border-hairline bg-charcoal object-cover shadow-lg" aria-label="Your camera preview" />
              {call.cameraOff && <div className="absolute bottom-3 right-3 flex aspect-video w-1/4 min-w-24 max-w-40 items-center justify-center rounded-lg border border-hairline bg-charcoal text-xs text-ivory-muted">Camera off</div>}
            </>
          ) : (
            <div className="flex flex-col items-center gap-3 text-center">
              <span className="flex h-24 w-24 items-center justify-center rounded-full border border-rose-dusty/30 bg-burgundy-subtle">
                <Avatar name={remoteName} url={remoteAvatar} size="lg" />
              </span>
              <p className="text-sm text-ivory-muted">{label}</p>
              <audio ref={remoteAudio} autoPlay />
            </div>
          )}
        </div>

        {error && <p role="alert" className="mx-4 mt-3 rounded-md border border-burgundy/50 bg-burgundy-subtle p-2 text-xs text-rose-dusty sm:mx-5">{error}</p>}

        <footer className="flex items-center justify-center gap-3 border-t border-hairline bg-surface px-4 py-4">
          <button type="button" onClick={onToggleMute} className="btn-secondary min-w-28" aria-pressed={call.muted}>
            {call.muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            {call.muted ? 'Unmute' : 'Mute'}
          </button>
          {isVideo && (
            <button type="button" onClick={onToggleCamera} className="btn-secondary min-w-28" aria-pressed={call.cameraOff}>
              {call.cameraOff ? <CameraOff className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
              {call.cameraOff ? 'Start video' : 'Camera off'}
            </button>
          )}
          <button type="button" onClick={onEnd} className="btn-danger min-w-28">
            <PhoneOff className="h-4 w-4" /> End call
          </button>
        </footer>
      </section>
    </div>
  );
}
