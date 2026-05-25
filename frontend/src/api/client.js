const BASE_URL = 'http://localhost:8000/api';

export const api = {
  createSession: async (userId = "demo_user") => {
    const res = await fetch(`${BASE_URL}/sessions?user_id=${userId}`, { method: 'POST' });
    if (!res.ok) throw new Error("Failed to create session");
    return res.json();
  },
  
  getSession: async (sessionId) => {
    const res = await fetch(`${BASE_URL}/sessions/${sessionId}`);
    if (!res.ok) throw new Error("Session not found");
    return res.json();
  },

  deleteSession: async (sessionId) => {
    const res = await fetch(`${BASE_URL}/sessions/${sessionId}`, { method: 'DELETE' });
    if (!res.ok) throw new Error("Failed to delete session");
    return res.json();
  },

  sendMessage: async (sessionId, text) => {
    const res = await fetch(`${BASE_URL}/chat/${sessionId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    if (!res.ok) throw new Error("Failed to send message");
    return res.json();
  }
};