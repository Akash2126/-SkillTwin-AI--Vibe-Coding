import axios from 'axios';
import React from 'react';
import toast from 'react-hot-toast';

// Base API instance configured for proxy target
const api = axios.create({
  baseURL: 'http://localhost:8000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to inject JWT token in every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('skilltwin_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor to handle JWT expiration or network errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear credentials and force reload to Auth page if protected
      localStorage.removeItem('skilltwin_token');
      localStorage.removeItem('skilltwin_user');
      localStorage.removeItem('skilltwin_onboarded');
      
      if (window.location.pathname !== '/' && window.location.pathname !== '/auth') {
        toast.error("Session expired. Please log in again.", { id: 'session_expired' });
        setTimeout(() => {
          window.location.href = '/auth';
        }, 1500);
      }
    } else if (!error.response) {
      // Network Error (server offline or connectivity loss)
      const config = error.config;
      toast((t) => 
        React.createElement('div', { className: 'flex items-center justify-between gap-4' },
          React.createElement('span', { className: 'text-xs font-semibold text-white' }, 'Network Error. Check if backend is active.'),
          React.createElement('button', {
            onClick: async () => {
              toast.dismiss(t.id);
              try {
                // Retry the request and resolve
                return await api(config);
              } catch (retryErr) {
                console.error("Retry failed:", retryErr);
              }
            },
            className: 'px-2.5 py-1 rounded bg-[#D85A30] hover:brightness-110 text-[10px] font-bold text-white uppercase transition-all cursor-pointer'
          }, 'Retry')
        ),
        {
          id: 'network_error',
          duration: 8000,
          style: {
            background: 'rgba(216, 90, 48, 0.95)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            color: '#fff',
            borderRadius: '12px'
          }
        }
      );
    }
    return Promise.reject(error);
  }
);

export default api;
