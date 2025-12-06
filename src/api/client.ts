import axios from 'axios';

const baseURL = 'http://127.0.0.1:8000';

export const apiClient = axios.create({
  baseURL,
  timeout: 15000
});

export function buildQuery(path: string, params?: Record<string, string | number | undefined>) {
  const url = new URL(path, baseURL);
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      url.searchParams.set(key, String(value));
    }
  });
  return url.toString();
}



