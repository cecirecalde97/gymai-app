import { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  SafeAreaView, ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { getMe } from '../../src/api/auth';
import { generateRoutine } from '../../src/api/routines';
import { getStats } from '../../src/api/history';
import { suggestWeight } from '../../src/utils/weightSuggestion';
import ExerciseImage from '../../src/components/ExerciseImage';
import type { User } from '../../src/api/auth';
import type { Routine, RoutineExercise } from '../../src/api/routines';

// ─── Design constants ────────────────────────────────────────────────────────
const BG = '#0A0A0A';
const CARD = '#141414';
const BORDER = '#2A2A2A';
const ACCENT = '#FF6B00';
const DIM = '#9E9E9E';
const DIMMER = '#5C5C5C';

// ─── Placeholder sub-screens (Tasks 6-8) ─────────────────────────────────────
function MuscleSelector({ onBack, onSelect }: { onBack: () => void; onSelect: (mg: string) => void }) {
  const GROUPS = [
    'chest', 'back', 'shoulders', 'arms', 'legs', 'core',
    'push_day', 'pull_day', 'chest_biceps', 'back_triceps', 'shoulder_trapezius', 'glutes',
  ];
  return (
    <SafeAreaView style={p.root}>
      <View style={p.header}>
        <TouchableOpacity onPress={onBack} style={p.backBtn}>
          <Text style={p.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={p.title}>Muscle Selector</Text>
      </View>
      <ScrollView contentContainerStyle={p.grid}>
        {GROUPS.map(g => (
          <TouchableOpacity key={g} style={p.chip} onPress={() => onSelect(g)}>
            <Text style={p.chipText}>{g.replace(/_/g, ' ')}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function ExerciseDetailPlaceholder({ item, onBack }: { item: RoutineExercise; onBack: () => void }) {
  return (
    <SafeAreaView style={p.root}>
      <View style={p.header}>
        <TouchableOpacity onPress={onBack} style={p.backBtn}>
          <Text style={p.backText}>← Back</Text>
        </TouchableOpacity>
      </View>
      <View style={p.center}>
        <Text style={p.placeholderLabel}>Exercise Detail</Text>
        <Text style={p.placeholderSub}>{item.exercise.name}</Text>
        <Text style={p.placeholderNote}>(Task 7 — coming soon)</Text>
      </View>
    </SafeAreaView>
  );
}

function ActiveWorkoutPlaceholder({ routine, onBack, onFinish }: { routine: Routine; onBack: () => void; onFinish: () => void }) {
  return (
    <SafeAreaView style={p.root}>
      <View style={p.header}>
        <TouchableOpacity onPress={onBack} style={p.backBtn}>
          <Text style={p.backText}>← Back</Text>
        </TouchableOpacity>
      </View>
      <View style={p.center}>
        <Text style={p.placeholderLabel}>Active Workout</Text>
        <Text style={p.placeholderSub}>{routine.name}</Text>
        <Text style={p.placeholderNote}>(Task 8 — coming soon)</Text>
        <TouchableOpacity style={p.finishBtn} onPress={onFinish}>
          <Text style={p.finishText}>Finish Workout</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const p = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { paddingVertical: 6, paddingHorizontal: 2 },
  backText: { color: ACCENT, fontSize: 16, fontWeight: '600' },
  title: { color: '#fff', fontSize: 17, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', padding: 16, gap: 10 },
  chip: { backgroundColor: CARD, borderWidth: 1, borderColor: BORDER, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10 },
  chipText: { color: '#fff', fontWeight: '600', fontSize: 13, textTransform: 'capitalize' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  placeholderLabel: { color: '#fff', fontSize: 22, fontWeight: '700', marginBottom: 8 },
  placeholderSub: { color: DIM, fontSize: 15, marginBottom: 4 },
  placeholderNote: { color: DIMMER, fontSize: 13, marginBottom: 32 },
  finishBtn: { backgroundColor: ACCENT, borderRadius: 12, paddingHorizontal: 32, paddingVertical: 14 },
  finishText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});

// ─── HomeScreen ───────────────────────────────────────────────────────────────
interface HomeScreenProps {
  muscle: string;
  routine: Routine | null;
  loading: boolean;
  user: User | null;
  stats: { totalSessions: number; streak: number; mostTrained: string | null } | null;
  onChangeMuscle: () => void;
  onStartWorkout: (r: Routine) => void;
  onExercise: (item: RoutineExercise) => void;
}

function SkeletonCard() {
  return <View style={s.skeletonCard} />;
}

function HomeScreen({ muscle, routine, loading, user, stats, onChangeMuscle, onStartWorkout, onExercise }: HomeScreenProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const hour = new Date().getHours();
  const name = user?.name || '';
  const greeting = hour < 12
    ? t('home.greeting_morning', { name })
    : hour < 18
    ? t('home.greeting_afternoon', { name })
    : t('home.greeting_evening', { name });

  const dateStr = new Date().toLocaleDateString(
    lang === 'es' ? 'es-AR' : 'en-US',
    { weekday: 'long', month: 'long', day: 'numeric' }
  );

  const muscleLabel = muscle.replace(/_/g, ' ').toUpperCase();
  const exerciseCount = routine?.exercises.length ?? 0;
  const duration = routine?.estimated_duration_minutes ?? 0;

  return (
    <SafeAreaView style={s.root}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={s.header}>
          <View style={{ flex: 1 }}>
            <Text style={s.greeting}>{greeting}</Text>
            <Text style={s.date}>{dateStr}</Text>
          </View>
          {/* Streak pill */}
          <View style={s.streakPill}>
            <Text style={s.streakFlame}>🔥</Text>
            <Text style={s.streakText}>{t('home.streak', { count: stats?.streak || 0 })}</Text>
          </View>
        </View>

        {/* Today's Focus Card */}
        <View style={s.cardWrapper}>
          <LinearGradient
            colors={['#141414', '#180e00']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.focusCard}
          >
            {/* Radial glow decoration */}
            <View style={s.glowDecor} />

            {/* Badges row */}
            <View style={s.badgeRow}>
              {user?.goal ? (
                <View style={s.goalBadge}>
                  <Text style={s.goalBadgeText}>{user.goal.toUpperCase()}</Text>
                </View>
              ) : null}
              {user?.level ? (
                <View style={s.levelBadge}>
                  <Text style={s.levelBadgeText}>{user.level.toUpperCase()}</Text>
                </View>
              ) : null}
            </View>

            <Text style={s.focusLabel}>{t('home.todays_focus', "TODAY'S FOCUS")}</Text>
            <Text style={s.muscleGroupText}>{muscleLabel}</Text>

            {!loading && routine && (
              <View style={s.metaRow}>
                <Text style={s.metaText}>📋 {exerciseCount} {t('home.exercises', 'exercises')}</Text>
                <Text style={s.metaSep}> · </Text>
                <Text style={s.metaText}>⏱ {duration} min</Text>
              </View>
            )}

            {loading && (
              <View style={s.metaRow}>
                <ActivityIndicator color={ACCENT} size="small" />
              </View>
            )}

            <TouchableOpacity
              style={[s.startBtn, (loading || !routine) && s.startBtnDisabled]}
              onPress={() => routine && onStartWorkout(routine)}
              disabled={loading || !routine}
            >
              <Text style={s.startBtnText}>{t('home.start_workout', 'Start Workout')}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={s.changeBtn} onPress={onChangeMuscle}>
              <Text style={s.changeBtnText}>{t('home.change_muscle', 'Change Muscle Group')}</Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>

        {/* Exercise List */}
        <View style={s.exerciseSection}>
          {loading && [0, 1, 2].map(i => <SkeletonCard key={i} />)}

          {!loading && routine && routine.exercises.map((item, idx) => {
            const weight = suggestWeight(item.exercise, user);
            return (
              <TouchableOpacity
                key={item.exercise.id}
                style={s.exCard}
                onPress={() => onExercise(item)}
                activeOpacity={0.75}
              >
                <Text style={s.exNum}>{String(idx + 1).padStart(2, '0')}</Text>
                <View style={s.exImageWrapper}>
                  <ExerciseImage
                    exerciseId={item.exercise.id}
                    exerciseName={item.exercise.name}
                    width={68}
                    height={68}
                    style={{ borderRadius: 10 }}
                  />
                </View>
                <View style={s.exInfo}>
                  <Text style={s.exName} numberOfLines={2}>{item.exercise.name}</Text>
                  <Text style={s.exMeta}>{item.sets} × {item.reps}</Text>
                  <View style={s.exTagRow}>
                    <View style={s.muscleTag}>
                      <Text style={s.muscleTagText}>{item.exercise.target_muscle}</Text>
                    </View>
                    {item.exercise.equipment ? (
                      <Text style={s.equipText}>{item.exercise.equipment}</Text>
                    ) : null}
                    {weight ? (
                      <Text style={s.weightText}>{weight.value} {weight.unit}</Text>
                    ) : null}
                  </View>
                </View>
                <Text style={s.chevron}>›</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Root tab component ───────────────────────────────────────────────────────
export default function HomeTab() {
  const [screen, setScreen] = useState<'home' | 'muscle' | 'exercise' | 'workout'>('home');
  const [muscle, setMuscle] = useState('chest');
  const [routine, setRoutine] = useState<Routine | null>(null);
  const [selectedExercise, setSelectedExercise] = useState<RoutineExercise | null>(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<{ totalSessions: number; streak: number; mostTrained: string | null } | null>(null);

  const fetchData = useCallback(async (targetMuscle: string) => {
    setLoading(true);
    try {
      const [me, r, st] = await Promise.allSettled([
        getMe(),
        generateRoutine(targetMuscle),
        getStats(),
      ]);
      if (me.status === 'fulfilled') setUser(me.value);
      if (r.status === 'fulfilled') setRoutine(r.value);
      if (st.status === 'fulfilled') setStats(st.value);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchData(muscle);
    }, [muscle, fetchData])
  );

  if (screen === 'muscle') return (
    <MuscleSelector
      onBack={() => setScreen('home')}
      onSelect={(mg) => { setMuscle(mg); setScreen('home'); }}
    />
  );

  if (screen === 'exercise' && selectedExercise) return (
    <ExerciseDetailPlaceholder
      item={selectedExercise}
      onBack={() => setScreen('home')}
    />
  );

  if (screen === 'workout' && routine) return (
    <ActiveWorkoutPlaceholder
      routine={routine}
      onBack={() => setScreen('home')}
      onFinish={() => setScreen('home')}
    />
  );

  return (
    <HomeScreen
      muscle={muscle}
      routine={routine}
      loading={loading}
      user={user}
      stats={stats}
      onChangeMuscle={() => setScreen('muscle')}
      onStartWorkout={(r) => { setRoutine(r); setScreen('workout'); }}
      onExercise={(item) => { setSelectedExercise(item); setScreen('exercise'); }}
    />
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },

  // Header
  header: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  greeting: { fontSize: 24, fontWeight: '700', color: '#fff' },
  date: { fontSize: 13, color: DIM, marginTop: 2, textTransform: 'capitalize' },
  streakPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1A1A0A', borderWidth: 1, borderColor: '#3A2800', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5, gap: 4 },
  streakFlame: { fontSize: 14 },
  streakText: { color: ACCENT, fontSize: 12, fontWeight: '700' },

  // Focus card
  cardWrapper: { marginHorizontal: 16, marginTop: 8, marginBottom: 16, borderRadius: 20, overflow: 'hidden' },
  focusCard: { padding: 20, borderRadius: 20, overflow: 'hidden' },
  glowDecor: { position: 'absolute', top: -40, right: -40, width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(255,107,0,0.12)' },
  badgeRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  goalBadge: { backgroundColor: ACCENT, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  goalBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  levelBadge: { backgroundColor: '#2A2A2A', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  levelBadgeText: { color: DIM, fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  focusLabel: { fontSize: 10, fontWeight: '600', color: DIMMER, letterSpacing: 1.5, marginBottom: 6 },
  muscleGroupText: { fontSize: 24, fontWeight: '700', color: '#fff', marginBottom: 10 },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  metaText: { color: DIM, fontSize: 13 },
  metaSep: { color: DIMMER, fontSize: 13 },
  startBtn: { backgroundColor: ACCENT, borderRadius: 12, height: 48, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  startBtnDisabled: { opacity: 0.5 },
  startBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  changeBtn: { borderWidth: 1.5, borderColor: ACCENT, borderRadius: 12, height: 44, justifyContent: 'center', alignItems: 'center' },
  changeBtnText: { color: ACCENT, fontWeight: '600', fontSize: 14 },

  // Exercise list
  exerciseSection: { paddingHorizontal: 16 },
  skeletonCard: { height: 88, backgroundColor: CARD, borderRadius: 16, marginBottom: 10, opacity: 0.6 },
  exCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: CARD, borderRadius: 16, marginBottom: 10, padding: 12, borderWidth: 1, borderColor: BORDER },
  exNum: { width: 28, fontSize: 20, fontWeight: '700', color: DIMMER, marginRight: 6 },
  exImageWrapper: { marginRight: 12, borderRadius: 10, overflow: 'hidden' },
  exInfo: { flex: 1 },
  exName: { fontSize: 14, fontWeight: '700', color: '#fff', marginBottom: 2 },
  exMeta: { fontSize: 13, color: DIM, marginBottom: 4 },
  exTagRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  muscleTag: { backgroundColor: '#1C1C1C', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  muscleTagText: { color: DIMMER, fontSize: 10, textTransform: 'capitalize' },
  equipText: { color: DIMMER, fontSize: 10 },
  weightText: { color: '#FF9A3C', fontSize: 11, fontWeight: '600' },
  chevron: { color: DIMMER, fontSize: 22, paddingLeft: 4 },
});
