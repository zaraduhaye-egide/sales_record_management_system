import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config.url.includes('/auth/login')) {
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  changePassword: (data) => api.put('/auth/change-password', data),
  updateProfile: (data) => api.put('/auth/profile', data),
};

export const usersAPI = {
  getAll: (params) => api.get('/users', { params }),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
};

export const itemsAPI = {
  getAll: (params) => api.get('/items', { params }),
  getAllItems: () => api.get('/items/all'),
  create: (data) => api.post('/items', data),
  update: (id, data) => api.put(`/items/${id}`, data),
  delete: (id) => api.delete(`/items/${id}`),
};

export const salesAPI = {
  getAll: (params) => api.get('/sales', { params }),
  getById: (id) => api.get(`/sales/${id}`),
  create: (data) => api.post('/sales', data),
  update: (id, data) => api.put(`/sales/${id}`, data),
  delete: (id) => api.delete(`/sales/${id}`),
};

export const salesDetailsAPI = {
  getAll: (params) => api.get('/sales-details', { params }),
  getById: (id) => api.get(`/sales-details/${id}`),
};

export const reportsAPI = {
  daily: (params) => api.get('/reports/daily', { params }),
  weekly: () => api.get('/reports/weekly'),
  monthly: () => api.get('/reports/monthly'),
  yearly: () => api.get('/reports/yearly'),
  custom: (params) => api.get('/reports/custom', { params }),
};

export const dashboardAPI = {
  getStats: () => api.get('/dashboard'),
};

export const searchAPI = {
  global: (q) => api.get('/search', { params: { q } }),
};

export default api;
