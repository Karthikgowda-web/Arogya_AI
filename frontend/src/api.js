import axios from 'axios';
import { API_BASE_URL } from './config';

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use(
  (config) => {
    // Check both standard keys and the app's specific 'aarogya_token' key
    const token = localStorage.getItem('aarogya_token') || localStorage.getItem('token') || localStorage.getItem('userToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Global response interceptor to handle expired sessions
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      console.warn("Session expired or token missing. Clearing storage.");
      localStorage.removeItem('aarogya_token');
      localStorage.removeItem('aarogya_user');
      localStorage.removeItem('token');
      localStorage.removeItem('userToken');
    }
    return Promise.reject(error);
  }
);

export default api;
