import { useState, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, SafeAreaView, RefreshControl, TouchableOpacity } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import Svg, { Path, Circle, Line, Rect, Polyline } from 'react-native-svg';
import { getSessions, getStats } from '../../src/api/history';
import type { Stats, Session } from '../../src/api/history';

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

const BG = '#0A0A0A';
const CARD = '#141414';
const BORDER = '#2A2A2A';
const ACCENT = '#FF6B00';
const DIM = '#9E9E9E';
const DIMMER = '#5C5C5C';

// ─── Muscle icons ─────────────────────────────────────────────────────────────
function MuscleIcon({ id, color = ACCENT }: { id: string; color?: string }) {
  const p = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none' as const, stroke: color, strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (id) {
    case 'chest':     return <Svg {...p}><Path d="M3 12c0-5 3-8 9-8s9 3 9 8v4a9 9 0 0 1-18 0v-4z" /></Svg>;
    case 'back':      return <Svg {...p}><Path d="M12 3v18M5 7l7 3M19 7l-7 3" /></Svg>;
    case 'shoulders': return <Svg {...p}><Circle cx="12" cy="10" r="3" /><Path d="M3 12h6M15 12h6" /></Svg>;
    case 'arms':      return <Svg {...p}><Rect x="2" y="10" width="3" height="4" rx="1" /><Rect x="19" y="10" width="3" height="4" rx="1" /><Line x1="5" y1="12" x2="19" y2="12" /></Svg>;
    case 'legs':      return <Svg {...p}><Path d="M9 3v9l-3 10M15 3v9l3 10" /></Svg>;
    case 'core':      return <Svg {...p}><Rect x="7" y="4" width="10" height="16" rx="2" /><Line x1="7" y1="10" x2="17" y2="10" /><Line x1="7" y1="15" x2="17" y2="15" /><Line x1="12" y1="4" x2="12" y2="20" /></Svg>;
    case 'glutes':    return <Svg {...p}><Path d="M5 20c0-6 3-10 7-10s7 4 7 10" /><Path d="M5 20c2-3 4-4 7-4s5 1 7 4" /></Svg>;
    case 'cardio':    return <Svg {...p}><Polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></Svg>;
    default:          return <Svg {...p}><Circle cx="12" cy="4" r="2" /><Path d="M12 6v8M9 9l-3 5M15 9l3 5" /></Svg>;
  }
}

// ─── Weekly calendar strip ────────────────────────────────────────────────────
interface WeekStripProps {
  sessions: Session[];
  selectedDay: string | null;
  onDayPress: (key: string | null) => void;
}

function WeekStrip({ sessions, selectedDay, onDayPress }: WeekStripProps) {
  const today = new Date();
  const workoutDates = new Set(
    sessions.map(s => {
      const d = new Date(s.completed_at);
      return dayKey(d);
    })
  );

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6 - i));
    const key = dayKey(d);
    return {
      label: d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 1).toUpperCase(),
      day: d.getDate(),
      key,
      isToday: d.toDateString() === today.toDateString(),
      isSelected: key === selectedDay,
      hasWorkout: workoutDates.has(key),
    };
  });

  return (
    <View style={c.weekStrip}>
      {days.map((d) => (
        <TouchableOpacity
          key={d.key}
          style={c.dayCol}
          onPress={() => onDayPress(d.isSelected ? null : d.key)}
          activeOpacity={0.7}
        >
          <Text style={c.dayLabel}>{d.label}</Text>
          <View style={[c.dayCirlce, d.isToday && c.dayCircleToday, // today's orange fill already signals active state
            d.isSelected && !d.isToday && c.dayCircleSelected]}>
            <Text style={[c.dayNum, d.isToday && c.dayNumToday, d.isSelected && !d.isToday && c.dayNumSelected]}>{d.day}</Text>
          </View>
          <View style={[c.dot, d.hasWorkout && c.dotActive]} />
        </TouchableOpacity>
      ))}
    </View>
  );
}

