import api from './api.js';

export const invitationService = {
  create: (payload = {}) => api.post('/invitations', payload).then((r) => r.data),
  list: () => api.get('/invitations').then((r) => r.data),
  revoke: (id) => api.delete(`/invitations/${id}`).then((r) => r.data),
  validate: (token) => api.get(`/invitations/validate/${encodeURIComponent(token)}`).then((r) => r.data),
  accept: (token) => api.post('/invitations/accept', { token }).then((r) => r.data),
};
