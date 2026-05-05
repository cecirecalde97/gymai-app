import { api } from './client';

export interface SessionLog {
  routineId?: string;
  durationMinutes?: number;
  completedExercises?: { exercise_id: string; name?: string; sets?: number; reps?: string; weight_kg?: number | null }[];
  exerciseFeedback?: { exerciseId: string; feedback: 'too_easy' | 'right' | 'too_hard' }[];
}

export interface Stats {
  totalSessions: number;
  streak: number;
  mostTrained: string | null;
  totalTime: number;
  longestStreak: number;
}

export interface Session {
  id: string;
  routine_id?: string;
  routine_name?: string | null;
  target_muscle_group?: string | null;
  duration_minutes?: number;
  completed_exercises?: { exercise_id: string; name?: string; sets?: number; reps?: string; weight_kg?: number | null }[];
  completed_at: string;
}

export async function logSession(session: SessionLog) {
  const { data } = await api.post('/api/history/sessions', session);
  return data.session;
}

export async function getSessions(): Promise<Session[]> {
  const { data } = await api.get('/api/history/sessions?limit=20');
  return data.sessions;
}

export async function getStats(): Promise<Stats> {
  const { data } = await api.get('/api/history/stats');
  return data;
}
