import { api } from './client';

export interface Exercise {
  id: string;
  name: string;
  body_part: string;
  target_muscle: string;
  secondary_muscles: string[];
  equipment: string;
  level?: string;
  gif_url?: string;
  instructions?: string[];
}

export interface RoutineExercise {
  order: number;
  exercise: Exercise;
  sets: number;
  reps: string;
  rest_seconds: number;
  suggested_weight_kg: number | null;
}

export interface Routine {
  id: string;
  name: string;
  target_muscle_group: string;
  goal: string;
  exercises: RoutineExercise[];
  estimated_duration_minutes: number;
  created_at: string;
}

export async function generateRoutine(targetMuscleGroup: string): Promise<Routine> {
  const { data } = await api.post('/api/routines/generate', { targetMuscleGroup });
  return data.routine;
}

export async function getAlternatives(exerciseId: string): Promise<Exercise[]> {
  const { data } = await api.get(`/api/exercises/alternatives/${exerciseId}`);
  return data.alternatives;
}
