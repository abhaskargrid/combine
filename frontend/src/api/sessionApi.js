import { request } from './client';

export const sessionApi = {
  // user_id is now derived from the JWT on the backend
  createSession: async () =>
    request('/sessions', { method: 'POST' }),

  getSession: async (sessionId) => request(`/sessions/${sessionId}`),

  getUserSessions: async () => request('/sessions'),

  deleteSession: async (sessionId) =>
    request(`/sessions/${sessionId}`, { method: 'DELETE' }),

  updateSession: async (sessionId, projectName) =>
    request(`/sessions/${sessionId}`, {
      method: 'PATCH',
      body: JSON.stringify({ project_name: projectName }),
    }),

  // user_id is now derived from the JWT on the backend
  sendMessage: async (sessionId, text, agent) =>
    request(`/sessions/${sessionId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ text, agent }),
    }),
};
