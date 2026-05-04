import { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, Image, Modal,
  StyleSheet, ActivityIndicator, Alert, RefreshControl, SafeAreaView,
} from 'react-native';
import { generateRoutine, getAlternatives } from '../../src/api/routines';
import { logSession } from '../../src/api/history';
import { getMe } from '../../src/api/auth';
import type { Routine, RoutineExercise, Exercise } from '../../src/api/routines';

const MUSCLE_GROUPS = [
  { key: 'chest', label: 'Chest', icon: '🏋️' },
  { key: 'back', label: 'Back', icon: '🔙' },
  { key: 'shoulders', label: 'Shoulders', icon: '💪' },
  { key: 'arms', label: 'Arms', icon: '🦾' },
  { key: 'legs', label: 'Legs', icon: '🦵' },
  { key: 'core', label: 'Core', icon: '⚡' },
  { key: 'push_day', label: 'Push Day', icon: '🚀' },
  { key: 'pull_day', label: 'Pull Day', icon: '🎯' },
  { key: 'chest_biceps', label: 'Chest + Biceps', icon: '💥' },
  { key: 'back_triceps', label: 'Back + Triceps', icon: '🔥' },
  { key: 'shoulder_trapezius', label: 'Shoulder + Trap', icon: '🏔️' },
  { key: 'glutes', label: 'Glutes', icon: '🍑' },
];

