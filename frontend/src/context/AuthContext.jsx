import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem('infrawatch_token');
    const savedUser = localStorage.getItem('infrawatch_user');

    if (savedToken && savedUser) {
      try {
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
      } catch (err) {
        localStorage.removeItem('infrawatch_token');
        localStorage.removeItem('infrawatch_user');
      }
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    const { token: receivedToken, user: receivedUser } = response.data;

    setToken(receivedToken);
    setUser(receivedUser);

    localStorage.setItem('infrawatch_token', receivedToken);
    localStorage.setItem('infrawatch_user', JSON.stringify(receivedUser));

    return receivedUser;
  };

  const register = async (formData) => {
    const response = await api.post('/auth/register', formData);
    const { token: receivedToken, user: receivedUser } = response.data;

    setToken(receivedToken);
    setUser(receivedUser);

    localStorage.setItem('infrawatch_token', receivedToken);
    localStorage.setItem('infrawatch_user', JSON.stringify(receivedUser));

    return receivedUser;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('infrawatch_token');
    localStorage.removeItem('infrawatch_user');
    window.location.href = '/login';
  };

  const updateProfile = async (profileData) => {
    const response = await api.put('/auth/profile', profileData);
    const updatedUser = response.data.user;
    setUser(updatedUser);
    localStorage.setItem('infrawatch_user', JSON.stringify(updatedUser));
    return updatedUser;
  };

  const isAdmin = user?.role === 'admin';
  const isDevOps = user?.role === 'devops' || user?.role === 'admin';
  const isViewer = user?.role === 'viewer';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        updateProfile,
        isAdmin,
        isDevOps,
        isViewer,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
