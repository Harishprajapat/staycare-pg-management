import axios from 'axios';

// Production requests must stay on the Vercel origin so its rewrite can
// proxy the request (and the browser's HTTP-only cookie) to the API server.
const API_BASE_URL = import.meta.env.PROD ? '/api' : import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.message || error.message || 'Something went wrong';
    return Promise.reject(new Error(message));
  }
);

// Production upload URLs are same-origin and are forwarded by vercel.json.
export const UPLOADS_BASE_URL = import.meta.env.PROD ? '' : import.meta.env.VITE_UPLOADS_URL || '';

export default api;
