import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, TOKEN_KEY } from './client';

export interface User {
  id: string;
  auth_id: string;
  email?: string;
  name: string;
  age?: number;
  weight_kg?: number;
  height_cm?: number;
  goal?: string;
  level?: string;
  gym_days_per_week: number;
  available_equipment: string[];
  preferred_language: string;
  sex?: 'male' | 'female' | 'other';
  weight_unit?: 'kg' | 'lbs';
  height_unit?: 'cm' | 'ft';
}

export async function login(email: string, password: string) {
  const { data } = await api.post('/api/auth/login', { email, password });
  const token = data.token ?? data.session?.access_token;
  await AsyncStorage.setItem(TOKEN_KEY, token);
  return { user: data.user as User, token };
}

export async function register(email: string, password: string, name: string) {
  const { data } = await api.post('/api/auth/register', { email, password, name });
  const token = data.session?.access_token ?? data.token;
  if (token) await AsyncStorage.setItem(TOKEN_KEY, token);
  return { user: data.user as User, token };
}

export async function getMe(): Promise<User> {
  const { data } = await api.get('/api/auth/me');
  return data.user;
}

export async function logout() {
  try { await api.post('/api/auth/logout'); } catch {}
  await AsyncStorage.removeItem(TOKEN_KEY);
}
