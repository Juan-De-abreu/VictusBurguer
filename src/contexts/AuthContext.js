import React, { createContext, useContext, useState } from 'react';
import { API_BASE_URL } from '../config/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return context;
};

const readStoredSession = () => {
  const savedToken = localStorage.getItem('token');
  const savedUser = localStorage.getItem('user');

  if (!savedToken || !savedUser) {
    return { token: null, user: null };
  }

  try {
    return { token: savedToken, user: JSON.parse(savedUser) };
  } catch (e) {
    console.error('Error parsing user:', e);
    localStorage.clear();
    return { token: null, user: null };
  }
};

export const AuthProvider = ({ children }) => {
  const [{ token, user }, setSession] = useState(readStoredSession);
  const [loading] = useState(false);

  const login = (token, userData) => {
    const userFinal = {
      ...userData,
      role: Number(userData.rol ?? 0),
    };

    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userFinal));
    setSession({ token, user: userFinal });
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setSession({ token: null, user: null });

    // Destruye también la sesión del servidor; si falla, el estado local ya quedó limpio.
    fetch(`${API_BASE_URL}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    }).catch(() => {});
  };

  const value = {
    user,
    token,
    login,
    logout,
    loading,
    isAuthenticated: !!user && !!token,
  };

  return React.createElement(AuthContext.Provider, {
    value,
  }, children);
};

export default AuthProvider;
