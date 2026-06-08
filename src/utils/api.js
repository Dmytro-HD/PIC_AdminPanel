// src/utils/api.js
const API_URL = import.meta.env.VITE_BACKEND_API_URL || "http://localhost:3000/api";

export const fetchApi = async (endpoint, options = {}) => {
  const token = localStorage.getItem('userToken');
  
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_URL}${endpoint}`, { 
    ...options, 
    headers 
  });
  
  if (response.status === 401) {
    localStorage.removeItem('userToken');
    localStorage.removeItem('userData');
    window.location.href = '/login';
  }
  
  return response;
};