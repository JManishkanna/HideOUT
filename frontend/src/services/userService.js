import api from './api.js';

export const userService = {
  getMe: () => api.get('/users/me').then((r) => r.data),
  updateMe: (payload) => api.patch('/users/me', payload).then((r) => r.data),
  uploadAvatar: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/users/me/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data);
  },
  getPrivacy: () => api.get('/users/me/privacy').then((r) => r.data),
  updatePrivacy: (payload) => api.patch('/users/me/privacy', payload).then((r) => r.data),
  exportData: () => api.get('/users/me/export').then((r) => r.data),
  deleteAccount: (currentPassword) => api.delete('/users/me', { data: { currentPassword } }).then((r) => r.data),
};
