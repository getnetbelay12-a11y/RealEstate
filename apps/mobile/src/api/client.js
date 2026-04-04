import axios from 'axios';

const BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  process.env.EXPO_PUBLIC_API_BASE ||
  'http://10.0.2.2:6001';

let accessToken = null;

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data || error.message;
    console.error('API Error:', message);
    return Promise.reject(error);
  }
);

export function setAccessToken(token) {
  accessToken = token || null;
}

export const authApi = {
  requestOtp: (data) => api.post('/api/auth/request-otp', data),
  verifyOtp: (data) => api.post('/api/auth/verify-otp', data),
  me: () => api.get('/api/auth/me'),
};

export const propertyApi = {
  getAll: (params) => api.get('/api/properties', { params }),
  getById: (id) => api.get(`/api/properties/${id}`),
  create: (data) => api.post('/api/properties', data),
  update: (id, data) => api.put(`/api/properties/${id}`, data),
  delete: (id) => api.delete(`/api/properties/${id}`),
  search: (params) => api.get('/api/properties/search', { params })
};

export const leadApi = {
  getAll: (params) => api.get('/api/leads', { params }),
  getById: (id) => api.get(`/api/leads/${id}`),
  create: (data) => api.post('/api/leads', data),
  update: (id, data) => api.put(`/api/leads/${id}`, data),
  assign: (id, agentId) => api.post(`/api/leads/${id}/assign`, { agentId }),
  convert: (id) => api.post(`/api/leads/${id}/convert`)
};

export const inquiryApi = {
  getAll: (params) => api.get('/api/inquiries', { params }),
  create: (data) => api.post('/api/inquiries', data),
  update: (id, data) => api.put(`/api/inquiries/${id}`, data),
  assign: (id, agentId) => api.post(`/api/inquiries/${id}/assign`, { agentId })
};

export const transactionApi = {
  getAll: (params) => api.get('/api/transactions', { params }),
  getById: (id) => api.get(`/api/transactions/${id}`),
  create: (data) => api.post('/api/transactions', data),
  updateStatus: (id, status, notes) => api.patch(`/api/transactions/${id}/status`, { status, notes }),
  recordPayment: (id, data) => api.post(`/api/transactions/${id}/payment`, data),
  getCommissions: (params) => api.get('/api/transactions/commissions', { params })
};

export const dashboardApi = {
  getStats: () => api.get('/api/dashboard/stats'),
  getRecentActivity: () => api.get('/api/dashboard/activity'),
  getPerformance: (params) => api.get('/api/dashboard/performance', { params })
};

export { BASE_URL };
export default api;
