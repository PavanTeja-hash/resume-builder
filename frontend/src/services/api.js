import axios from 'axios';

// Dev: Vite proxies /api to localhost:5000. Production: VITE_API_URL points at the
// backend, e.g. https://resume-api.onrender.com (with or without the trailing /api).
const apiBase = () => {
  const raw = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (!raw) return '/api';
  return /\/api$/.test(raw) ? raw : `${raw}/api`;
};
export const API_BASE = apiBase();

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// Attach token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 — auto logout
api.interceptors.response.use(
  (res) => {
    // Log which AI provider answered (groq / gemini / fallback) in the browser console
    const provider = res.data?.provider || res.data?.generated?.provider;
    if (provider && /^\/(ai\/|resumes\/[^/]+\/tailor)/.test(res.config?.url || '')) console.info(`[AI] ${res.config.url} → ${provider}`);
    return res;
  },
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem('token')) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (!['/login', '/signup'].includes(window.location.pathname)) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

// Error message from an axios error, including JSON errors inside blob responses
export async function errorMessage(err, fallback = 'Something went wrong. Please try again.') {
  const data = err?.response?.data;
  if (data instanceof Blob) {
    try { return JSON.parse(await data.text()).error || fallback; } catch { return fallback; }
  }
  if (!err?.response) return 'Could not reach the server. Check your connection and try again.';
  return data?.error || fallback;
}

// Save a Blob as a file
export function saveBlob(blob, fileName) {
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 10000);
}

// Auth
export const authAPI = {
  signup: (data) => api.post('/auth/signup', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  updateMe: (data) => api.put('/auth/me', data),
  colleges: () => api.get('/auth/colleges'),
};

// Resumes
export const resumeAPI = {
  list: () => api.get('/resumes'),
  get: (id) => api.get(`/resumes/${id}`),
  create: (data) => api.post('/resumes', data),
  update: (id, data) => api.put(`/resumes/${id}`, data),
  delete: (id) => api.delete(`/resumes/${id}`),
  duplicate: (id) => api.post(`/resumes/${id}/duplicate`),
  share: (id, isPublic) => api.put(`/resumes/${id}/share`, { isPublic }),
  tailor: (id, data) => api.post(`/resumes/${id}/tailor`, data, { timeout: 90000 }),
};

// AI
export const aiAPI = {
  getJobRoles: () => api.get('/ai/job-roles'),
  getSkills: (role) => api.get(`/ai/skills/${encodeURIComponent(role)}`),
  getSkillsForRole: (role) => api.get(`/ai/skills/${encodeURIComponent(role)}`),
  generate: (data) => api.post('/ai/generate', data),
  enhance: (text, kind = 'bullets') => api.post('/ai/enhance', { text, kind }),
  projectDescription: (data) => api.post('/ai/project-description', data),
  suggestSkills: (data) => api.post('/ai/suggest-skills', data),
  coverLetter: (data) => api.post('/ai/cover-letter', data, { timeout: 90000 }),
  interviewPrep: (resumeId) => api.post('/ai/interview-prep', { resumeId }, { timeout: 90000 }),
  importPdf: (file) => api.post('/ai/import', file, { headers: { 'Content-Type': 'application/pdf' }, timeout: 90000 }),
};

// Templates
export const templateAPI = {
  list: () => api.get('/templates'),
  getTemplates: () => api.get('/templates'),
  sample: (id) => api.get(`/templates/${id}/sample`),
};

// PDF
export const pdfAPI = {
  // Returns a PDF blob
  generate: (resumeData) => api.post('/pdf/generate', { resumeData }, { responseType: 'blob', timeout: 60000 }),
  preview: (resumeData) => api.post('/pdf/preview', { resumeData }),
  coverLetter: (data) => api.post('/pdf/cover-letter', data, { responseType: 'blob', timeout: 60000 }),
};

// Public share links (no login)
export const publicAPI = {
  resume: (slug) => api.get(`/public/resumes/${encodeURIComponent(slug)}`),
  pdfUrl: (slug) => `${API_BASE}/public/resumes/${encodeURIComponent(slug)}/pdf`,
};

// Placement cell + drives
export const placementAPI = {
  students: () => api.get('/placement/students'),
  branding: (data) => api.put('/placement/branding', data),
  drives: () => api.get('/placement/drives'),
  createDrive: (data) => api.post('/placement/drives', data),
  deleteDrive: (id) => api.delete(`/placement/drives/${id}`),
  apply: (id, resumeId) => api.post(`/placement/drives/${id}/apply`, { resumeId }),
  applicants: (id) => api.get(`/placement/drives/${id}/applicants`),
  zip: (id) => api.get(`/placement/drives/${id}/zip`, { responseType: 'blob', timeout: 300000 }),
};

export default api;