// ─── Session card ─────────────────────────────────────────────────────────────
function SessionCard({ session, lang }: { session: Session; lang: string }) {
  const [expanded, setExpanded] = useState(false);
  const muscle = session.target_muscle_group ?? 'full_body';
  const exerciseCount = session.completed_exercises?.length ?? 0;
  const locale = lang === 'es' ? 'es-AR' : 'en-US';
  const dateStr = new Date(session.completed_at).toLocaleDateString(locale, {
    weekday: 'long', year: 'numeric', month: '2-digit', day: '2-digit',
  });
  const muscleName = muscle.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

  return (
    <View style={c.sessionCard}>
      <TouchableOpacity
        style={c.sessionRow}
        onPress={() => exerciseCount > 0 && setExpanded(e => !e)}
        activeOpacity={exerciseCount > 0 ? 0.7 : 1}
      >
        <View style={c.sessionIconWrap}>
          <MuscleIcon id={muscle} />
        </View>
        <View style={c.sessionInfo}>
          <Text style={c.sessionMuscle}>{muscleName} Day</Text>
          <Text style={c.sessionDate} numberOfLines={1}>{dateStr}</Text>
        </View>
        <View style={c.sessionRight}>
          {session.duration_minutes ? (
            <Text style={c.sessionDuration}>{session.duration_minutes}m</Text>
          ) : null}
          {exerciseCount > 0 ? (
            <Text style={[c.sessionExCount, { fontSize: 14 }]}>{expanded ? '▲' : '▼'}</Text>
          ) : null}
        </View>
      </TouchableOpacity>

      {expanded && exerciseCount > 0 && (
        <View style={c.exList}>
          {session.completed_exercises!.map((ex, i) => (
            <View key={ex.exercise_id} style={[c.exRow, i === exerciseCount - 1 && c.exRowLast]}>
              <Text style={c.exName} numberOfLines={1}>{ex.name ?? `Exercise ${i + 1}`}</Text>
              <Text style={c.exDetail}>
                {ex.sets ?? '—'}×{ex.reps ?? '—'}{ex.weight_kg ? ` · ${ex.weight_kg}kg` : ''}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

// ─── Main screen ─────────────────────────────────────────────────────────────
export default function HistoryScreen() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [stats, setStats] = useState<Stats | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  async function load() {
    try {
      const [s, sess] = await Promise.all([getStats(), getSessions()]);
      setStats(s);
      setSessions(sess);
    } catch {}
    setLoading(false);
  }

  useFocusEffect(useCallback(() => { load(); }, []));

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  return (
    <SafeAreaView style={c.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={ACCENT} />}
      >
        <Text style={c.title}>{t('history.title')}</Text>

        {loading && <ActivityIndicator color={ACCENT} style={{ marginTop: 40 }} />}

        {/* Weekly strip */}
        {!loading && <WeekStrip sessions={sessions} selectedDay={selectedDay} onDayPress={setSelectedDay} />}

        {/* Stats row */}
        {stats && (
          <View style={c.statsRow}>
            <View style={c.statCard}>
              <Text style={c.statVal}>{stats.totalSessions}</Text>
              <Text style={c.statLbl}>{t('history.total_sessions')}</Text>
            </View>
            <View style={c.statCard}>
              <Text style={c.statVal}>{stats.streak}</Text>
              <Text style={c.statLbl}>{t('history.current_streak')}</Text>
            </View>
            <View style={c.statCard}>
              <Text style={c.statVal} numberOfLines={1}>
                {stats.mostTrained
                  ? stats.mostTrained.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
                  : '—'}
              </Text>
              <Text style={c.statLbl}>{t('history.most_trained')}</Text>
            </View>
          </View>
        )}

        {/* Sessions list */}
        {!loading && sessions.length === 0 && (
          <View style={c.empty}>
            <Text style={c.emptyIcon}>📅</Text>
            <Text style={c.emptyText}>{t('home.no_workouts_yet', 'No workouts yet. Time to start!')}</Text>
          </View>
        )}

        {!loading && selectedDay && (() => {
          const displaySessions = sessions.filter(s => {
            const d = new Date(s.completed_at);
            return dayKey(d) === selectedDay;
          });
          return displaySessions.length === 0 ? (
            <View style={c.empty}>
              <Text style={c.emptyIcon}>📅</Text>
              <Text style={c.emptyText}>{t('history.no_workout_this_day', 'No workout on this day')}</Text>
            </View>
          ) : (
            <View style={c.sectionWrap}>
              <Text style={c.sectionLabel}>{t('history.recent_sessions')}</Text>
              {displaySessions.map(session => (
                <SessionCard key={session.id} session={session} lang={lang} />
              ))}
            </View>
          );
        })()}

        {!loading && !selectedDay && sessions.length > 0 && (
          <View style={c.sectionWrap}>
            <Text style={c.sectionLabel}>{t('history.recent_sessions')}</Text>
            {sessions.map(session => (
              <SessionCard key={session.id} session={session} lang={lang} />
            ))}
          </View>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const c = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  title: { fontSize: 28, fontWeight: '800', color: '#fff', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16 },

  // Week strip
  weekStrip: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 20 },
  dayCol: { alignItems: 'center', gap: 5 },
  dayLabel: { fontSize: 10, color: DIMMER, fontWeight: '600' },
  dayCirlce: { width: 34, height: 34, borderRadius: 17, backgroundColor: CARD, borderWidth: 1, borderColor: BORDER, justifyContent: 'center', alignItems: 'center' },
  dayCircleToday: { backgroundColor: ACCENT, borderColor: ACCENT },
  dayCircleSelected: { borderWidth: 1.5, borderColor: ACCENT },
  dayNum: { fontSize: 12, fontWeight: '600', color: DIM },
  dayNumToday: { color: '#fff' },
  dayNumSelected: { color: ACCENT },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: 'transparent' },
  dotActive: { backgroundColor: ACCENT },

  // Stats
  statsRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 10, marginBottom: 24 },
  statCard: { flex: 1, backgroundColor: CARD, borderRadius: 14, padding: 13, alignItems: 'center', borderWidth: 1, borderColor: BORDER },
  statVal: { fontSize: 20, fontWeight: '800', color: ACCENT, textAlign: 'center' },
  statLbl: { fontSize: 9, color: DIMMER, marginTop: 3, textAlign: 'center', fontWeight: '600', letterSpacing: 0.3, textTransform: 'uppercase', lineHeight: 13 },

  // Sessions
  sectionWrap: { paddingHorizontal: 16 },
  sectionLabel: { fontSize: 11, fontWeight: '600', color: DIMMER, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10 },
  sessionCard: { backgroundColor: CARD, borderRadius: 14, marginBottom: 9, borderWidth: 1, borderColor: BORDER },
  sessionRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  sessionIconWrap: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,107,0,0.12)', justifyContent: 'center', alignItems: 'center' },
  sessionInfo: { flex: 1 },
  sessionMuscle: { fontSize: 14, fontWeight: '600', color: '#fff', marginBottom: 2 },
  sessionDate: { fontSize: 11, color: DIMMER },
  sessionRight: { alignItems: 'flex-end', gap: 2 },
  sessionDuration: { fontSize: 12, color: DIM, fontWeight: '600' },
  sessionExCount: { fontSize: 11, color: DIMMER },
  exList: { paddingHorizontal: 14, paddingBottom: 12, gap: 0 },
  exRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 7, borderTopWidth: 1, borderTopColor: '#1E1E1E' },
  exRowLast: {},
  exName: { flex: 1, fontSize: 13, color: DIM, marginRight: 8 },
  exDetail: { fontSize: 12, color: DIMMER, fontWeight: '600' },

  // Empty
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { color: DIMMER, fontSize: 15 },
});
