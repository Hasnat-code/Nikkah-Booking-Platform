import { UserProfile } from '../types/nikah.types';
import { apiClient, clearStoredTokens, setStoredTokens } from './apiClient';

export interface AuthResponsePayload {
  user: UserProfile;
  tokens: {
    accessToken: string;
    refreshToken: string;
  };
}

export const authApi = {
  async login(email: string, password: string): Promise<AuthResponsePayload> {
    const res = await apiClient.post('/auth/login', { email, password });
    const data = res.data.data as AuthResponsePayload;
    setStoredTokens(data.tokens.accessToken, data.tokens.refreshToken);
    return data;
  },

  async register(input: {
    fullName: string;
    email: string;
    phone: string;
    cnic?: string;
    password: string;
  }): Promise<AuthResponsePayload> {
    const res = await apiClient.post('/auth/register', input);
    const data = res.data.data as AuthResponsePayload;
    setStoredTokens(data.tokens.accessToken, data.tokens.refreshToken);
    return data;
  },

  async me(): Promise<UserProfile> {
    const res = await apiClient.get('/auth/me');
    return res.data.data.user as UserProfile;
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      clearStoredTokens();
    }
  }
};
