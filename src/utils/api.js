import { createRequestId, logger } from './logger.js';

const API_URL = import.meta.env?.VITE_BACKEND_API_URL || "http://localhost:3000/api";

export const fetchApi = async (endpoint, options = {}, { authenticated = true } = {}) => {
  const requestId = createRequestId();
  const started = Date.now();
  const context = { requestId, method: (options.method || 'GET').toUpperCase(), path: endpoint };
  let response;
  try {
    const token = authenticated ? localStorage.getItem('userToken') : null;
    const headers = new Headers({ 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) });
    new Headers(options.headers).forEach((value, key) => headers.set(key, value));
    headers.set('X-Request-ID', requestId);
    response = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
    const details = { ...context, requestId: response.headers.get('X-Request-ID') || requestId,
      status: response.status, durationMs: Date.now() - started };
    if (response.status >= 500) logger.error('http.request.failed', details);
    else if (!response.ok) logger.warn('http.request.rejected', details);
    else logger.debug('http.request.completed', details);
  } catch (error) {
    const details = { ...context, error, durationMs: Date.now() - started };
    if (error instanceof Error && error.name === 'AbortError') logger.debug('http.request.cancelled', details);
    else logger.warn('http.request.network_error', details);
    throw error;
  }
  
  if (authenticated && response.status === 401) {
    localStorage.removeItem('userToken');
    localStorage.removeItem('userData');
    window.location.href = '/login';
  }
  
  return response;
};
