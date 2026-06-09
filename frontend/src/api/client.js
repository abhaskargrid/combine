/**
 * Shared HTTP client for all API modules.
 *
 * Automatically attaches the Supabase access token (stored in localStorage
 * after login) as a Bearer token on every request.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

function getAuthHeaders() {
  const token = localStorage.getItem('access_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
    ...options,
  });

  // Token is missing or expired — clear auth state and send user to login.
  if (response.status === 401) {
    localStorage.removeItem('user');
    localStorage.removeItem('access_token');
    window.location.href = '/';
    return;
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.detail || 'Request failed');
  }

  return data;
}
