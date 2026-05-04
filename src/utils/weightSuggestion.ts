import type { User } from '../api/auth';
import type { Exercise } from '../api/routines';

export function suggestWeight(exercise: Exercise, user: User | null): { value: number; unit: 'kg' | 'lbs' } | null {
  if (!exercise || exercise.equipment === 'body weight') return null;
  const unit = user?.weight_unit || 'kg';
  const sex = user?.sex || 'male';
  const level = user?.level || 'beginner';
  const mult = level === 'advanced' ? 1.4 : level === 'intermediate' ? 1.0 : 0.65;
  const femaleMult = sex === 'female' ? 0.65 : 1.0;
  const baseWeights: Record<string, number> = {
    'pectorals': 60, 'lats': 50, 'delts': 20, 'biceps brachii': 15,
    'triceps brachii': 20, 'brachialis': 12, 'quads': 80, 'hamstrings': 60,
    'glutes': 70, 'abs': 0, 'cardiovascular system': 0, 'spine': 80,
  };
  const muscle = exercise.target_muscle || '';
  const base = baseWeights[muscle] ?? 30;
  if (base === 0) return null;
  let kg = Math.round(base * mult * femaleMult / 2.5) * 2.5;
  if (unit === 'lbs') kg = Math.round(kg * 2.205 / 5) * 5;
  return { value: kg, unit };
}
