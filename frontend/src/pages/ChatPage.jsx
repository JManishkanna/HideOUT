import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Check,
  Clock3,
  LoaderCircle,
  MapPin,
  MessageCircle,
  Palette,
  Phone,
  Send,
  ShieldCheck,
  Square,
  Video,
} from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { Avatar } from '../components/common/Avatar.jsx';
import { ActiveCallPanel, IncomingCallPanel } from '../components/chat/CallPanel.jsx';
import { useAuthStore } from '../store/useAuthStore.js';
import { toast } from '../store/useToastStore.js';
import { chatService } from '../services/chatService.js';
import { userService } from '../services/userService.js';
import { usePeerCall } from '../hooks/usePeerCall.js';

const WALLPAPERS = [
  { id: 'none', name: 'Sanctuary', style: 'linear-gradient(145deg, rgba(38,35,39,.96), rgba(20,25,27,.98))' },
  { id: 'rose', name: 'Rose glow', style: 'radial-gradient(ellipse at 18% 20%, rgba(128,67,81,.72), transparent 55%), linear-gradient(145deg, #261c22, #171a1d)' },
  { id: 'starlight', name: 'Starlight', style: 'radial-gradient(ellipse at 80% 8%, rgba(87,101,145,.65), transparent 50%), linear-gradient(145deg, #171c2b, #1d1922)' },
  { id: 'linen', name: 'Soft linen', style: 'radial-gradient(ellipse at 80% 10%, rgba(198,151,121,.32), transparent 50%), linear-gradient(145deg, #352c29, #211f20)' },
  { id: 'ocean', name: 'Quiet ocean', style: 'radial-gradient(ellipse at 16% 12%, rgba(63,123,136,.44), transparent 54%), linear-gradient(145deg, #19282c, #1c2026)' },
];
const PIN_EMOJIS = ['❤️', '💛', '💚', '💙', '💜', '🧡', '📍', '🏠', '🌙', '⭐', '🐻', '🐱', '🐶', '🌷', '✨'];

function getWallpaperStyle(conversation) {
  if (conversation?.wallpaperCustomUrl) {
    const url = conversation.wallpaperCustomUrl;
    if (url.startsWith('https://') || /^data:image\/(png|jpeg|webp|gif);base64,/.test(url)) {
      return { backgroundImage: `linear-gradient(rgba(12, 14, 16, ${Math.min(0.85, Math.max(0, conversation.wallpaperDim || 35) / 100)}), rgba(12, 14, 16, .88)), url(${JSON.stringify(url)})`, backgroundSize: 'cover', backgroundPosition: 'center' };
    }
  }
  return { backgroundImage: WALLPAPERS.find((item) => item.id === conversation?.wallpaperPreset)?.style || WALLPAPERS[0].style };
}

function getPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Location sharing is not supported by this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      maximumAge: 10000,
      timeout: 20000,
    });
  });
}

function formatTime(date) {
  if (!date) return '';
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(date));
}

function locationError(error) {
  if (error?.code === 1) return 'Location permission was denied. Allow location access in your browser settings to share.';
  if (error?.code === 3) return 'Could not get a location fix in time. Check your device location settings and try again.';
  return error?.message || 'Could not access your location. Please try again.';
}

