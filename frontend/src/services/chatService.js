import api from './api.js';

export const chatService = {
  getConversation: () => api.get('/chat/conversation').then((r) => r.data),
  updateWallpaper: (wallpaper) => api.patch('/chat/conversation/wallpaper', wallpaper).then((r) => r.data),
  getMessages: (page = 0, size = 50) =>
    api.get('/chat/messages', { params: { page, size } }).then((r) => r.data),
  sendMessage: (content) => api.post('/chat/messages', { content }).then((r) => r.data),
  getLocationSessions: () => api.get('/location-sessions').then((r) => r.data),
  startLocation: (durationMinutes, pinEmoji) =>
    api.post('/location-sessions', { durationMinutes, pinEmoji }).then((r) => r.data),
  updateLocation: (sessionId, coords) =>
    api.put(`/location-sessions/${sessionId}/location`, {
      latitude: coords.latitude,
      longitude: coords.longitude,
      accuracy: coords.accuracy,
    }).then((r) => r.data),
  updatePin: (sessionId, pinEmoji) =>
    api.patch(`/location-sessions/${sessionId}/pin`, { pinEmoji }).then((r) => r.data),
  stopLocation: (sessionId) => api.delete(`/location-sessions/${sessionId}`),
};
