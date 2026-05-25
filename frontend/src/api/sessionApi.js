const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.detail || 'Request failed');
  }

  return data;
}

export const sessionApi = {
  createSession: async (userId) =>
    request('/sessions', {
      method: 'POST',
      body: JSON.stringify({ user_id: userId }),
    }),

  getSession: async (sessionId) => request(`/sessions/${sessionId}`),

  getUserSessions: async (userId) =>
    request(`/sessions?user_id=${encodeURIComponent(userId)}`),

  deleteSession: async (sessionId) =>
    request(`/sessions/${sessionId}`, {
      method: 'DELETE',
    }),

  sendMessage: async (sessionId, userId, text) =>
    request(`/sessions/${sessionId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ user_id: userId, text }),
    }),
};
