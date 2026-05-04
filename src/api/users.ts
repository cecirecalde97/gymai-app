import { api } from './client';
import type { User } from './auth';

export async function updateProfile(updates: Partial<User>): Promise<User> {
  const { data } = await api.put('/api/users/profile', updates);
  return data.user;
}
