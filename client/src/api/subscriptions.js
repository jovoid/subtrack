import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api');
export const TOKEN_STORAGE_KEY = 'subtrack_auth_token';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Ignore storage errors
  }
  return config;
});

export function extractErrorMessage(error, fallback = 'Something went wrong') {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.message) {
    return error.message;
  }
  return fallback;
}

// Auth & Preferences
export async function registerUser(payload) {
  const { data } = await apiClient.post('/auth/register', payload);
  return data;
}

export async function loginUser(payload) {
  const { data } = await apiClient.post('/auth/login', payload);
  return data;
}

export async function loginDemoUser() {
  const { data } = await apiClient.post('/auth/demo');
  return data;
}

export async function fetchCurrentUser() {
  const { data } = await apiClient.get('/auth/me');
  return data;
}

export async function updateUserPreferences(payload) {
  const { data } = await apiClient.put('/auth/preferences', payload);
  return data;
}

export async function fetchPublicStats() {
  const { data } = await apiClient.get('/stats/public');
  return data;
}

// Subscriptions CRUD
export async function fetchSubscriptions(params = {}) {
  const query = {};
  if (params.category && params.category !== 'All') {
    query.category = params.category;
  }
  if (params.status && params.status !== 'All') {
    query.status = params.status;
  }
  const { data } = await apiClient.get('/subscriptions', { params: query });
  return data;
}

export async function createSubscription(payload) {
  const { data } = await apiClient.post('/subscriptions', payload);
  return data;
}

export async function updateSubscription(id, payload) {
  const { data } = await apiClient.put(`/subscriptions/${id}`, payload);
  return data;
}

export async function markSubscriptionPaid(id) {
  const { data } = await apiClient.post(`/subscriptions/${id}/mark-paid`);
  return data;
}

export async function deleteSubscription(id) {
  const { data } = await apiClient.delete(`/subscriptions/${id}`);
  return data;
}

export async function seedDemoSubscriptions() {
  const { data } = await apiClient.post('/subscriptions/seed');
  return data;
}