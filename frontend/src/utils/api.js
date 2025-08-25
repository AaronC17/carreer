import axios from 'axios';
import toast from 'react-hot-toast';

// Create axios instance
const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
axiosInstance.interceptors.request.use(
  (config) => {
    const authStorage = JSON.parse(localStorage.getItem('auth-storage') || '{}');
    if (authStorage.state?.token) {
      config.headers.Authorization = `Bearer ${authStorage.state.token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear auth state and redirect to login
      localStorage.removeItem('auth-storage');
      window.location.href = '/login';
    } else if (error.response?.data?.message) {
      toast.error(error.response.data.message);
    } else {
      toast.error('An error occurred. Please try again.');
    }
    return Promise.reject(error);
  }
);

// Auth API methods
export const authAPI = {
  login: (credentials) => axiosInstance.post('/auth/login', credentials),
  register: (userData) => axiosInstance.post('/auth/register', userData),
  logout: () => axiosInstance.post('/auth/logout'),
  refreshToken: () => axiosInstance.post('/auth/refresh'),
  forgotPassword: (email) => axiosInstance.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => axiosInstance.post('/auth/reset-password', { token, password }),
  verifyEmail: (token) => axiosInstance.post('/auth/verify-email', { token }),
  resendVerification: () => axiosInstance.post('/auth/resend-verification'),
  googleAuth: (token) => axiosInstance.post('/auth/google', { token }),
  linkedinAuth: (code) => axiosInstance.post('/auth/linkedin', { code }),
};

// User API methods
export const userAPI = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data) => api.put('/users/profile', data),
  updateAvatar: (formData) => api.put('/users/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  updatePassword: (passwords) => api.put('/users/password', passwords),
  deleteAccount: () => api.delete('/users/account'),
  getDashboard: () => api.get('/users/dashboard'),
  getStats: () => api.get('/users/stats'),
  updatePreferences: (preferences) => api.put('/users/preferences', preferences),
  enable2FA: () => api.post('/users/2fa/enable'),
  disable2FA: (code) => api.post('/users/2fa/disable', { code }),
  verify2FA: (code) => api.post('/users/2fa/verify', { code }),
};

// Resume API methods
export const resumeAPI = {
  getAll: (params) => api.get('/resumes', { params }),
  getById: (id) => api.get(`/resumes/${id}`),
  upload: (formData) => api.post('/resumes/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  update: (id, data) => api.put(`/resumes/${id}`, data),
  delete: (id) => api.delete(`/resumes/${id}`),
  analyze: (id) => api.post(`/resumes/${id}/analyze`),
  optimize: (id, options) => api.post(`/resumes/${id}/optimize`, options),
  setPrimary: (id) => api.put(`/resumes/${id}/primary`),
  download: (id, format) => api.get(`/resumes/${id}/download`, { 
    params: { format },
    responseType: 'blob'
  }),
  getStats: () => api.get('/resumes/stats'),
  getTemplates: () => api.get('/resumes/templates'),
  applyTemplate: (id, templateId) => api.post(`/resumes/${id}/template`, { templateId }),
};

// Jobs API methods
export const jobsAPI = {
  search: (params) => api.get('/jobs/search', { params }),
  getById: (id) => api.get(`/jobs/${id}`),
  getRecommended: (params) => api.get('/jobs/recommended', { params }),
  save: (id) => api.post(`/jobs/${id}/save`),
  unsave: (id) => api.delete(`/jobs/${id}/save`),
  apply: (id, data) => api.post(`/jobs/${id}/apply`, data),
  getSaved: (params) => api.get('/jobs/saved', { params }),
  getApplied: (params) => api.get('/jobs/applied', { params }),
  getStats: () => api.get('/jobs/stats'),
  getFilters: () => api.get('/jobs/filters'),
  getTrends: () => api.get('/jobs/trends'),
};

// Matches API methods
export const matchesAPI = {
  getAll: (params) => api.get('/matches', { params }),
  getById: (id) => api.get(`/matches/${id}`),
  getByJob: (jobId) => api.get(`/matches/job/${jobId}`),
  getByResume: (resumeId) => api.get(`/matches/resume/${resumeId}`),
  updateStatus: (id, status) => api.put(`/matches/${id}/status`, { status }),
  apply: (id) => api.post(`/matches/${id}/apply`),
  save: (id) => api.post(`/matches/${id}/save`),
  unsave: (id) => api.delete(`/matches/${id}/save`),
  getStats: () => api.get('/matches/stats'),
  getInsights: () => api.get('/matches/insights'),
};

// Interviews API methods
export const interviewsAPI = {
  getAll: (params) => api.get('/interviews', { params }),
  getById: (id) => api.get(`/interviews/${id}`),
  create: (data) => api.post('/interviews', data),
  start: (id) => api.post(`/interviews/${id}/start`),
  submitAnswer: (id, questionIndex, answer) => 
    api.post(`/interviews/${id}/answer`, { questionIndex, answer }),
  complete: (id) => api.post(`/interviews/${id}/complete`),
  pause: (id) => api.post(`/interviews/${id}/pause`),
  resume: (id) => api.post(`/interviews/${id}/resume`),
  getFeedback: (id) => api.get(`/interviews/${id}/feedback`),
  getStats: () => api.get('/interviews/stats'),
  getTemplates: () => api.get('/interviews/templates'),
  getHistory: (params) => api.get('/interviews/history', { params }),
};

// Roadmaps API methods
export const roadmapsAPI = {
  getAll: (params) => api.get('/roadmaps', { params }),
  getById: (id) => api.get(`/roadmaps/${id}`),
  create: (data) => api.post('/roadmaps', data),
  update: (id, data) => api.put(`/roadmaps/${id}`, data),
  delete: (id) => api.delete(`/roadmaps/${id}`),
  generate: (data) => api.post('/roadmaps/generate', data),
  updateProgress: (id, milestoneId, progress) => 
    api.put(`/roadmaps/${id}/progress`, { milestoneId, progress }),
  completeMilestone: (id, milestoneId) => 
    api.post(`/roadmaps/${id}/milestones/${milestoneId}/complete`),
  getRecommendedCourses: (params) => api.get('/roadmaps/recommended-courses', { params }),
  getStats: () => api.get('/roadmaps/stats'),
  getInsights: () => api.get('/roadmaps/insights'),
};

// Cover Letters API methods
export const coverLettersAPI = {
  getAll: (params) => api.get('/cover-letters', { params }),
  getById: (id) => api.get(`/cover-letters/${id}`),
  create: (data) => api.post('/cover-letters', data),
  update: (id, data) => api.put(`/cover-letters/${id}`, data),
  delete: (id) => api.delete(`/cover-letters/${id}`),
  improve: (id, improvements) => api.post(`/cover-letters/${id}/improve`, { improvements }),
  analyze: (id) => api.post(`/cover-letters/${id}/analyze`),
  addFeedback: (id, feedback) => api.post(`/cover-letters/${id}/feedback`, feedback),
  markAsUsed: (id) => api.put(`/cover-letters/${id}/used`),
  updateApplicationResult: (id, result) => 
    api.put(`/cover-letters/${id}/application-result`, { result }),
  getStats: () => api.get('/cover-letters/stats/overview'),
  getTemplates: () => api.get('/cover-letters/templates'),
  getTopPerformances: () => api.get('/cover-letters/top-performances'),
  getImprovementSuggestions: () => api.get('/cover-letters/improvement-suggestions'),
};

// Billing API methods
export const billingAPI = {
  getSubscription: () => api.get('/billing/subscription'),
  createSubscription: (planId, paymentMethod) => 
    api.post('/billing/subscription', { planId, paymentMethod }),
  updateSubscription: (planId) => api.put('/billing/subscription', { planId }),
  cancelSubscription: (reason) => api.delete('/billing/subscription', { data: { reason } }),
  reactivateSubscription: () => api.post('/billing/subscription/reactivate'),
  getInvoices: (params) => api.get('/billing/invoices', { params }),
  getInvoice: (id) => api.get(`/billing/invoices/${id}`),
  downloadInvoice: (id) => api.get(`/billing/invoices/${id}/download`, {
    responseType: 'blob'
  }),
  updatePaymentMethod: (paymentMethod) => 
    api.put('/billing/payment-method', { paymentMethod }),
  getPaymentMethods: () => api.get('/billing/payment-methods'),
  deletePaymentMethod: (id) => api.delete(`/billing/payment-methods/${id}`),
  getUsage: () => api.get('/billing/usage'),
  getPlans: () => api.get('/billing/plans'),
  getCurrentPlan: () => api.get('/billing/current-plan'),
  upgradePlan: (planId) => api.post('/billing/upgrade', { planId }),
  downgradePlan: (planId) => api.post('/billing/downgrade', { planId }),
  applyPromoCode: (code) => api.post('/billing/promo-code', { code }),
  getBillingHistory: (params) => api.get('/billing/history', { params }),
};

// Unified API object for easier imports
export const api = {
  auth: authAPI,
  user: userAPI,
  resumes: resumeAPI,
  jobs: jobsAPI,
  matches: matchesAPI,
  interviews: interviewsAPI,
  roadmaps: roadmapsAPI,
  coverLetters: coverLettersAPI,
  billing: billingAPI,
  dashboard: {
    getStats: () => axiosInstance.get('/dashboard/stats'),
    getRecentActivity: () => axiosInstance.get('/dashboard/recent-activity'),
    getQuickActions: () => axiosInstance.get('/dashboard/quick-actions'),
  }
};

export default api;