export default function HomeScreen() {
  const [userName, setUserName] = useState('');
  const [routine, setRoutine] = useState<Routine | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedMuscle, setSelectedMuscle] = useState('chest');
  const [showMuscleModal, setShowMuscleModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<RoutineExercise | null>(null);
  const [alternatives, setAlternatives] = useState<Exercise[]>([]);
  const [loadingAlts, setLoadingAlts] = useState(false);
  const [sessionSaved, setSessionSaved] = useState(false);
  const [completedExercises, setCompletedExercises] = useState<Set<string>>(new Set());
  const [savingSession, setSavingSession] = useState(false);
  const [sessionStart] = useState(Date.now());

  useEffect(() => {
    getMe().then(u => setUserName(u.name)).catch(() => {});
  }, []);

  async function generate(muscle = selectedMuscle) {
    setLoading(true);
    setSessionSaved(false);
    setCompletedExercises(new Set());
    try {
      const r = await generateRoutine(muscle);
      setRoutine(r);
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to generate routine');
    } finally {
      setLoading(false);
    }
  }

  async function onRefresh() {
    setRefreshing(true);
    await generate();
    setRefreshing(false);
  }

  function openDetail(ex: RoutineExercise) {
    setSelectedExercise(ex);
    setAlternatives([]);
    setShowDetailModal(true);
  }

  async function loadAlternatives(exerciseId: string) {
    setLoadingAlts(true);
    try {
      const alts = await getAlternatives(exerciseId);
      setAlternatives(alts);
    } catch {}
    setLoadingAlts(false);
  }

  function toggleDone(exerciseId: string) {
    setCompletedExercises(prev => {
      const next = new Set(prev);
      next.has(exerciseId) ? next.delete(exerciseId) : next.add(exerciseId);
      return next;
    });
  }

  async function saveSession() {
    if (!routine) return;
    setSavingSession(true);
    try {
      const durationMs = Date.now() - sessionStart;
      await logSession({
        routineId: routine.id,
        durationMinutes: Math.max(1, Math.round(durationMs / 60000)),
        completedExercises: routine.exercises.map(e => ({ exercise_id: e.exercise.id })),
      });
      setSessionSaved(true);
      Alert.alert('✅ Saved!', `${routine.name} logged.`);
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSavingSession(false);
    }
  }

  const muscleLabel = MUSCLE_GROUPS.find(m => m.key === selectedMuscle)?.label ?? selectedMuscle;
  const muscleIcon = MUSCLE_GROUPS.find(m => m.key === selectedMuscle)?.icon ?? '🏋️';

  return (
    <SafeAreaView style={s.root}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF6B00" />}
      >
        {/* Header */}
        <View style={s.header}>
          <Text style={s.greeting}>Hey {userName || 'there'} 👋</Text>
          <Text style={s.date}>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</Text>
        </View>

        {/* Muscle chip + Generate */}
        <View style={s.actionRow}>
          <TouchableOpacity style={s.muscleChip} onPress={() => setShowMuscleModal(true)}>
            <Text style={s.muscleChipText}>{muscleIcon} {muscleLabel} ▾</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.generateBtn} onPress={() => generate()} disabled={loading}>
            {loading
              ? <ActivityIndicator color="#fff" size="small" />
              : <Text style={s.generateBtnText}>⚡ Generate</Text>
            }
          </TouchableOpacity>
        </View>

        {/* Routine */}
        {routine && (
          <View style={s.routineSection}>
            <View style={s.routineHeader}>
              <View style={{ flex: 1 }}>
                <Text style={s.routineName}>{routine.name}</Text>
                <Text style={s.routineMeta}>{routine.exercises.length} exercises · ~{routine.estimated_duration_minutes} min</Text>
              </View>
              {!sessionSaved
                ? <TouchableOpacity style={s.saveBtn} onPress={saveSession} disabled={savingSession}>
                    {savingSession ? <ActivityIndicator color="#fff" size="small" /> : <Text style={s.saveBtnText}>Save</Text>}
                  </TouchableOpacity>
                : <Text style={s.savedBadge}>✅ Saved</Text>
              }
            </View>

            {routine.exercises.map((ex) => (
              <TouchableOpacity
                key={ex.exercise.id}
                style={[s.exCard, completedExercises.has(ex.exercise.id) && s.exCardDone]}
                onPress={() => openDetail(ex)}
                activeOpacity={0.75}
              >
                <View style={s.exRow}>
                  <Text style={s.exOrder}>{ex.order}</Text>
                  {ex.exercise.gif_url
                    ? <Image source={{ uri: ex.exercise.gif_url }} style={s.exGif} />
                    : <View style={[s.exGif, s.exGifFallback]}><Text style={{ fontSize: 28 }}>💪</Text></View>
                  }
                  <View style={s.exInfo}>
                    <Text style={s.exName} numberOfLines={2}>{ex.exercise.name}</Text>
                    <Text style={s.exMeta}>{ex.sets} sets × {ex.reps} · {ex.rest_seconds}s rest</Text>
                    {ex.suggested_weight_kg !== null && (
                      <Text style={s.exWeight}>🏋️ {ex.suggested_weight_kg} kg</Text>
                    )}
                    <Text style={s.exMuscle}>{ex.exercise.target_muscle}</Text>
                  </View>
                  <TouchableOpacity
                    style={[s.doneBtn, completedExercises.has(ex.exercise.id) && s.doneBtnActive]}
                    onPress={e => { e.stopPropagation(); toggleDone(ex.exercise.id); }}
                  >
                    <Text style={{ color: '#fff', fontSize: 18 }}>{completedExercises.has(ex.exercise.id) ? '✓' : '○'}</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {!routine && !loading && (
          <View style={s.empty}>
            <Text style={{ fontSize: 64, marginBottom: 16 }}>🏋️</Text>
            <Text style={s.emptyText}>Tap Generate to start your workout</Text>
          </View>
        )}
      </ScrollView>

      {/* Muscle selector bottom sheet */}
      <Modal visible={showMuscleModal} transparent animationType="slide">
        <TouchableOpacity style={s.backdrop} activeOpacity={1} onPress={() => setShowMuscleModal(false)} />
        <View style={s.sheet}>
          <View style={s.sheetHandle} />
          <Text style={s.sheetTitle}>Select Muscle Group</Text>
          <ScrollView contentContainerStyle={s.muscleGrid}>
            {MUSCLE_GROUPS.map((m) => (
              <TouchableOpacity
                key={m.key}
                style={[s.muscleCard, selectedMuscle === m.key && s.muscleCardActive]}
                onPress={() => { setSelectedMuscle(m.key); setShowMuscleModal(false); generate(m.key); }}
              >
                <Text style={{ fontSize: 26, marginBottom: 4 }}>{m.icon}</Text>
                <Text style={[s.muscleCardLabel, selectedMuscle === m.key && { color: '#FF6B00' }]}>{m.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>

      {/* Exercise detail full-screen modal */}
      <Modal visible={showDetailModal} animationType="slide">
        <SafeAreaView style={s.root}>
          <View style={s.detailHeader}>
            <TouchableOpacity onPress={() => setShowDetailModal(false)} style={s.backBtn}>
              <Text style={s.backBtnText}>← Back</Text>
            </TouchableOpacity>
          </View>
          {selectedExercise && (
            <ScrollView>
              {selectedExercise.exercise.gif_url
                ? <Image source={{ uri: selectedExercise.exercise.gif_url }} style={s.detailGif} resizeMode="contain" />
                : <View style={[s.detailGif, { justifyContent: 'center', alignItems: 'center' }]}><Text style={{ fontSize: 72 }}>💪</Text></View>
              }
              <View style={s.detailContent}>
                <Text style={s.detailName}>{selectedExercise.exercise.name}</Text>

                {/* Badges */}
                <View style={s.badgeRow}>
                  {[selectedExercise.exercise.body_part, selectedExercise.exercise.equipment, selectedExercise.exercise.level].filter(Boolean).map((b, i) => (
                    <View key={i} style={s.badge}><Text style={s.badgeText}>{b}</Text></View>
                  ))}
                </View>

                {/* Stats */}
                <View style={s.statsRow}>
                  {[
                    { val: String(selectedExercise.sets), lbl: 'SETS' },
                    { val: selectedExercise.reps, lbl: 'REPS' },
                    { val: `${selectedExercise.rest_seconds}s`, lbl: 'REST' },
                    ...(selectedExercise.suggested_weight_kg !== null ? [{ val: `${selectedExercise.suggested_weight_kg}kg`, lbl: 'SUGGESTED' }] : []),
                  ].map(({ val, lbl }) => (
                    <View key={lbl} style={s.statBox}>
                      <Text style={s.statVal}>{val}</Text>
                      <Text style={s.statLbl}>{lbl}</Text>
                    </View>
                  ))}
                </View>

                {/* Instructions */}
                {(selectedExercise.exercise.instructions ?? []).length > 0 && (
                  <>
                    <Text style={s.sectionLabel}>INSTRUCTIONS</Text>
                    {selectedExercise.exercise.instructions!.map((step, i) => (
                      <Text key={i} style={s.step}><Text style={{ color: '#FF6B00', fontWeight: '700' }}>{i + 1}. </Text>{step}</Text>
                    ))}
                  </>
                )}

                {/* Alternatives button */}
                <TouchableOpacity style={s.altBtn} onPress={() => loadAlternatives(selectedExercise.exercise.id)} disabled={loadingAlts}>
                  {loadingAlts ? <ActivityIndicator color="#FF6B00" /> : <Text style={s.altBtnText}>🔄 Find Alternatives</Text>}
                </TouchableOpacity>

                {alternatives.map((alt) => (
                  <View key={alt.id} style={s.altCard}>
                    {alt.gif_url
                      ? <Image source={{ uri: alt.gif_url }} style={s.altGif} />
                      : <View style={[s.altGif, { backgroundColor: '#1C1C1C', justifyContent: 'center', alignItems: 'center' }]}><Text>💪</Text></View>
                    }
                    <View style={{ flex: 1 }}>
                      <Text style={s.altName}>{alt.name}</Text>
                      <Text style={s.altMeta}>{alt.equipment} · {alt.target_muscle}</Text>
                    </View>
                  </View>
                ))}

                <View style={{ height: 40 }} />
              </View>
            </ScrollView>
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0A0A0A' },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 4 },
  greeting: { fontSize: 26, fontWeight: 'bold', color: '#fff' },
  date: { fontSize: 13, color: '#9E9E9E', marginTop: 2 },
  actionRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginTop: 16, marginBottom: 16, gap: 10 },
  muscleChip: { flex: 1, backgroundColor: '#141414', borderWidth: 1.5, borderColor: '#FF6B00', borderRadius: 12, height: 48, justifyContent: 'center', alignItems: 'center' },
  muscleChipText: { color: '#FF6B00', fontWeight: '700', fontSize: 14 },
  generateBtn: { backgroundColor: '#FF6B00', borderRadius: 12, height: 48, paddingHorizontal: 18, justifyContent: 'center', alignItems: 'center' },
  generateBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  routineSection: { paddingHorizontal: 16, paddingBottom: 24 },
  routineHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  routineName: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  routineMeta: { fontSize: 13, color: '#9E9E9E', marginTop: 2 },
  saveBtn: { backgroundColor: '#FF6B00', paddingHorizontal: 16, paddingVertical: 9, borderRadius: 10 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  savedBadge: { color: '#4CAF50', fontWeight: '700' },
  exCard: { backgroundColor: '#141414', borderRadius: 16, marginBottom: 10, borderWidth: 1, borderColor: '#2A2A2A' },
  exCardDone: { borderColor: '#4CAF50' },
  exRow: { flexDirection: 'row', alignItems: 'center', padding: 12 },
  exOrder: { width: 22, fontSize: 16, fontWeight: 'bold', color: '#5C5C5C', marginRight: 8 },
  exGif: { width: 72, height: 72, borderRadius: 10, marginRight: 12 },
  exGifFallback: { backgroundColor: '#1C1C1C', justifyContent: 'center', alignItems: 'center' },
  exInfo: { flex: 1 },
  exName: { fontSize: 14, fontWeight: '700', color: '#fff', marginBottom: 3 },
  exMeta: { fontSize: 13, color: '#9E9E9E' },
  exWeight: { fontSize: 12, color: '#FF9A3C', marginTop: 2 },
  exMuscle: { fontSize: 11, color: '#5C5C5C', marginTop: 1, textTransform: 'capitalize' },
  doneBtn: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: '#2A2A2A', justifyContent: 'center', alignItems: 'center', marginLeft: 6 },
  doneBtnActive: { backgroundColor: '#4CAF50', borderColor: '#4CAF50' },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyText: { color: '#5C5C5C', fontSize: 15, textAlign: 'center' },
  // Bottom sheet
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { backgroundColor: '#141414', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '75%', paddingBottom: 30 },
  sheetHandle: { width: 40, height: 4, backgroundColor: '#2A2A2A', borderRadius: 2, alignSelf: 'center', marginTop: 12, marginBottom: 12 },
  sheetTitle: { fontSize: 17, fontWeight: 'bold', color: '#fff', textAlign: 'center', marginBottom: 12 },
  muscleGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, paddingBottom: 20 },
  muscleCard: { width: '44%', margin: '3%', backgroundColor: '#1C1C1C', borderRadius: 14, borderWidth: 1, borderColor: '#2A2A2A', padding: 14, alignItems: 'center' },
  muscleCardActive: { borderColor: '#FF6B00' },
  muscleCardLabel: { color: '#9E9E9E', fontSize: 13, fontWeight: '600', textAlign: 'center' },
  // Detail screen
  detailHeader: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 },
  backBtn: { paddingVertical: 8 },
  backBtnText: { color: '#FF6B00', fontSize: 16, fontWeight: '600' },
  detailGif: { width: '100%', height: 260, backgroundColor: '#141414' },
  detailContent: { padding: 20 },
  detailName: { fontSize: 24, fontWeight: 'bold', color: '#fff', marginBottom: 12 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 },
  badge: { backgroundColor: '#1C1C1C', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 },
  badgeText: { color: '#9E9E9E', fontSize: 12, textTransform: 'capitalize' },
  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 22 },
  statBox: { flex: 1, backgroundColor: '#141414', borderRadius: 12, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: '#2A2A2A' },
  statVal: { fontSize: 18, fontWeight: 'bold', color: '#FF6B00' },
  statLbl: { fontSize: 9, color: '#5C5C5C', letterSpacing: 0.8, marginTop: 2 },
  sectionLabel: { fontSize: 11, fontWeight: '600', color: '#5C5C5C', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10 },
  step: { fontSize: 14, color: '#9E9E9E', lineHeight: 22, marginBottom: 8 },
  altBtn: { borderWidth: 1.5, borderColor: '#FF6B00', borderRadius: 12, height: 48, justifyContent: 'center', alignItems: 'center', marginTop: 20, marginBottom: 14 },
  altBtnText: { color: '#FF6B00', fontWeight: '600', fontSize: 15 },
  altCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#141414', borderRadius: 12, padding: 10, marginBottom: 8, gap: 12 },
  altGif: { width: 60, height: 60, borderRadius: 8 },
  altName: { fontSize: 14, fontWeight: '600', color: '#fff' },
  altMeta: { fontSize: 12, color: '#9E9E9E', marginTop: 2, textTransform: 'capitalize' },
});
