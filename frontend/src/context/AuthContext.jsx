import React, { createContext, useContext, useEffect, useState } from 'react';
import jwtDecode from 'jwt-decode';
import { login as loginApi } from '../api/api.js';

const AuthContext = createContext(null);

function decodeToken(token) {
  if (!token) return null;
  try {
    return jwtDecode(token);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('gms_token'));
  const [role, setRole] = useState(() => {
    const stored = localStorage.getItem('gms_token');
    const decoded = decodeToken(stored);
    return decoded?.role || null;
  });
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('gms_token');
    return decodeToken(stored);
  });

  useEffect(() => {
    if (token) {
      localStorage.setItem('gms_token', token);
      const decoded = decodeToken(token);
      setUser(decoded);
      setRole(decoded?.role || null);
    } else {
      localStorage.removeItem('gms_token');
      setUser(null);
      setRole(null);
    }
  }, [token]);

  // Real-time synchronization
  useEffect(() => {
    const eventSource = new EventSource('/api/events');

    eventSource.addEventListener('profile_updated', (e) => {
      try {
        const { userId: updatedId, user: updatedUser } = JSON.parse(e.data);
        const currentUserId = user?.userId;

        if (updatedId === currentUserId) {
          console.log("Real-time profile sync triggered");
          updateUser({
            name: updatedUser.name,
            image: updatedUser.image || updatedUser.imageUrl
          });
        }
      } catch (err) {
        console.error("SSE parse error", err);
      }
    });

    return () => eventSource.close();
  }, [user?.userId]);

  const login = async ({ email, password }) => {
    setLoading(true);
    try {
      const result = await loginApi({ email, password });
      const apiToken = result?.token;
      if (!apiToken) {
        return { success: false, error: 'No token returned from server' };
      }

      setToken(apiToken);
      // user/role updates handled by useEffect
      const decoded = decodeToken(apiToken);
      const resolvedRole = result.role || decoded?.role || null;

      return { success: true, role: resolvedRole };
    } catch (error) {
      console.error('Login failed', error);
      const message = error?.message || 'Login failed';
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setRole(null);
  };

  const updateUser = (newData) => {
    setUser(prev => {
      const merged = { ...prev, ...newData };
      // If we got a full user object from server, ensure we don't lose userId which is in JWT
      if (newData.userId) merged.userId = newData.userId;
      return merged;
    });
  };

  const value = {
    token,
    role,
    user,
    loading,
    login,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
