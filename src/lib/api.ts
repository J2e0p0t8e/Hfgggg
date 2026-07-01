import axios from 'axios';

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

export const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Fonction getToken fournie par Clerk — initialisée via setupApiAuth()
let _getToken: (() => Promise<string | null>) | null = null;

/**
 * À appeler une fois dans useAppAuth() pour brancher Clerk sur axios.
 * L'intercepteur rafraîchit le token avant chaque requête.
 */
export function setupApiAuth(getToken: () => Promise<string | null>) {
  _getToken = getToken;
}

export function clearApiAuth() {
  _getToken = null;
  delete api.defaults.headers.common['Authorization'];
}

// Intercepteur — récupère un token frais avant chaque requête
api.interceptors.request.use(async (config) => {
  if (_getToken) {
    const token = await _getToken();
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
  }
  return config;
});

/** @deprecated Utiliser setupApiAuth() à la place */
export function setAuthToken(token: string | null) {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common['Authorization'];
  }
}
