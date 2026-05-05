import { useState, useCallback, useEffect, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  SafeAreaView, ActivityIndicator, TextInput, Modal,
  Animated, Dimensions, RefreshControl,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import Svg, { Path, Circle, Line, Rect, Polyline, Text as SvgText } from 'react-native-svg';
import { getMe } from '../../src/api/auth';
import { generateRoutine, getAlternatives } from '../../src/api/routines';
import { getStats, logSession, getSessions } from '../../src/api/history';
import type { Session } from '../../src/api/history';
import { suggestWeight } from '../../src/utils/weightSuggestion';
import ExerciseImage from '../../src/components/ExerciseImage';
import type { User } from '../../src/api/auth';
import type { Routine, RoutineExercise, Exercise } from '../../src/api/routines';

// ─── Design constants ────────────────────────────────────────────────────────
const BG = '#0A0A0A';
const CARD = '#141414';
const BORDER = '#2A2A2A';
const ACCENT = '#FF6B00';
const DIM = '#9E9E9E';
const DIMMER = '#5C5C5C';

// ─── MuscleSelector icons ─────────────────────────────────────────────────────
function MuscleIcon({ id, color }: { id: string; color: string }) {
  const size = 28;
  const props = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: color, strokeWidth: 1.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (id) {
    case 'chest':
      return <Svg {...props}><Path d="M3 12c0-5 3-8 9-8s9 3 9 8v6a9 9 0 0 1-18 0v-6z" /></Svg>;
    case 'back':
      return <Svg {...props}><Path d="M12 3v18M5 7l7 3M19 7l-7 3M5 17l7-3M19 17l-7-3" /></Svg>;
    case 'shoulders':
      return <Svg {...props}><Circle cx="12" cy="10" r="3" /><Path d="M3 12h6M15 12h6M6 7l3 4M18 7l-3 4" /></Svg>;
    case 'arms':
      return <Svg {...props}><Rect x="2" y="10" width="3" height="4" rx="1" /><Rect x="19" y="10" width="3" height="4" rx="1" /><Line x1="5" y1="12" x2="10" y2="12" /><Line x1="14" y1="12" x2="19" y2="12" /><Rect x="10" y="11" width="4" height="2" rx="1" /></Svg>;
    case 'legs':
      return <Svg {...props}><Path d="M9 3v9l-3 10M15 3v9l3 10" /></Svg>;
    case 'core':
      return <Svg {...props}><Rect x="7" y="4" width="10" height="16" rx="2" /><Line x1="7" y1="9" x2="17" y2="9" /><Line x1="7" y1="14" x2="17" y2="14" /><Line x1="12" y1="4" x2="12" y2="20" /></Svg>;
    case 'full_body':
      return <Svg {...props}><Circle cx="12" cy="4" r="2" /><Path d="M12 6v8M9 9l-3 6M15 9l3 6M10 20l-1 2M14 20l1 2" /></Svg>;
    case 'cardio':
      return <Svg {...props}><Polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></Svg>;
    case 'glutes':
      return <Svg {...props}><Path d="M5 20c0-6 3-10 7-10s7 4 7 10" /><Path d="M5 20c2-3 4-4 7-4s5 1 7 4" /></Svg>;
    case 'push_day':
      return <Svg {...props}><Rect x="2" y="10" width="3" height="4" rx="1" /><Rect x="19" y="10" width="3" height="4" rx="1" /><Line x1="5" y1="12" x2="19" y2="12" /></Svg>;
    case 'pull_day':
      return <Svg {...props}><Path d="M12 20V8M12 8l-4 4M12 8l4 4" /></Svg>;
    case 'chest_biceps':
      return <Svg {...props}><Path d="M3 14c0-4 3-6 9-6s9 2 9 6v2a9 9 0 0 1-18 0v-2z" /><Circle cx="12" cy="6" r="2" /></Svg>;
    case 'back_triceps':
      return <Svg {...props}><Path d="M12 4v14M6 8l6 3M18 8l-6 3" /><Line x1="15" y1="18" x2="19" y2="14" /></Svg>;
    case 'shoulder_trapezius':
      return <Svg {...props}><Circle cx="12" cy="8" r="3" /><Path d="M4 12h16M8 12l-2 6M16 12l2 6" /></Svg>;
    default:
      return <Svg {...props}><Circle cx="12" cy="12" r="9" /></Svg>;
  }
}

// ─── MuscleSelector screen ────────────────────────────────────────────────────
function MuscleSelector({ onBack, onSelect }: { onBack: () => void; onSelect: (mg: string) => void }) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<string | null>(null);

  const COMBOS = [
    { id: 'push_day', examples: 'Bench, OH Press, Dips' },
    { id: 'pull_day', examples: 'Pull-ups, Row, Curl' },
    { id: 'chest_biceps', examples: 'Bench, Fly, Curl' },
    { id: 'back_triceps', examples: 'Row, Pulldown, Pushdown' },
    { id: 'shoulder_trapezius', examples: 'Press, Lateral Raise, Shrug' },
    { id: 'glutes', examples: 'Hip Thrust, Bridge, Split Squat' },
  ];

  const MUSCLES = [
    { id: 'chest', examples: 'Bench Press, Fly, Push-up' },
    { id: 'back', examples: 'Pull-up, Row, Pulldown' },
    { id: 'shoulders', examples: 'Press, Lateral Raise' },
    { id: 'arms', examples: 'Curl, Pushdown, Hammer' },
    { id: 'legs', examples: 'Squat, Deadlift, Press' },
    { id: 'core', examples: 'Plank, Crunch, Cable' },
    { id: 'full_body', examples: 'Deadlift, Burpee, Squat' },
    { id: 'cardio', examples: 'Run, Bike, Row' },
    { id: 'glutes', examples: 'Hip Thrust, Bridge, Split Squat' },
  ];

  const selectedLabel = selected ? t(`muscle_selector.${selected}`) : null;

  return (
    <SafeAreaView style={p.root}>
      <View style={p.msHeader}>
        <TouchableOpacity onPress={onBack} style={p.backBtn}>
          <Text style={p.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={p.msTitle}>{t('muscle_selector.title')}</Text>
        <Text style={p.msSubtitle}>{t('muscle_selector.subtitle')}</Text>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={p.msScroll} showsVerticalScrollIndicator={false}>
        {/* COMBINATIONS section */}
        <Text style={p.sectionLabel}>{t('muscle_selector.section_combos')}</Text>
        <View style={p.msGrid}>
          {COMBOS.map(item => {
            const active = selected === item.id;
            return (
              <TouchableOpacity
                key={item.id}
                style={[p.msCard, active && p.msCardActive]}
                onPress={() => setSelected(item.id)}
                activeOpacity={0.8}
              >
                <MuscleIcon id={item.id} color={active ? ACCENT : DIMMER} />
                <Text style={[p.msCardLabel, active && p.msCardLabelActive]}>
                  {t(`muscle_selector.${item.id}`)}
                </Text>
                <Text style={p.msCardExamples} numberOfLines={2}>{item.examples}</Text>
                <Text style={p.comboBadge}>COMBO</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* MUSCLE GROUPS section */}
        <Text style={p.sectionLabel}>{t('muscle_selector.section_muscles')}</Text>
        <View style={p.msGrid}>
          {MUSCLES.map(item => {
            const active = selected === item.id;
            return (
              <TouchableOpacity
                key={item.id}
                style={[p.msCard, active && p.msCardActive]}
                onPress={() => setSelected(item.id)}
                activeOpacity={0.8}
              >
                <MuscleIcon id={item.id} color={active ? ACCENT : DIMMER} />
                <Text style={[p.msCardLabel, active && p.msCardLabelActive]}>
                  {t(`muscle_selector.${item.id}`)}
                </Text>
                <Text style={p.msCardExamples} numberOfLines={2}>{item.examples}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Bottom sticky area */}
      <View style={p.msBottom}>
        {selectedLabel ? (
          <Text style={p.msSelectedText}>{selectedLabel}</Text>
        ) : null}
        <TouchableOpacity
          style={[p.msGenerateBtn, !selected && p.msGenerateBtnDisabled]}
          onPress={() => selected && onSelect(selected)}
          disabled={!selected}
        >
          <Text style={p.msGenerateBtnText}>{t('muscle_selector.generate_workout')}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// ─── AltsSheet ────────────────────────────────────────────────────────────────
interface AltsSheetProps {
  item: RoutineExercise;
  onClose: () => void;
  onUse: (exercise: Exercise) => void;
}

const FILTER_IDS = ['all', 'body weight', 'dumbbell', 'barbell', 'machine'] as const;
type FilterId = typeof FILTER_IDS[number];

function AltsSheet({ item, onClose, onUse }: AltsSheetProps) {
  const { t } = useTranslation();
  const [alts, setAlts] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterId>('all');

  useEffect(() => {
    getAlternatives(item.exercise.id)
      .then(setAlts)
      .catch(() => setAlts([]))
      .finally(() => setLoading(false));
  }, [item.exercise.id]);

  const filtered = filter === 'all'
    ? alts
    : alts.filter(e => e.equipment?.toLowerCase() === filter);

  const filterLabel = (id: FilterId) => {
    const map: Record<FilterId, string> = {
      'all': t('alternatives.filter_all'),
      'body weight': t('alternatives.filter_bodyweight'),
      'dumbbell': t('alternatives.filter_dumbbells'),
      'barbell': t('alternatives.filter_barbell'),
      'machine': t('alternatives.filter_machine'),
    };
    return map[id];
  };

  return (
    <View style={alt.overlay} pointerEvents="box-none">
      <TouchableOpacity style={alt.overlayBg} activeOpacity={1} onPress={onClose} />
      <View style={alt.sheet}>
        {/* Handle */}
        <View style={alt.handle} />

        {/* Title */}
        <Text style={alt.title}>{t('alternatives.title')} {item.exercise.name}</Text>
        <Text style={alt.subtitle}>{t('alternatives.subtitle')}</Text>

        {/* Filter pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={alt.pillsScroll} contentContainerStyle={alt.pillsContent}>
          {FILTER_IDS.map(id => (
            <TouchableOpacity
              key={id}
              style={[alt.pill, filter === id && alt.pillActive]}
              onPress={() => setFilter(id)}
            >
              <Text style={[alt.pillText, filter === id && alt.pillTextActive]}>{filterLabel(id)}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* List */}
        <ScrollView style={alt.list} showsVerticalScrollIndicator={false}>
          {loading && <ActivityIndicator color={ACCENT} style={{ marginTop: 20 }} />}
          {!loading && filtered.map(ex => (
            <View key={ex.id} style={alt.row}>
              <ExerciseImage
                exerciseId={ex.id}
                exerciseName={ex.name}
                width={58}
                height={58}
                style={{ borderRadius: 8 }}
              />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={alt.rowName} numberOfLines={2}>{ex.name}</Text>
                {ex.equipment ? (
                  <View style={[d.badge, d.badgeGray, { alignSelf: 'flex-start', marginTop: 4 }]}>
                    <Text style={d.badgeGrayText}>{ex.equipment}</Text>
                  </View>
                ) : null}
              </View>
              <TouchableOpacity style={alt.useBtn} onPress={() => onUse(ex)}>
                <Text style={alt.useBtnText}>{t('alternatives.use_this')}</Text>
              </TouchableOpacity>
            </View>
          ))}
          {!loading && filtered.length === 0 && (
            <Text style={{ color: DIM, textAlign: 'center', marginTop: 20 }}>No alternatives found</Text>
          )}
          <View style={{ height: 16 }} />
        </ScrollView>

        {/* Keep original */}
        <TouchableOpacity style={alt.keepBtn} onPress={onClose}>
          <Text style={alt.keepBtnText}>{t('alternatives.keep_original')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── ExerciseDetail ───────────────────────────────────────────────────────────
interface ExerciseDetailProps {
  item: RoutineExercise;
  user: User | null;
  onBack: () => void;
  onAlts: () => void;
  onReplaceExercise: (newExercise: Exercise) => void;
}

function ExerciseDetail({ item, user, onBack, onAlts }: ExerciseDetailProps) {
  const { t } = useTranslation();
  const { exercise } = item;
  const weight = suggestWeight(exercise, user);

  return (
    <SafeAreaView style={d.root}>
      {/* Header */}
      <View style={d.header}>
        <TouchableOpacity onPress={onBack} style={d.backBtn}>
          <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M19 12H5M5 12l7-7M5 12l7 7" />
          </Svg>
        </TouchableOpacity>
        <Text style={d.headerTitle} numberOfLines={1}>{exercise.name}</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Full-width image */}
        <ExerciseImage
          exerciseId={exercise.id}
          exerciseName={exercise.name}
          width="100%"
          height={250}
          style={{ borderRadius: 0 }}
        />

        <View style={d.body}>
          {/* Exercise name */}
          <Text style={d.exName}>{exercise.name}</Text>

          {/* Badges */}
          <View style={d.badgeRow}>
            {exercise.body_part ? (
              <View style={[d.badge, d.badgeOrange]}>
                <Text style={d.badgeOrangeText}>{exercise.body_part}</Text>
              </View>
            ) : null}
            {exercise.equipment ? (
              <View style={[d.badge, d.badgeGray]}>
                <Text style={d.badgeGrayText}>{exercise.equipment}</Text>
              </View>
            ) : null}
            {exercise.level ? (
              <View style={[d.badge, d.badgeGray]}>
                <Text style={d.badgeGrayText}>{exercise.level}</Text>
              </View>
            ) : null}
          </View>

          {/* Stats grid */}
          <View style={d.statsGrid}>
            <View style={d.statCard}>
              <Text style={d.statValue}>{item.sets}</Text>
              <Text style={d.statLabel}>SETS</Text>
            </View>
            <View style={d.statCard}>
              <Text style={d.statValue}>{item.reps}</Text>
              <Text style={d.statLabel}>REPS</Text>
            </View>
            <View style={d.statCard}>
              <Text style={d.statValue}>{item.rest_seconds}s</Text>
              <Text style={d.statLabel}>REST</Text>
            </View>
          </View>

          {/* Suggested weight */}
          {weight ? (
            <View style={d.weightRow}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={DIM} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M6 6h12M6 18h12M4 9h16M4 15h16" />
                <Circle cx="12" cy="12" r="1" />
              </Svg>
              <Text style={d.weightLabel}>Suggested weight: </Text>
              <Text style={d.weightValue}>{weight.value} {weight.unit}</Text>
            </View>
          ) : null}

          {/* Target muscle */}
          <View style={d.section}>
            <Text style={d.sectionLabel}>{t('exercise_detail.target_muscle')}</Text>
            <View style={d.muscleRow}>
              {exercise.target_muscle ? (
                <View style={[d.badge, d.badgeOrange]}>
                  <Text style={d.badgeOrangeText}>{exercise.target_muscle}</Text>
                </View>
              ) : null}
              {exercise.secondary_muscles?.map(m => (
                <View key={m} style={[d.badge, d.badgeGray]}>
                  <Text style={d.badgeGrayText}>{m}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Instructions */}
          {exercise.instructions && exercise.instructions.length > 0 ? (
            <View style={d.section}>
              <Text style={d.sectionLabel}>{t('exercise_detail.instructions')}</Text>
              {exercise.instructions.map((step, i) => (
                <View key={i} style={d.stepRow}>
                  <View style={d.stepCircle}>
                    <Text style={d.stepNum}>{i + 1}</Text>
                  </View>
                  <Text style={d.stepText}>{step}</Text>
                </View>
              ))}
            </View>
          ) : null}

          <View style={{ height: 24 }} />

          {/* Action buttons */}
          <TouchableOpacity style={d.btnPrimary} onPress={onBack}>
            <Text style={d.btnPrimaryText}>{t('exercise_detail.mark_done')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={d.btnSecondary} onPress={onAlts}>
            <Text style={d.btnSecondaryText}>{t('exercise_detail.find_alternative')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={d.btnGhost} onPress={onBack}>
            <Text style={d.btnGhostText}>{t('exercise_detail.skip_exercise')}</Text>
          </TouchableOpacity>

          <View style={{ height: 32 }} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── ActiveWorkout ────────────────────────────────────────────────────────────
interface ActiveWorkoutProps {
  routine: Routine;
  user: User | null;
  onBack: () => void;
  onFinish: () => void;
}

function ActiveWorkout({ routine, user, onBack, onFinish }: ActiveWorkoutProps) {
  const { t } = useTranslation();
  const [exercises, setExercises] = useState<RoutineExercise[]>(routine.exercises);

  const [exIdx, setExIdx] = useState(0);
  const [doneSets, setDoneSets] = useState<Record<number, number[]>>({});
  const [restOn, setRestOn] = useState(false);
  const [restN, setRestN] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [complete, setComplete] = useState(false);
  const [weightOverrides, setWeightOverrides] = useState<Record<number, number>>({});
  const [editingWeight, setEditingWeight] = useState(false);
  const [weightInput, setWeightInput] = useState('');
  const [setFeedback, setSetFeedback] = useState<Record<string, string>>({});
  const [lastCompletedSet, setLastCompletedSet] = useState<{ exIdx: number; setIdx: number } | null>(null);
  const [showSwapAlts, setShowSwapAlts] = useState(false);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const restRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const setScaleRefs = useRef<Record<string, Animated.Value>>({});
  const confettiAnims = useRef(
    Array.from({ length: 36 }, () => ({ translateY: new Animated.Value(0), opacity: new Animated.Value(1) }))
  );

  useEffect(() => {
    timerRef.current = setInterval(() => setElapsed(e => e + 1), 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  useEffect(() => {
    return () => { if (restRef.current) clearInterval(restRef.current); };
  }, []);

  const cur = exercises[exIdx];
  const curSets = doneSets[exIdx] || [];
  const suggestedW = suggestWeight(cur?.exercise, user);
  const currentWeight = weightOverrides[exIdx] !== undefined ? weightOverrides[exIdx] : (suggestedW?.value ?? null);
  const weightUnit = suggestedW?.unit || 'kg';

  const getSetScale = (eIdx: number, sIdx: number): Animated.Value => {
    const key = `${eIdx}-${sIdx}`;
    if (!setScaleRefs.current[key]) {
      setScaleRefs.current[key] = new Animated.Value(1);
    }
    return setScaleRefs.current[key];
  };

  const markSet = (i: number) => {
    const ns = curSets.includes(i) ? curSets.filter(s => s !== i) : [...curSets, i];
    setDoneSets(prev => ({ ...prev, [exIdx]: ns }));
    if (!curSets.includes(i)) {
      // bounceIn animation
      const scale = getSetScale(exIdx, i);
      scale.setValue(1);
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.25, duration: 120, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1.0, duration: 130, useNativeDriver: true }),
      ]).start();

      setLastCompletedSet({ exIdx, setIdx: i });
      if (ns.length < cur.sets) {
        const rest = cur.rest_seconds || 60;
        setRestN(rest);
        setRestOn(true);
        if (restRef.current) clearInterval(restRef.current);
        restRef.current = setInterval(() => setRestN(c => {
          if (c <= 1) { clearInterval(restRef.current!); setRestOn(false); return 0; }
          return c - 1;
        }), 1000);
      }
    }
  };

  const skipRest = () => {
    if (restRef.current) clearInterval(restRef.current);
    setRestOn(false);
    setRestN(0);
  };

  const startConfetti = () => {
    const screenH = Dimensions.get('window').height;
    const anims = confettiAnims.current.map((p) => {
      p.translateY.setValue(0);
      p.opacity.setValue(1);
      const duration = 1400 + Math.random() * 700;
      const delay = Math.random() * 700;
      return Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(p.translateY, { toValue: screenH, duration, useNativeDriver: true }),
          Animated.timing(p.opacity, { toValue: 0, duration, useNativeDriver: true }),
        ]),
      ]);
    });
    Animated.parallel(anims).start();
  };

  const handleFinish = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (restRef.current) clearInterval(restRef.current);
    const totalDone = Object.values(doneSets).flat().length;
    const feedback = Object.entries(setFeedback).map(([key, fb]) => {
      const exId = exercises[parseInt(key.split('-')[0])]?.exercise?.id;
      return exId ? { exerciseId: exId, feedback: fb as 'too_easy' | 'right' | 'too_hard' } : null;
    }).filter(Boolean) as { exerciseId: string; feedback: 'too_easy' | 'right' | 'too_hard' }[];
    try {
      await logSession({
        routineId: routine.id,
        durationMinutes: Math.round(elapsed / 60),
        completedExercises: exercises.map((e, i) => ({
          exercise_id: e.exercise.id,
          name: e.exercise.name,
          sets: e.sets,
          reps: e.reps,
          weight_kg: weightOverrides[i] !== undefined ? weightOverrides[i] : e.suggested_weight_kg,
        })),
        exerciseFeedback: feedback,
      });
    } catch {}
    setComplete(true);
    const allDone = exercises.every((ex, ei) =>
      Array.from({ length: ex.sets }).every((_, si) => doneSets[ei]?.includes(si))
    );
    if (allDone) startConfetti();
  };

  const fmt = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const R = 42;
  const C = 2 * Math.PI * R;
  const restPct = cur ? restN / (cur.rest_seconds || 60) : 0;
  const progress = ((exIdx + 1) / exercises.length) * 100;

  const CONFETTI_COLORS = ['#FF6B00', '#FF9A3C', '#4CAF50', '#FFC107', '#fff'];
  const confettiXPositions = useRef(
    Array.from({ length: 36 }, () => Math.random() * Dimensions.get('window').width)
  );

  if (complete) {
    const totalDone = Object.values(doneSets).flat().length;
    return (
      <SafeAreaView style={aw.root}>
        <View style={{ flex: 1 }}>
          {/* Confetti particles */}
          {confettiAnims.current.map((p, idx) => (
            <Animated.View
              key={idx}
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: confettiXPositions.current[idx],
                top: 0,
                width: 9,
                height: 9,
                borderRadius: 2,
                backgroundColor: CONFETTI_COLORS[idx % 5],
                transform: [{ translateY: p.translateY }],
                opacity: p.opacity,
              }}
            />
          ))}
          <View style={aw.completeWrap}>
            <View style={aw.trophyCircle}>
              <Svg width={36} height={36} viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </Svg>
            </View>
            <Text style={aw.completeTitle}>{t('active_workout.complete_title')}</Text>
            <View style={aw.completeGrid}>
              {[
                [t('history.title') === 'History' ? 'Time' : 'Tiempo', `${Math.round(elapsed / 60)}m`],
                ['Exercises', exercises.length],
                ['Sets', totalDone],
              ].map(([label, val]) => (
                <View key={String(label)} style={aw.completeStat}>
                  <Text style={aw.completeStatVal}>{val}</Text>
                  <Text style={aw.completeStatLbl}>{String(label).toUpperCase()}</Text>
                </View>
              ))}
            </View>
            <TouchableOpacity style={aw.btnPrimary} onPress={onFinish}>
              <Text style={aw.btnPrimaryText}>{t('active_workout.save_finish')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={aw.btnGhost} onPress={onBack}>
              <Text style={aw.btnGhostText}>{t('active_workout.add_more')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={{ flex: 1 }}>
    <SafeAreaView style={aw.root}>
      {/* Header: progress bar + counter + timer */}
      <View style={aw.header}>
        <TouchableOpacity onPress={onBack} style={{ padding: 4 }}>
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={DIM} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M18 6L6 18M6 6l12 12" />
          </Svg>
        </TouchableOpacity>
        <View style={aw.progressBarWrap}>
          <View style={[aw.progressFill, { width: `${progress}%` as any }]} />
        </View>
        <Text style={aw.counter}>{exIdx + 1}/{exercises.length}</Text>
      </View>
      <View style={aw.subHeader}>
        <Text style={aw.routineName} numberOfLines={1}>{routine.name}</Text>
        <Text style={aw.timer}>{fmt(elapsed)}</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Exercise image */}
        <ExerciseImage
          exerciseId={cur?.exercise.id}
          exerciseName={cur?.exercise.name}
          width="100%"
          height={230}
          style={{ borderRadius: 0 }}
        />

        <View style={aw.body}>
          {/* Name + swap */}
          <View style={aw.nameRow}>
            <Text style={aw.exName}>{cur?.exercise.name}</Text>
            <TouchableOpacity
              style={aw.swapBtn}
              onPress={() => setShowSwapAlts(true)}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={DIM} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M8 3L4 7l4 4M4 7h16M16 21l4-4-4-4M20 17H4" />
              </Svg>
              <Text style={aw.swapBtnText}>{t('active_workout.swap_exercise')}</Text>
            </TouchableOpacity>
          </View>

          {/* Reps + set counter */}
          <Text style={aw.reps}>{cur?.reps}</Text>
          <Text style={aw.setOf}>{t('active_workout.set_of', { current: curSets.length + 1, total: cur?.sets })}</Text>

          {/* Weight row */}
          {currentWeight !== null && (
            <View style={aw.weightWrap}>
              {editingWeight ? (
                <View style={aw.weightEditRow}>
                  <TextInput
                    style={aw.weightInput}
                    value={weightInput}
                    onChangeText={setWeightInput}
                    keyboardType="numeric"
                    autoFocus
                    onBlur={() => {
                      const v = parseFloat(weightInput);
                      if (!isNaN(v) && v > 0) setWeightOverrides(prev => ({ ...prev, [exIdx]: v }));
                      setEditingWeight(false);
                    }}
                    onSubmitEditing={() => {
                      const v = parseFloat(weightInput);
                      if (!isNaN(v) && v > 0) setWeightOverrides(prev => ({ ...prev, [exIdx]: v }));
                      setEditingWeight(false);
                    }}
                  />
                  <Text style={aw.weightUnit}>{weightUnit}</Text>
                  <TouchableOpacity onPress={() => setEditingWeight(false)}>
                    <Text style={{ color: DIMMER, fontSize: 12 }}>{t('common.cancel')}</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  style={aw.weightRow}
                  onPress={() => { setWeightInput(String(currentWeight)); setEditingWeight(true); }}
                >
                  <Svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke={DIMMER} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <Rect x="2" y="10" width="3" height="4" rx="1" /><Rect x="19" y="10" width="3" height="4" rx="1" /><Line x1="5" y1="12" x2="19" y2="12" />
                  </Svg>
                  <Text style={aw.weightLabel}>{t('exercise_detail.suggested_weight')}: </Text>
                  <Text style={aw.weightVal}>{currentWeight} {weightUnit}</Text>
                  <Svg width={11} height={11} viewBox="0 0 24 24" fill="none" stroke={DIMMER} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <Path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><Path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </Svg>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Set circles */}
          <View style={aw.setsRow}>
            {Array.from({ length: cur?.sets || 0 }).map((_, i) => {
              const scaleAnim = getSetScale(exIdx, i);
              return (
                <TouchableOpacity key={i} onPress={() => markSet(i)}>
                  <Animated.View
                    style={[aw.setCircle, curSets.includes(i) && aw.setCircleDone, { transform: [{ scale: scaleAnim }] }]}
                  >
                    {curSets.includes(i) ? (
                      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                        <Path d="M20 6L9 17l-5-5" />
                      </Svg>
                    ) : (
                      <Text style={aw.setCircleNum}>{i + 1}</Text>
                    )}
                  </Animated.View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Weight feedback after last set */}
          {lastCompletedSet && lastCompletedSet.exIdx === exIdx && !restOn && (
            <View style={aw.feedbackRow}>
              <Text style={aw.feedbackPrompt}>{t('exercise_detail.suggested_weight')}?</Text>
              {[
                { id: 'too_easy', label: t('exercise_detail.weight_feedback_easy'), color: '#4CAF50' },
                { id: 'right', label: t('exercise_detail.weight_feedback_right'), color: DIM },
                { id: 'too_hard', label: t('exercise_detail.weight_feedback_hard'), color: '#F44336' },
              ].map(fb => {
                const key = `${exIdx}-${lastCompletedSet.setIdx}`;
                const isActive = setFeedback[key] === fb.id;
                return (
                  <TouchableOpacity
                    key={fb.id}
                    style={[aw.feedbackBtn, isActive && { borderColor: fb.color }]}
                    onPress={() => { setSetFeedback(prev => ({ ...prev, [key]: fb.id })); setLastCompletedSet(null); }}
                  >
                    <Text style={[aw.feedbackBtnText, { color: fb.color }]}>{fb.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* Rest timer */}
          {restOn && (
            <View style={aw.restCard}>
              <Svg width={96} height={96} viewBox="0 0 96 96">
                <Circle cx="48" cy="48" r={R} fill="none" stroke={BORDER} strokeWidth={5} />
                <Circle
                  cx="48" cy="48" r={R} fill="none" stroke={ACCENT} strokeWidth={5}
                  strokeDasharray={`${C}`}
                  strokeDashoffset={`${C * (1 - restPct)}`}
                  strokeLinecap="round"
                  rotation="-90"
                  origin="48,48"
                />
                <SvgText x="48" y="54" textAnchor="middle" fill="#fff" fontSize="18" fontWeight="800" fontFamily="-apple-system">{restN}s</SvgText>
              </Svg>
              <TouchableOpacity style={aw.skipRestBtn} onPress={skipRest}>
                <Text style={aw.skipRestText}>{t('active_workout.skip_rest')}</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Prev / Next */}
          <View style={aw.navRow}>
            <TouchableOpacity
              style={[aw.navBtn, exIdx === 0 && aw.navBtnDisabled]}
              onPress={() => setExIdx(i => Math.max(0, i - 1))}
              disabled={exIdx === 0}
            >
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={DIM} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M15 18l-6-6 6-6" />
              </Svg>
              <Text style={aw.navBtnText}>{t('common.back')}</Text>
            </TouchableOpacity>

            {exIdx < exercises.length - 1 ? (
              <TouchableOpacity style={aw.nextBtn} onPress={() => setExIdx(i => i + 1)}>
                <Text style={aw.nextBtnText}>{t('common.next')}</Text>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M9 18l6-6-6-6" />
                </Svg>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={aw.doneBtn} onPress={handleFinish}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M20 6L9 17l-5-5" />
                </Svg>
                <Text style={aw.doneBtnText}>{t('common.done')}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
    {showSwapAlts && cur && (
      <AltsSheet
        item={cur}
        onClose={() => setShowSwapAlts(false)}
        onUse={(newExercise: Exercise) => {
          setExercises(prev => prev.map((ex, i) => i === exIdx ? { ...ex, exercise: newExercise } : ex));
          setShowSwapAlts(false);
        }}
      />
    )}
    </View>
  );
}

// ─── AltsSheet styles ─────────────────────────────────────────────────────────
const alt = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end', zIndex: 100 },
  overlayBg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { backgroundColor: '#111', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '72%', paddingBottom: 32 },
  handle: { width: 36, height: 4, backgroundColor: BORDER, borderRadius: 2, alignSelf: 'center', marginTop: 10, marginBottom: 14 },
  title: { fontSize: 17, fontWeight: '700', color: '#fff', paddingHorizontal: 20 },
  subtitle: { fontSize: 12, color: DIM, marginTop: 3, marginBottom: 10, paddingHorizontal: 20 },
  pillsScroll: { maxHeight: 40 },
  pillsContent: { paddingHorizontal: 20, gap: 8, paddingBottom: 2 },
  pill: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, backgroundColor: BORDER },
  pillActive: { backgroundColor: ACCENT },
  pillText: { fontSize: 12, fontWeight: '600', color: DIM },
  pillTextActive: { color: '#fff' },
  list: { flex: 1, paddingHorizontal: 20, marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#1A1A1A' },
  rowName: { fontSize: 13, fontWeight: '600', color: '#fff' },
  useBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, borderWidth: 1.5, borderColor: ACCENT },
  useBtnText: { color: ACCENT, fontSize: 12, fontWeight: '600' },
  keepBtn: { marginHorizontal: 20, marginTop: 8, height: 46, borderRadius: 12, borderWidth: 1.5, borderColor: BORDER, justifyContent: 'center', alignItems: 'center' },
  keepBtnText: { color: DIM, fontSize: 14, fontWeight: '600' },
});

// ─── ExerciseDetail styles ────────────────────────────────────────────────────
const d = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, gap: 10 },
  backBtn: { padding: 4 },
  headerTitle: { flex: 1, fontSize: 16, fontWeight: '600', color: '#fff' },
  body: { padding: 20 },
  exName: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 12 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  badge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  badgeOrange: { backgroundColor: 'rgba(255,107,0,0.15)' },
  badgeOrangeText: { color: ACCENT, fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  badgeGray: { backgroundColor: '#1C1C1C' },
  badgeGrayText: { color: DIM, fontSize: 12, textTransform: 'capitalize' },
  statsGrid: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  statCard: { flex: 1, backgroundColor: CARD, borderRadius: 14, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: BORDER },
  statValue: { fontSize: 20, fontWeight: '800', color: ACCENT },
  statLabel: { fontSize: 10, color: DIMMER, marginTop: 4, fontWeight: '600', letterSpacing: 0.4 },
  weightRow: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: CARD, borderRadius: 12, borderWidth: 1, borderColor: BORDER, padding: 12, marginBottom: 20 },
  weightLabel: { fontSize: 13, color: DIM },
  weightValue: { fontSize: 14, fontWeight: '700', color: '#fff' },
  section: { marginBottom: 20 },
  sectionLabel: { fontSize: 11, fontWeight: '600', color: DIMMER, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10 },
  muscleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stepRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginBottom: 10 },
  stepCircle: { width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(255,107,0,0.15)', justifyContent: 'center', alignItems: 'center', flexShrink: 0 },
  stepNum: { fontSize: 12, fontWeight: '700', color: ACCENT },
  stepText: { fontSize: 14, color: DIM, lineHeight: 20, flex: 1, paddingTop: 3 },
  btnPrimary: { backgroundColor: ACCENT, borderRadius: 12, height: 50, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  btnPrimaryText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  btnSecondary: { backgroundColor: '#1C1C1C', borderRadius: 12, height: 50, justifyContent: 'center', alignItems: 'center', borderWidth: 1.5, borderColor: ACCENT, marginBottom: 10 },
  btnSecondaryText: { color: ACCENT, fontWeight: '600', fontSize: 15 },
  btnGhost: { borderRadius: 12, height: 46, justifyContent: 'center', alignItems: 'center' },
  btnGhostText: { color: DIMMER, fontSize: 14, fontWeight: '500' },
});

const p = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  // MuscleSelector header
  msHeader: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 },
  backBtn: { paddingVertical: 6, paddingHorizontal: 2, marginBottom: 12 },
  backText: { color: ACCENT, fontSize: 16, fontWeight: '600' },
  msTitle: { color: '#fff', fontSize: 22, fontWeight: '700', marginBottom: 4 },
  msSubtitle: { color: DIMMER, fontSize: 13 },
  // Legacy (used by placeholder screens)
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 12 },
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
  // MuscleSelector scroll + grid
  msScroll: { paddingHorizontal: 16 },
  sectionLabel: { fontSize: 11, fontWeight: '600', color: DIMMER, letterSpacing: 1, marginTop: 20, marginBottom: 8 },
  msGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  msCard: {
    width: '47.5%',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 5,
    paddingVertical: 16,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
  },
  msCardActive: {
    backgroundColor: 'rgba(255,107,0,0.12)',
    borderWidth: 2,
    borderColor: ACCENT,
  },
  msCardLabel: { fontSize: 14, fontWeight: '700', color: '#fff' },
  msCardLabelActive: { color: ACCENT },
  msCardExamples: { fontSize: 10, color: DIMMER, lineHeight: 13 },
  comboBadge: { fontSize: 9, color: ACCENT, letterSpacing: 0.5, alignSelf: 'flex-start', fontWeight: '600' },
  // Bottom sticky
  msBottom: {
    borderTopWidth: 1,
    borderTopColor: BORDER,
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingBottom: 24,
    backgroundColor: BG,
  },
  msSelectedText: { color: ACCENT, fontSize: 14, fontWeight: '600', marginBottom: 10, textAlign: 'center' },
  msGenerateBtn: { backgroundColor: ACCENT, borderRadius: 12, height: 50, justifyContent: 'center', alignItems: 'center' },
  msGenerateBtnDisabled: { opacity: 0.4 },
  msGenerateBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});

// ─── HomeScreen ───────────────────────────────────────────────────────────────
interface HomeScreenProps {
  muscle: string;
  routine: Routine | null;
  loading: boolean;
  user: User | null;
  stats: { totalSessions: number; streak: number; mostTrained: string | null } | null;
  lastSession: Session | null;
  onChangeMuscle: () => void;
  onStartWorkout: (r: Routine) => void;
  onExercise: (item: RoutineExercise) => void;
  onRefresh: () => void;
  refreshing: boolean;
}

function SkeletonCard() {
  return <View style={s.skeletonCard} />;
}

function HomeScreen({ muscle, routine, loading, user, stats, lastSession, onChangeMuscle, onStartWorkout, onExercise, onRefresh, refreshing }: HomeScreenProps) {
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
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF6B00" />}
      >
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

        {!loading && lastSession && (() => {
          const daysAgo = Math.floor((Date.now() - new Date(lastSession.completed_at).getTime()) / 86400000);
          const mg = lastSession.target_muscle_group ?? '';
          const muscleLabel = mg.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
          const suffix = mg.endsWith('_day') ? '' : ' Day';
          const daysStr = daysAgo === 0 ? 'today' : daysAgo === 1 ? 'yesterday' : `${daysAgo} days ago`;
          const displayStr = `Last trained: ${daysStr} — ${muscleLabel}${suffix}`;
          return (
            <View style={s.lastTrainedRow}>
              <Text style={s.lastTrainedText}>{displayStr}</Text>
            </View>
          );
        })()}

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
  const [showAlts, setShowAlts] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<{ totalSessions: number; streak: number; mostTrained: string | null } | null>(null);
  const [lastSession, setLastSession] = useState<Session | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async (targetMuscle: string, silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [me, r, st, sessions] = await Promise.allSettled([
        getMe(),
        generateRoutine(targetMuscle),
        getStats(),
        getSessions(),
      ]);
      if (me.status === 'fulfilled') setUser(me.value);
      if (r.status === 'fulfilled') setRoutine(r.value);
      if (st.status === 'fulfilled') setStats(st.value);
      if (sessions.status === 'fulfilled') setLastSession(sessions.value[0] ?? null);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchData(muscle, true);
    } finally {
      setRefreshing(false);
    }
  }, [fetchData, muscle]);

  useFocusEffect(
    useCallback(() => {
      fetchData(muscle);
    }, [muscle, fetchData])
  );

  const replaceExercise = useCallback((newExercise: Exercise) => {
    if (!routine || !selectedExercise) return;
    const updatedExercises = routine.exercises.map(ex =>
      ex.exercise.id === selectedExercise.exercise.id
        ? { ...ex, exercise: newExercise }
        : ex
    );
    setRoutine({ ...routine, exercises: updatedExercises });
    setSelectedExercise(prev => prev ? { ...prev, exercise: newExercise } : prev);
    setShowAlts(false);
  }, [routine, selectedExercise]);

  if (screen === 'muscle') return (
    <MuscleSelector
      onBack={() => setScreen('home')}
      onSelect={(mg) => { setMuscle(mg); setScreen('home'); }}
    />
  );

  if (screen === 'exercise' && selectedExercise) return (
    <>
      <ExerciseDetail
        item={selectedExercise}
        user={user}
        onBack={() => { setShowAlts(false); setScreen('home'); }}
        onAlts={() => setShowAlts(true)}
        onReplaceExercise={replaceExercise}
      />
      {showAlts && (
        <AltsSheet
          item={selectedExercise}
          onClose={() => setShowAlts(false)}
          onUse={(ex) => replaceExercise(ex)}
        />
      )}
    </>
  );

  if (screen === 'workout' && routine) return (
    <ActiveWorkout
      routine={routine}
      user={user}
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
      lastSession={lastSession}
      onChangeMuscle={() => setScreen('muscle')}
      onStartWorkout={(r) => { setRoutine(r); setScreen('workout'); }}
      onExercise={(item) => { setSelectedExercise(item); setScreen('exercise'); }}
      onRefresh={handleRefresh}
      refreshing={refreshing}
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
  lastTrainedRow: { paddingHorizontal: 20, paddingVertical: 10, alignItems: 'center' },
  lastTrainedText: { fontSize: 12, color: '#5C5C5C' },
});

// ─── ActiveWorkout styles ─────────────────────────────────────────────────────
const aw = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8, gap: 10 },
  progressBarWrap: { flex: 1, height: 4, backgroundColor: BORDER, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: 4, backgroundColor: ACCENT, borderRadius: 2 },
  counter: { fontSize: 12, color: DIM, fontWeight: '600' },
  subHeader: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 6 },
  routineName: { fontSize: 12, color: DIMMER, flex: 1 },
  timer: { fontSize: 13, fontWeight: '700', color: ACCENT },
  body: { padding: 20 },
  nameRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 },
  exName: { fontSize: 20, fontWeight: '800', color: '#fff', flex: 1, paddingRight: 8 },
  reps: { fontSize: 34, fontWeight: '800', color: ACCENT, marginBottom: 2 },
  setOf: { fontSize: 13, color: DIM, marginBottom: 16 },
  weightWrap: { marginBottom: 18 },
  weightRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  weightLabel: { fontSize: 12, color: DIM },
  weightVal: { fontSize: 13, fontWeight: '700', color: '#fff' },
  weightEditRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  weightInput: { width: 72, height: 34, backgroundColor: '#1C1C1C', borderWidth: 1, borderColor: ACCENT, borderRadius: 8, color: '#fff', fontSize: 14, fontWeight: '700', textAlign: 'center', paddingHorizontal: 8 },
  weightUnit: { fontSize: 13, color: DIM },
  setsRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  setCircle: { width: 50, height: 50, borderRadius: 25, backgroundColor: CARD, borderWidth: 2, borderColor: BORDER, justifyContent: 'center', alignItems: 'center' },
  setCircleDone: { backgroundColor: ACCENT, borderColor: ACCENT },
  setCircleNum: { fontSize: 15, fontWeight: '700', color: DIMMER },
  feedbackRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 16, flexWrap: 'wrap' },
  feedbackPrompt: { fontSize: 11, color: DIMMER, marginRight: 2 },
  feedbackBtn: { paddingHorizontal: 11, paddingVertical: 5, borderRadius: 20, backgroundColor: '#1C1C1C', borderWidth: 1, borderColor: BORDER },
  feedbackBtnText: { fontSize: 11, fontWeight: '600' },
  restCard: { backgroundColor: CARD, borderRadius: 16, borderWidth: 1, borderColor: BORDER, padding: 18, alignItems: 'center', gap: 10, marginBottom: 20 },
  skipRestBtn: { borderWidth: 1.5, borderColor: BORDER, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 8 },
  skipRestText: { color: DIM, fontSize: 12, fontWeight: '600' },
  navRow: { flexDirection: 'row', gap: 10 },
  navBtn: { flex: 1, height: 50, borderRadius: 12, backgroundColor: CARD, borderWidth: 1, borderColor: BORDER, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  navBtnDisabled: { opacity: 0.35 },
  navBtnText: { fontSize: 13, color: DIM, fontWeight: '600' },
  nextBtn: { flex: 2, height: 50, borderRadius: 12, backgroundColor: ACCENT, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  nextBtnText: { fontSize: 13, color: '#fff', fontWeight: '600' },
  doneBtn: { flex: 2, height: 50, borderRadius: 12, backgroundColor: '#4CAF50', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  doneBtnText: { fontSize: 13, color: '#fff', fontWeight: '600' },
  // Completion screen
  completeWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 22 },
  trophyCircle: { width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(255,107,0,0.15)', justifyContent: 'center', alignItems: 'center' },
  completeTitle: { fontSize: 26, fontWeight: '800', color: '#fff', textAlign: 'center' },
  completeGrid: { flexDirection: 'row', gap: 10, width: '100%' as any },
  completeStat: { flex: 1, backgroundColor: CARD, borderRadius: 14, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: BORDER },
  completeStatVal: { fontSize: 26, fontWeight: '800', color: ACCENT },
  completeStatLbl: { fontSize: 10, color: DIMMER, marginTop: 4, letterSpacing: 0.4 },
  btnPrimary: { width: '100%' as any, height: 50, borderRadius: 12, backgroundColor: ACCENT, justifyContent: 'center', alignItems: 'center' },
  btnPrimaryText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  btnGhost: { width: '100%' as any, height: 46, borderRadius: 12, borderWidth: 1.5, borderColor: BORDER, justifyContent: 'center', alignItems: 'center' },
  btnGhostText: { color: DIM, fontWeight: '600', fontSize: 14 },
  swapBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: BORDER },
  swapBtnText: { fontSize: 11, fontWeight: '600', color: DIM },
});
