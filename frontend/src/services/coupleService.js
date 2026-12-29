import api from './api.js';

export const coupleService = {
  getMyCouple: async () => {
    const data = await api.get('/couples/me').then((r) => r.data);
    return data?.hasCouple === false ? null : data;
  },
  createCouple: (payload) => api.post('/couples', payload).then((r) => r.data),
  updateCouple: (payload) => api.patch('/couples/me', payload).then((r) => r.data),
};
