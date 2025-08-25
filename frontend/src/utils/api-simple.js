import axios from 'axios';

// Create axios instance
const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 300000, // 5 minutes for match generation
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
axiosInstance.interceptors.request.use(
  (config) => {
    console.log('🌐 [AXIOS] Request interceptor called');
    console.log('🌐 [AXIOS] Request URL:', config.url);
    console.log('🌐 [AXIOS] Request method:', config.method);
    console.log('🌐 [AXIOS] Request headers:', config.headers);
    
    const authStorage = JSON.parse(localStorage.getItem('auth-storage') || '{}');
    console.log('🔑 [AXIOS] Auth storage:', authStorage);
    console.log('🔑 [AXIOS] Token exists:', !!authStorage.state?.token);
    
    if (authStorage.state?.token) {
      config.headers.Authorization = `Bearer ${authStorage.state.token}`;
      console.log('🔑 [AXIOS] Authorization header set');
    } else {
      console.log('❌ [AXIOS] No token found in auth storage');
    }
    
    console.log('🌐 [AXIOS] Final request config:', {
      url: config.url,
      method: config.method,
      headers: config.headers,
      data: config.data instanceof FormData ? 'FormData' : config.data
    });
    
    return config;
  },
  (error) => {
    console.error('❌ [AXIOS] Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
axiosInstance.interceptors.response.use(
  (response) => {
    console.log('✅ [AXIOS] Response received:', {
      status: response.status,
      url: response.config.url,
      method: response.config.method
    });
    return response;
  },
  (error) => {
    console.error('❌ [AXIOS] Response error:', {
      status: error.response?.status,
      url: error.config?.url,
      method: error.config?.method,
      message: error.message,
      data: error.response?.data
    });
    
    if (error.response?.status === 401) {
      console.log('🔐 [AXIOS] Unauthorized, clearing auth and redirecting');
      // Clear auth state and redirect to login
      localStorage.removeItem('auth-storage');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Unified API object
export const api = {
  // Auth
  auth: {
    login: (credentials) => axiosInstance.post('/auth/login', credentials),
    register: (userData) => axiosInstance.post('/auth/register', userData),
    logout: () => axiosInstance.post('/auth/logout'),
    getMe: () => axiosInstance.get('/auth/me'),
  },

  // Resumes
  resumes: {
    getAll: () => axiosInstance.get('/resumes'),
    getById: (id) => axiosInstance.get(`/resumes/${id}`),
    upload: (formData) => axiosInstance.post('/resumes/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
    delete: (id) => axiosInstance.delete(`/resumes/${id}`),
    analyze: (id) => axiosInstance.post(`/resumes/${id}/analyze`),
    reanalyze: (id) => axiosInstance.post(`/resumes/${id}/reanalyze`),
    download: (id) => axiosInstance.get(`/resumes/${id}/download`, {
      responseType: 'blob'
    }),
    optimize: (id, data) => axiosInstance.post(`/resumes/${id}/auto-optimize`, data),
  },

  // Jobs
  jobs: {
    search: (params) => axiosInstance.get('/jobs/search', { params }),
    recommended: (params) => axiosInstance.get('/jobs/recommended', { params }),
    save: (id) => axiosInstance.post(`/jobs/${id}/save`),
    apply: (id, data) => axiosInstance.post(`/jobs/${id}/apply`, data),
  },

  // Matches
  matches: {
    getAll: (params) => axiosInstance.get('/matches', { params }),
    getRecent: (params) => axiosInstance.get('/matches/recent', { params }),
    generate: (data) => axiosInstance.post('/matches/generate', data, { timeout: 600000 }), // 10 minutes for match generation
    apply: (id) => axiosInstance.post(`/matches/${id}/apply`),
    save: (id) => axiosInstance.post(`/matches/${id}/save`),
  },

  // Dashboard
  dashboard: {
    getStats: () => axiosInstance.get('/dashboard/stats'),
  },

  // Users
  users: {
    getProfile: () => axiosInstance.get('/users/profile'),
    updateProfile: (data) => axiosInstance.put('/users/profile', data),
  },
};

export default api;
