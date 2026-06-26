import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [twin, setTwin] = useState(null);
  const [loading, setLoading] = useState(true);

  // Initialize and check for existing session, validating the token with /me endpoint
  useEffect(() => {
    const initializeAuth = async () => {
      const storedToken = localStorage.getItem('skilltwin_token');
      const storedUser = localStorage.getItem('skilltwin_user');

      if (storedToken && storedUser) {
        try {
          // Validate token by fetching current user profile
          const userRes = await api.get('/auth/me', {
            headers: {
              Authorization: `Bearer ${storedToken}`
            }
          });
          
          setToken(storedToken);
          setUser(userRes.data);
          
          // Load career twin info
          const twinRes = await api.get('/twin/', {
            headers: {
              Authorization: `Bearer ${storedToken}`
            }
          });
          setTwin(twinRes.data);
        } catch (err) {
          console.error("Token validation failed on startup, logging out:", err);
          localStorage.removeItem('skilltwin_token');
          localStorage.removeItem('skilltwin_user');
        }
      }
      setLoading(false);
    };

    initializeAuth();
  }, []);

  // Sets session credentials in localStorage and active context state
  const login = async (newToken, loggedUser) => {
    localStorage.setItem('skilltwin_token', newToken);
    localStorage.setItem('skilltwin_user', JSON.stringify(loggedUser));
    
    setToken(newToken);
    setUser(loggedUser);
    
    // Fetch twin data immediately
    try {
      const twinRes = await api.get('/twin/', {
        headers: {
          Authorization: `Bearer ${newToken}`
        }
      });
      setTwin(twinRes.data);
    } catch (err) {
      console.error("Failed to load twin during login:", err);
    }
  };

  const logout = () => {
    localStorage.removeItem('skilltwin_token');
    localStorage.removeItem('skilltwin_user');
    setToken(null);
    setUser(null);
    setTwin(null);
    toast.success("Logged out successfully.");
  };

  const fetchTwin = async () => {
    try {
      const res = await api.get('/twin/');
      setTwin(res.data);
      return res.data;
    } catch (err) {
      console.error("Failed to fetch Career Twin profile:", err);
      throw err;
    }
  };

  const updateTwinState = (newTwinData) => {
    setTwin(newTwinData);
  };

  const value = {
    user,
    token,
    twin,
    loading,
    login,
    logout,
    fetchTwin,
    updateTwinState,
    isAuthenticated: !!token
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