export default function ChatPage() {
  const { user, couple, setUser } = useAuthStore();
  const isPaired = (couple?.memberCount || 0) >= 2;
  const partner = couple?.members?.find((member) => !member.isSelf);
  const peerCall = usePeerCall(isPaired);
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(isPaired);
  const [sending, setSending] = useState(false);
  const [shareBusy, setShareBusy] = useState(false);
  const [shareError, setShareError] = useState('');
  const [wallpaperUrl, setWallpaperUrl] = useState('');
  const [wallpaperBusy, setWallpaperBusy] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [selectedPin, setSelectedPin] = useState('❤️');
  const [pinPickerFor, setPinPickerFor] = useState(null);
  const [lastRefresh, setLastRefresh] = useState(null);
  const [locationOptIn, setLocationOptIn] = useState(false);
  const watchIdRef = useRef(null);
  const expiryTimerRef = useRef(null);
  const mountedRef = useRef(true);
  const ownSessionRef = useRef(null);
  const lastLocationSentRef = useRef(0);
  const endOfMessagesRef = useRef(null);

  const ownSession = useMemo(
    () => sessions.find((session) => session.userId === user?.id) || null,
    [sessions, user?.id],
  );
  const partnerSession = useMemo(
    () => sessions.find((session) => session.userId !== user?.id) || null,
    [sessions, user?.id],
  );
  ownSessionRef.current = ownSession;

  const refresh = useCallback(async () => {
    if (!isPaired) return;
    const [activeConversation, messagePage, activeSessions] = await Promise.all([
      chatService.getConversation(),
      chatService.getMessages(),
      chatService.getLocationSessions(),
    ]);
    const currentShare = ownSessionRef.current;
    if (currentShare && !(activeSessions || []).some((session) => session.id === currentShare.id)) {
      if (watchIdRef.current !== null && navigator.geolocation) navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
      if (expiryTimerRef.current !== null) window.clearTimeout(expiryTimerRef.current);
      expiryTimerRef.current = null;
      setShareError('Your location share ended, or its privacy consent is no longer enabled.');
    }
    setConversation(activeConversation);
    setMessages((messagePage.items || []).slice().reverse());
    setSessions(activeSessions || []);
    setWallpaperUrl(activeConversation.wallpaperCustomUrl || '');
    setLastRefresh(new Date());
  }, [isPaired]);

  useEffect(() => {
    if (!isPaired) {
      setLoading(false);
      return undefined;
    }
    let active = true;
    refresh()
      .catch(() => {
        if (active) toast.error('Could not load your private chat. Please refresh and try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    userService.getPrivacy()
      .then((settings) => {
        if (active) setLocationOptIn(Boolean(settings.locationSharingOptIn));
      })
      .catch(() => {
        if (active) setShareError('Could not load location-sharing consent. Check Privacy settings before sharing.');
      });
    const intervalId = window.setInterval(() => {
      refresh().catch(() => {});
    }, 8000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [isPaired, refresh]);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      if (expiryTimerRef.current !== null) window.clearTimeout(expiryTimerRef.current);
      const currentSession = ownSessionRef.current;
      if (currentSession) chatService.stopLocation(currentSession.id).catch(() => {});
    };
  }, []);

  const sendMessage = async (event) => {
    event.preventDefault();
    const content = messageText.trim();
    if (!content || sending) return;
    setSending(true);
    try {
      const sent = await chatService.sendMessage(content);
      setMessages((current) => [...current, sent]);
      setMessageText('');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Your message could not be sent.');
    } finally {
      setSending(false);
    }
  };

  const uploadAvatar = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      toast.error('Choose a JPG, PNG, WebP, or GIF image.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Profile photos must be 10 MB or smaller.');
      return;
    }
    setAvatarBusy(true);
    try {
      const updatedUser = await userService.uploadAvatar(file);
      setUser(updatedUser);
      toast.success('Your profile photo is updated in chat and your HideOUT.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Profile photo could not be uploaded.');
    } finally {
      setAvatarBusy(false);
    }
  };

  const saveWallpaper = async (preset, customUrl = wallpaperUrl) => {
    if (wallpaperBusy) return;
    setWallpaperBusy(true);
    try {
      const updated = await chatService.updateWallpaper({
        wallpaperPreset: preset,
        wallpaperCustomUrl: customUrl.trim() || null,
        wallpaperDim: 35,
      });
      setConversation(updated);
      setWallpaperUrl(updated.wallpaperCustomUrl || '');
      toast.success('Chat wallpaper updated for both of you.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Wallpaper could not be saved.');
    } finally {
      setWallpaperBusy(false);
    }
  };

  const stopSharing = async (sessionId = ownSession?.id) => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (expiryTimerRef.current !== null) {
      window.clearTimeout(expiryTimerRef.current);
      expiryTimerRef.current = null;
    }
    if (!sessionId) return;
    try {
      await chatService.stopLocation(sessionId);
      setSessions((current) => current.filter((session) => session.id !== sessionId));
      setShareError('');
      toast.info('Location sharing has stopped.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not stop location sharing. Try again.');
    }
  };

  const startSharing = async () => {
    if (shareBusy || ownSession) return;
    setShareBusy(true);
    setShareError('');
    let session;
    try {
      const firstPosition = await getPosition();
      if (!mountedRef.current) return;
      session = await chatService.startLocation(durationMinutes, selectedPin);
      if (!mountedRef.current) {
        await chatService.stopLocation(session.id).catch(() => {});
        return;
      }
      setSessions((current) => [...current.filter((item) => item.userId !== user?.id), session]);
      await chatService.updateLocation(session.id, firstPosition.coords);
      if (!mountedRef.current) {
        await chatService.stopLocation(session.id).catch(() => {});
        return;
      }
      lastLocationSentRef.current = Date.now();
      expiryTimerRef.current = window.setTimeout(() => {
        if (watchIdRef.current !== null && navigator.geolocation) {
          navigator.geolocation.clearWatch(watchIdRef.current);
          watchIdRef.current = null;
        }
        chatService.stopLocation(session.id).catch(() => {});
        setSessions((current) => current.filter((item) => item.id !== session.id));
        setShareError('Your location share timer has ended.');
        expiryTimerRef.current = null;
      }, Math.max(0, new Date(session.expiresAt).getTime() - Date.now()));
      watchIdRef.current = navigator.geolocation.watchPosition(
        (position) => {
          if (Date.now() - lastLocationSentRef.current < 10000) return;
          lastLocationSentRef.current = Date.now();
          chatService.updateLocation(session.id, position.coords)
            .then((updated) => setSessions((current) => current.map((item) => item.id === updated.id ? updated : item)))
            .catch((error) => {
              if (error.response?.status === 403) {
                if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
                watchIdRef.current = null;
                if (expiryTimerRef.current !== null) window.clearTimeout(expiryTimerRef.current);
                expiryTimerRef.current = null;
                chatService.stopLocation(session.id).catch(() => {});
                setSessions((current) => current.filter((item) => item.id !== session.id));
                setShareError('Location sharing consent is off. Live sharing has stopped.');
              } else {
                setShareError('Your location could not be refreshed. Sharing will end when you stop or the timer expires.');
              }
            });
        },
        (error) => {
          if (error.code === 1) {
            setShareError(locationError(error));
            navigator.geolocation.clearWatch(watchIdRef.current);
            watchIdRef.current = null;
            if (expiryTimerRef.current !== null) window.clearTimeout(expiryTimerRef.current);
            expiryTimerRef.current = null;
            chatService.stopLocation(session.id)
              .then(() => setSessions((current) => current.filter((item) => item.id !== session.id)))
              .catch(() => {});
          } else {
            setShareError(locationError(error));
          }
        },
        { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 },
      );
      await refresh();
      toast.success(`Location shared with ${partner?.displayName || 'your partner'} for ${durationMinutes} minutes.`);
    } catch (error) {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      if (expiryTimerRef.current !== null) {
        window.clearTimeout(expiryTimerRef.current);
        expiryTimerRef.current = null;
      }
      if (session) await chatService.stopLocation(session.id).catch(() => {});
      setSessions((current) => current.filter((item) => item.id !== session?.id));
      setShareError(error.response?.data?.message || locationError(error));
    } finally {
      setShareBusy(false);
    }
  };

  const savePin = async (session, emoji) => {
    setPinPickerFor(null);
    try {
      const updated = await chatService.updatePin(session.id, emoji);
      setSessions((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Pin emoji could not be changed.');
    }
  };

  const openMap = (session) => {
    if (session.latitude == null || session.longitude == null) return;
    const url = `https://www.openstreetmap.org/?mlat=${encodeURIComponent(session.latitude)}&mlon=${encodeURIComponent(session.longitude)}#map=16/${encodeURIComponent(session.latitude)}/${encodeURIComponent(session.longitude)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const wallpaperStyle = useMemo(() => getWallpaperStyle(conversation), [conversation]);

  if (!isPaired) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Just the two of you" title="Private chat" description="A quiet place to stay close, one message at a time." />
        <section className="sanctuary-panel p-6 sm:p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-burgundy-subtle text-rose-dusty"><MessageCircle className="h-6 w-6" /></div>
          <h2 className="text-2xl font-semibold text-ivory">Your chat is waiting for your person</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ivory-muted">Chat and location sharing open once both of you have joined the same private space.</p>
          <Link to="/invitations" className="btn-primary mt-5">Invite your partner <ArrowUpRight className="h-4 w-4" /></Link>
        </section>
      </div>
    );
  }

  if (loading) {
    return <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-ivory-muted"><LoaderCircle className="h-4 w-4 animate-spin" />Opening your private chat…</div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={couple?.spaceName || 'Just the two of you'}
        title={`A little note for ${partner?.displayName || 'your person'}`}
        description="Only you and your partner can see this conversation. Messages, location and call signaling refresh privately. Calls need HTTPS outside localhost and your browser's camera or microphone permission."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sage/30 bg-sage-subtle px-3 py-1.5 text-xs text-sage"><ShieldCheck className="h-3.5 w-3.5" />Private to your couple</span>
            <button type="button" className="btn-secondary px-3 py-2 text-xs" disabled={peerCall.busy || Boolean(peerCall.call) || Boolean(peerCall.incomingCall)} onClick={() => peerCall.startCall('AUDIO')}>
              <Phone className="h-3.5 w-3.5" /> Audio call
            </button>
            <button type="button" className="btn-primary px-3 py-2 text-xs" disabled={peerCall.busy || Boolean(peerCall.call) || Boolean(peerCall.incomingCall)} onClick={() => peerCall.startCall('VIDEO')}>
              <Video className="h-3.5 w-3.5" /> Video call
            </button>
          </div>
        }
      />
      {peerCall.callError && !peerCall.call && <p role="alert" className="rounded-md border border-burgundy/50 bg-burgundy-subtle px-3 py-2 text-sm text-rose-dusty">{peerCall.callError}</p>}

      <section className="sanctuary-panel overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2 text-sm font-medium text-ivory"><MessageCircle className="h-4 w-4 text-rose-dusty" /> Your conversation</div>
          <span className="text-[11px] text-ivory-subtle">{lastRefresh ? `Synced ${formatTime(lastRefresh)}` : 'Connecting…'}</span>
        </div>

        <div className="grid gap-0 xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            <div className="flex h-[min(60vh,560px)] min-h-72 flex-col overflow-y-auto p-4 sm:p-6" style={wallpaperStyle}>
              {messages.length === 0 ? (
                <div className="m-auto max-w-xs rounded-xl border border-hairline/70 bg-obsidian/80 p-5 text-center backdrop-blur">
                  <span className="text-2xl">💌</span>
                  <p className="mt-2 text-sm font-medium text-ivory">This is your blank page</p>
                  <p className="mt-1 text-xs text-ivory-muted">Send the first little note to start your conversation.</p>
                </div>
              ) : (
                <div className="mt-auto space-y-3">
                  {messages.map((message) => {
                    const mine = message.senderId === user?.id;
                    return (
                      <div key={message.id} className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}>
                        {!mine && <Avatar name={message.senderName} url={message.senderAvatarUrl} size="xs" />}
                        <article className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 shadow-sm sm:max-w-[75%] ${mine ? 'rounded-br-sm bg-burgundy text-on-accent' : 'rounded-bl-sm border border-hairline bg-surface/95 text-ivory backdrop-blur'}`}>
                          {!mine && <p className="mb-1 text-[11px] font-medium text-rose-dusty">{message.senderName}</p>}
                          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{message.content}</p>
                          <p className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${mine ? 'text-on-accent/70' : 'text-ivory-subtle'}`}>
                            {formatTime(message.createdAt)} {mine && <Check className="h-3 w-3" />}
                          </p>
                        </article>
                        {mine && <Avatar name={user?.displayName} url={user?.avatarUrl} size="xs" />}
                      </div>
                    );
                  })}
                  <div ref={endOfMessagesRef} />
                </div>
              )}
            </div>
            <form onSubmit={sendMessage} className="flex items-end gap-2 border-t border-hairline bg-surface p-3 sm:p-4">
              <label className="sr-only" htmlFor="chat-message">Write a message</label>
              <textarea
                id="chat-message"
                rows={1}
                maxLength={4000}
                value={messageText}
                onChange={(event) => setMessageText(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                placeholder="Write a little something…"
                className="sanctuary-input min-h-11 max-h-32 resize-y"
              />
              <button type="submit" className="btn-primary h-11 shrink-0 px-3.5" disabled={sending || !messageText.trim()} aria-label="Send message">
                {sending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </button>
            </form>
          </div>

          <aside className="space-y-5 border-t border-hairline bg-surface/60 p-4 sm:p-5 xl:border-l xl:border-t-0">
            <section aria-labelledby="chat-profile-photo-title">
              <h2 id="chat-profile-photo-title" className="flex items-center gap-2 text-base font-semibold text-ivory">
                <Avatar name={user?.displayName} url={user?.avatarUrl} size="xs" />
                Your chat photo
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ivory-subtle">Shown beside your messages and across your HideOUT profile.</p>
              <label htmlFor="chat-avatar-upload" className={`btn-secondary mt-3 w-full cursor-pointer text-xs ${avatarBusy ? 'pointer-events-none opacity-50' : ''}`}>
                {avatarBusy ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : null}
                {avatarBusy ? 'Uploading…' : 'Choose a profile photo'}
              </label>
              <input
                id="chat-avatar-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="sr-only"
                disabled={avatarBusy}
                onChange={uploadAvatar}
              />
            </section>

            <section aria-labelledby="wallpaper-title">
              <h2 id="wallpaper-title" className="flex items-center gap-2 text-base font-semibold text-ivory"><Palette className="h-4 w-4 text-rose-dusty" />Our wallpaper</h2>
              <p className="mt-1 text-xs leading-relaxed text-ivory-subtle">Your choice is saved to this conversation for both of you.</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {WALLPAPERS.map((wallpaper) => (
                  <button
                    type="button"
                    key={wallpaper.id}
                    onClick={() => saveWallpaper(wallpaper.id, '')}
                    aria-label={`Use ${wallpaper.name} wallpaper`}
                    aria-pressed={conversation?.wallpaperPreset === wallpaper.id && !conversation?.wallpaperCustomUrl}
                    className={`relative h-14 rounded-md border text-left text-[11px] font-medium text-white shadow-inner transition hover:brightness-110 ${conversation?.wallpaperPreset === wallpaper.id && !conversation?.wallpaperCustomUrl ? 'border-rose-dusty ring-1 ring-rose-dusty' : 'border-hairline'}`}
                    style={{ backgroundImage: wallpaper.style }}
                  >
                    <span className="absolute inset-x-1.5 bottom-1 rounded bg-black/40 px-1.5 py-0.5">{wallpaper.name}</span>
                  </button>
                ))}
              </div>
              <label className="sanctuary-label mt-4" htmlFor="wallpaper-url">Custom image URL (HTTPS)</label>
              <input id="wallpaper-url" type="url" maxLength={2500000} className="sanctuary-input text-xs" placeholder="https://example.com/image.jpg" value={wallpaperUrl} onChange={(event) => setWallpaperUrl(event.target.value)} />
              <button type="button" className="btn-secondary mt-2 w-full text-xs" disabled={wallpaperBusy || !wallpaperUrl.trim()} onClick={() => saveWallpaper(conversation?.wallpaperPreset || 'none')}>
                {wallpaperBusy ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : null} Apply image
              </button>
            </section>

            <section aria-labelledby="location-title" className="border-t border-hairline pt-4">
              <h2 id="location-title" className="flex items-center gap-2 text-base font-semibold text-ivory"><MapPin className="h-4 w-4 text-rose-dusty" />Live location</h2>
              <p className="mt-1 text-xs leading-relaxed text-ivory-subtle">Only shared after someone starts it. Stops when you stop it or the timer runs out.</p>
              {shareError && <p role="alert" className="mt-2 rounded-md border border-burgundy/50 bg-burgundy-subtle p-2 text-xs text-rose-dusty">{shareError}</p>}

              {[
                { session: ownSession, isOwn: true },
                { session: partnerSession, isOwn: false },
              ].map(({ session, isOwn }) => session && (
                <div key={session.id} className="mt-3 rounded-lg border border-hairline bg-obsidian/70 p-3">
                  <div className="flex items-start gap-2.5">
                    <button
                      type="button"
                      onClick={() => isOwn && setPinPickerFor(pinPickerFor === session.id ? null : session.id)}
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-rose-dusty/30 bg-burgundy-subtle text-xl ${isOwn ? 'hover:ring-2 hover:ring-rose-dusty/40' : 'cursor-default'}`}
                      aria-label={isOwn ? `Change your map pin emoji, currently ${session.pinEmoji}` : `${session.displayName}'s map pin`}
                      title={isOwn ? 'Change map pin emoji' : undefined}
                    >{session.pinEmoji}</button>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-ivory">{isOwn ? 'You are sharing' : `${session.displayName} is sharing`}</p>
                      {session.latitude == null ? (
                        <p className="mt-1 text-[11px] text-ivory-subtle">Waiting for the first location fix…</p>
                      ) : (
                        <p className="mt-1 text-[11px] text-ivory-subtle">
                          {session.lastUpdatedAt ? `Updated ${formatTime(session.lastUpdatedAt)}` : 'Location ready'}
                          {session.accuracy != null ? ` · ±${Math.round(session.accuracy)}m` : ''}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {session.latitude != null && <button type="button" onClick={() => openMap(session)} className="inline-flex items-center gap-1 text-xs font-medium text-rose-dusty hover:text-ivory">Open map <ArrowUpRight className="h-3 w-3" /></button>}
                        <span className="inline-flex items-center gap-1 text-[10px] text-ivory-subtle"><Clock3 className="h-3 w-3" />Until {formatTime(session.expiresAt)}</span>
                        {isOwn && <button type="button" onClick={() => stopSharing(session.id)} className="ml-auto inline-flex items-center gap-1 text-xs text-rose-dusty hover:text-ivory"><Square className="h-3 w-3" />Stop</button>}
                      </div>
                    </div>
                  </div>
                  {isOwn && pinPickerFor === session.id && (
                    <div className="mt-3 grid grid-cols-8 gap-1 border-t border-hairline pt-2" role="group" aria-label="Choose a map pin emoji">
                      {PIN_EMOJIS.map((emoji) => <button key={emoji} type="button" onClick={() => savePin(session, emoji)} className="rounded p-1.5 text-lg hover:bg-elevated focus:outline-none focus:ring-1 focus:ring-rose-dusty" aria-label={`Use ${emoji} map pin`}>{emoji}</button>)}
                    </div>
                  )}
                </div>
              ))}

              {!ownSession && (
                <div className="mt-3 space-y-2.5">
                  {!locationOptIn && <p className="rounded-md border border-hairline bg-obsidian/70 p-2.5 text-xs leading-relaxed text-ivory-muted">Location sharing is off in your privacy settings. Turn on consent before you choose to share.</p>}
                  <label htmlFor="share-duration" className="sanctuary-label">Share for</label>
                  <select id="share-duration" value={durationMinutes} onChange={(event) => setDurationMinutes(Number(event.target.value))} className="sanctuary-input">
                    <option value={15}>15 minutes</option><option value={30}>30 minutes</option><option value={60}>1 hour</option><option value={120}>2 hours</option><option value={240}>4 hours</option>
                  </select>
                  <div>
                    <p className="sanctuary-label">Your map pin</p>
                    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Choose your map pin emoji">
                      {PIN_EMOJIS.slice(0, 8).map((emoji) => <button key={emoji} type="button" onClick={() => setSelectedPin(emoji)} aria-label={`Choose ${emoji} pin`} aria-pressed={selectedPin === emoji} className={`rounded-md border px-1.5 py-1 text-lg ${selectedPin === emoji ? 'border-rose-dusty bg-burgundy-subtle' : 'border-hairline hover:bg-elevated'}`}>{emoji}</button>)}
                    </div>
                  </div>
                  <button type="button" onClick={startSharing} disabled={shareBusy || !locationOptIn} className="btn-secondary w-full">
                    {shareBusy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
                    {shareBusy ? 'Requesting location…' : 'Share my live location'}
                  </button>
                  {!locationOptIn && <Link to="/settings/privacy" className="block text-center text-xs font-medium text-rose-dusty hover:text-ivory">Open Privacy settings <ArrowUpRight className="inline h-3 w-3" /></Link>}
                  <p className="text-[10px] leading-relaxed text-ivory-subtle">Your browser will ask for location permission. Your device sends updates only while this page is open; closing it stops live updates. Sharing expires automatically.</p>
                </div>
              )}
            </section>
          </aside>
        </div>
      </section>
      <IncomingCallPanel
        incomingCall={peerCall.incomingCall}
        busy={peerCall.busy}
        error={peerCall.callError}
        onAccept={peerCall.acceptCall}
        onDecline={peerCall.declineCall}
      />
      <ActiveCallPanel
        call={peerCall.call}
        error={peerCall.callError}
        onEnd={peerCall.endCall}
        onToggleMute={peerCall.toggleMute}
        onToggleCamera={peerCall.toggleCamera}
      />
    </div>
  );
}
