import { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, SafeAreaView, RefreshControl } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { getSessions, getStats } from '../../src/api/history';
import type { Stats, Session } from '../../src/api/history';

export default function HistoryScreen() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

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
    <SafeAreaView style={s.root}>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF6B00" />}>
        <Text style={s.title}>History</Text>

        {loading && <ActivityIndicator color="#FF6B00" style={{ marginTop: 40 }} />}

        {stats && (
          <View style={s.statsRow}>
            <View style={s.statCard}>
              <Text style={s.statVal}>{stats.totalSessions}</Text>
              <Text style={s.statLbl}>Sessions</Text>
            </View>
            <View style={s.statCard}>
              <Text style={s.statVal}>🔥 {stats.streak}</Text>
              <Text style={s.statLbl}>Streak</Text>
            </View>
            <View style={s.statCard}>
              <Text style={s.statVal} numberOfLines={1}>{stats.mostTrained ?? '—'}</Text>
              <Text style={s.statLbl}>Top Muscle</Text>
            </View>
          </View>
        )}

        {sessions.length === 0 && !loading && (
          <View style={s.empty}>
            <Text style={{ fontSize: 48, marginBottom: 12 }}>📅</Text>
            <Text style={s.emptyText}>No workouts yet. Time to start! 💪</Text>
          </View>
        )}

        {sessions.map((session) => (
          <View key={session.id} style={s.sessionCard}>
            <View style={s.sessionRow}>
              <Text style={s.sessionDate}>
                {new Date(session.completed_at).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
              </Text>
              {session.duration_minutes && (
                <Text style={s.sessionDuration}>{session.duration_minutes} min</Text>
              )}
            </View>
            <Text style={s.sessionTime}>
              {new Date(session.completed_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </View>
        ))}

        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0A0A0A' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#fff', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20 },
  statsRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 10, marginBottom: 24 },
  statCard: { flex: 1, backgroundColor: '#141414', borderRadius: 14, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: '#2A2A2A' },
  statVal: { fontSize: 20, fontWeight: 'bold', color: '#FF6B00', textAlign: 'center' },
  statLbl: { fontSize: 11, color: '#5C5C5C', marginTop: 4, textAlign: 'center' },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { color: '#5C5C5C', fontSize: 15 },
  sessionCard: { backgroundColor: '#141414', marginHorizontal: 16, marginBottom: 8, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#2A2A2A' },
  sessionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sessionDate: { fontSize: 15, fontWeight: '600', color: '#fff' },
  sessionDuration: { fontSize: 13, color: '#FF6B00', fontWeight: '600' },
  sessionTime: { fontSize: 12, color: '#5C5C5C', marginTop: 4 },
});
