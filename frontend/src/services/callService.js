import api from './api.js';

export const callService = {
  getIceServers: () => api.get('/calls/ice-servers').then((r) => r.data),
  getIncoming: () => api.get('/calls/incoming').then((r) => r.data),
  start: (callType) => api.post('/calls', { callType }).then((r) => r.data),
  getCall: (callId) => api.get(`/calls/${callId}`).then((r) => r.data),
  accept: (callId) => api.post(`/calls/${callId}/accept`).then((r) => r.data),
  decline: (callId) => api.post(`/calls/${callId}/decline`).then((r) => r.data),
  end: (callId) => api.post(`/calls/${callId}/end`).then((r) => r.data),
  heartbeat: (callId) => api.post(`/calls/${callId}/heartbeat`),
  sendSignal: (callId, kind, payload) =>
    api.post(`/calls/${callId}/signals`, { kind, payload }),
  getSignals: (callId, after) =>
    api.get(`/calls/${callId}/signals`, { params: { after } }).then((r) => r.data),
};
