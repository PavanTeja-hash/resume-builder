import { create } from 'zustand';
import { authAPI } from '../services/api';

const useAuthStore = create((set) => ({
  user: JSON.parse(localStorage.getItem('user') || 'null'),
  token: localStorage.getItem('token') || null,
  loading: false,
  error: null,

  signup: async (data) => {
    set({ loading: true, error: null });
    try {
      const res = await authAPI.signup(data);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      set({ user: res.data.user, token: res.data.token, loading: false });
      return res.data;
    } catch (err) {
      const msg = err.response?.data?.error || 'Signup failed';
      set({ error: msg, loading: false });
      throw new Error(msg);
    }
  },

  login: async (data) => {
    set({ loading: true, error: null });
    try {
      const res = await authAPI.login(data);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      set({ user: res.data.user, token: res.data.token, loading: false });
      return res.data;
    } catch (err) {
      const msg = err.response?.data?.error || 'Login failed';
      set({ error: msg, loading: false });
      throw new Error(msg);
    }
  },

  // Refresh role / college / branding from the server (e.g. after the TPO changes branding)
  refreshMe: async () => {
    try {
      const res = await authAPI.me();
      localStorage.setItem('user', JSON.stringify(res.data.user));
      set({ user: res.data.user });
      return res.data.user;
    } catch {
      return null;
    }
  },

  setUser: (user) => {
    localStorage.setItem('user', JSON.stringify(user));
    set({ user });
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    set({ user: null, token: null });
  },

  clearError: () => set({ error: null }),
}));

export default useAuthStore;
