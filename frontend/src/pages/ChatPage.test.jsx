import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ChatPage from './ChatPage.jsx';
import { useAuthStore } from '../store/useAuthStore.js';
import { chatService } from '../services/chatService.js';
import { userService } from '../services/userService.js';
import { callService } from '../services/callService.js';

vi.mock('../services/chatService.js', () => ({
  chatService: {
    getConversation: vi.fn(),
    updateWallpaper: vi.fn(),
    getMessages: vi.fn(),
    sendMessage: vi.fn(),
    getLocationSessions: vi.fn(),
    startLocation: vi.fn(),
    updateLocation: vi.fn(),
    updatePin: vi.fn(),
    stopLocation: vi.fn(),
  },
}));
vi.mock('../services/userService.js', () => ({
  userService: { getPrivacy: vi.fn() },
}));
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

const me = { id: 'me', displayName: 'Alex' };
const partner = { id: 'partner', displayName: 'Sam', isSelf: false };

function renderChat() {
  return render(<MemoryRouter><ChatPage /></MemoryRouter>);
}

describe('ChatPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      user: me,
      couple: { spaceName: 'Our space', memberCount: 2, members: [{ ...me, isSelf: true }, partner] },
    });
    chatService.getConversation.mockResolvedValue({
      wallpaperPreset: 'none',
      wallpaperCustomUrl: null,
      wallpaperDim: 35,
    });
    chatService.getMessages.mockResolvedValue({ items: [] });
    chatService.getLocationSessions.mockResolvedValue([]);
    chatService.stopLocation.mockResolvedValue({});
    userService.getPrivacy.mockResolvedValue({ locationSharingOptIn: true });
    callService.getIncoming.mockResolvedValue([]);
    callService.getIceServers.mockResolvedValue([{ urls: ['stun:stun.example.test:3478'] }]);
    callService.heartbeat.mockResolvedValue({});
    callService.getSignals.mockResolvedValue([]);
    callService.getCall.mockResolvedValue({ status: 'RINGING' });
  });

  it('does not request device location until the user explicitly starts sharing', async () => {
    const getCurrentPosition = vi.fn();
    const watchPosition = vi.fn();
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition, watchPosition, clearWatch: vi.fn() },
    });

    renderChat();

    expect(await screen.findByRole('button', { name: /share my live location/i })).toBeInTheDocument();
    expect(getCurrentPosition).not.toHaveBeenCalled();
    expect(watchPosition).not.toHaveBeenCalled();
  });

  it('lets the sharer choose and persist a custom location pin emoji', async () => {
    chatService.getLocationSessions.mockResolvedValue([{
      id: 'share-1',
      userId: me.id,
      displayName: me.displayName,
      pinEmoji: '❤️',
      expiresAt: new Date(Date.now() + 60000).toISOString(),
    }]);
    chatService.updatePin.mockResolvedValue({
      id: 'share-1',
      userId: me.id,
      displayName: me.displayName,
      pinEmoji: '🐱',
      expiresAt: new Date(Date.now() + 60000).toISOString(),
    });

    renderChat();

    fireEvent.click(await screen.findByRole('button', { name: /change your map pin emoji/i }));
    fireEvent.click(screen.getByRole('button', { name: /use 🐱 map pin/i }));

    await waitFor(() => expect(chatService.updatePin).toHaveBeenCalledWith('share-1', '🐱'));
  });
});
