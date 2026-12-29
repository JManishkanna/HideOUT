import api from './api.js';

export const authService = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  logout: () => api.post('/auth/logout', {}).then((r) => r.data),
  logoutAll: () => api.post('/auth/logout-all', {}).then((r) => r.data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }).then((r) => r.data),
  resetPassword: (token, newPassword) => api.post('/auth/reset-password', { token, newPassword }).then((r) => r.data),
  changePassword: (currentPassword, newPassword) =>
    api.post('/auth/change-password', { currentPassword, newPassword }).then((r) => r.data),
  listSessions: () => api.get('/auth/sessions').then((r) => r.data),
  revokeSession: (sessionId) => api.delete(`/auth/sessions/${sessionId}`).then((r) => r.data),
};
