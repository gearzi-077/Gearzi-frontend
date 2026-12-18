import { useState, useEffect, useCallback } from 'react';
import { AuthContext } from './AuthContext';
import { API_BASE } from '../api/client';

// FastAPI validation errors arrive as an array of { msg } objects
const formatDetail = (detail) =>
  Array.isArray(detail) ? detail.map((d) => d.msg.replace(/^Value error, /, '')).join(', ') : detail;

// ─────────────────────────────────────────
// Format phone number to international format
// Defaults to +91 (India) if no country code is given
// ─────────────────────────────────────────
const formatPhone = (raw) => {
  const cleaned = raw.replace(/[\s()-]/g, '');
  if (cleaned.startsWith('+')) return cleaned;
  return `+91${cleaned}`;
};

// Read the saved session synchronously so the first render already knows who is
// logged in — otherwise a refresh on /admin redirects home before the effect runs.
const readStoredSession = () => {
  try {
    const token = localStorage.getItem('gearzi_token');
    const user = JSON.parse(localStorage.getItem('gearzi_user') || 'null');
    return token && user ? { token, user } : { token: null, user: null };
  } catch {
    return { token: null, user: null };
  }
};

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => readStoredSession().user);
  const [token, setToken] = useState(() => readStoredSession().token);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const clearSession = useCallback(() => {
    localStorage.removeItem('gearzi_token');
    localStorage.removeItem('gearzi_user');
    setToken(null);
    setUser(null);
    setError(null);
  }, []);

  // Re-validate the saved session with the server (role / deactivation may have changed)
  useEffect(() => {
    const { token: storedToken } = readStoredSession();
    if (!storedToken) return;

    const validate = async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/me`, {
          headers: { 'Authorization': `Bearer ${storedToken}` }
        });
        if (res.ok) {
          const userData = await res.json();
          setUser(userData);
          localStorage.setItem('gearzi_user', JSON.stringify(userData));
        } else if (res.status === 401 || res.status === 403) {
          clearSession();
        }
      } catch (err) {
        // Network error (offline, server waking up) — keep the session, don't log out
        console.error('Session validation failed:', err);
      }
    };
    validate();
  }, [clearSession]);

  const login = useCallback(async (identifier, password) => {
    if (!identifier || !password) throw new Error('Identifier and password are required');
    setIsLoading(true);
    setError(null);
    try {
      const payload = { password };
      if (identifier.includes('@')) {
        payload.email = identifier.trim();
      } else {
        payload.phone = formatPhone(identifier);
      }
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(formatDetail(data.detail) || 'Login failed');

      const userRes = await fetch(`${API_BASE}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${data.access_token}`,
          'Accept': 'application/json',
        }
      });
      if (!userRes.ok) throw new Error('Failed to fetch user profile');
      const userData = await userRes.json();

      localStorage.setItem('gearzi_token', data.access_token);
      localStorage.setItem('gearzi_user', JSON.stringify(userData));
      setToken(data.access_token);
      setUser(userData);

      return { ...data, user: userData };
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // contact: { email?, phone? } — at least one is required; both are saved when given
  const signup = useCallback(async (name, contact, password) => {
    const email = contact.email?.trim() || null;
    const phone = contact.phone?.trim() ? formatPhone(contact.phone) : null;
    if (!name || (!email && !phone) || !password) {
      throw new Error('Name, phone or email, and password are required');
    }
    setIsLoading(true);
    setError(null);
    try {
      const payload = { name: name.trim(), password };
      if (email) payload.email = email;
      if (phone) payload.phone = phone;
      const res = await fetch(`${API_BASE}/auth/signup`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(formatDetail(data.detail) || 'Signup failed');
      return await login(phone || email, password);
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [login]);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const clearError = useCallback(() => setError(null), []);

  const fetchWithAuth = useCallback(async (url, options = {}) => {
    const currentToken = localStorage.getItem('gearzi_token');
    const headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...options.headers,
      ...(currentToken && { 'Authorization': `Bearer ${currentToken}` })
    };
    return fetch(url, { ...options, headers });
  }, []);

  return (
    <AuthContext.Provider value={{
      user,
      token,
      error,
      isLoading,
      login,
      signup,
      logout,
      clearError,
      fetchWithAuth,
      isAuthenticated: !!user,
      isAdmin: user?.role === 'admin',
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
