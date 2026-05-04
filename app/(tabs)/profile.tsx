import { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, SafeAreaView, ActivityIndicator } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { getMe, logout } from '../../src/api/auth';
import { updateProfile } from '../../src/api/users';
import type { User } from '../../src/api/auth';

const GOALS = [
  { key: 'weight_loss', label: 'Lose Weight' },
  { key: 'muscle_gain', label: 'Build Muscle' },
  { key: 'maintenance', label: 'Maintenance' },
  { key: 'strength', label: 'Gain Strength' },
  { key: 'endurance', label: 'Improve Endurance' },
];

const LEVELS = [
  { key: 'beginner', label: 'Beginner' },
  { key: 'intermediate', label: 'Intermediate' },
  { key: 'advanced', label: 'Advanced' },
];

export default function ProfileScreen() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useFocusEffect(useCallback(() => {
    getMe().then(u => { setUser(u); setLoading(false); }).catch(() => setLoading(false));
  }, []));

  async function setGoal(goal: string) {
    if (!user) return;
    setSaving(true);
    try {
      const updated = await updateProfile({ goal });
      setUser(updated);
    } catch {}
    setSaving(false);
  }

  async function setLevel(level: string) {
    if (!user) return;
    setSaving(true);
    try {
      const updated = await updateProfile({ level });
      setUser(updated);
    } catch {}
    setSaving(false);
  }

  async function handleLogout() {
    Alert.alert('Sign Out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: async () => {
        await logout();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        router.replace('/(auth)/login' as any);
      }},
    ]);
  }

  if (loading) return (
    <SafeAreaView style={s.root}>
      <ActivityIndicator color="#FF6B00" style={{ marginTop: 60 }} />
    </SafeAreaView>
  );

  const initials = user?.name ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '?';

  return (
    <SafeAreaView style={s.root}>
      <ScrollView>
        <Text style={s.title}>Profile</Text>

        {/* Avatar card */}
        <View style={s.avatarCard}>
          <View style={s.avatar}><Text style={s.avatarText}>{initials}</Text></View>
          <View>
            <Text style={s.userName}>{user?.name}</Text>
            <View style={s.goalBadge}>
              <Text style={s.goalBadgeText}>{GOALS.find(g => g.key === user?.goal)?.label ?? 'No goal set'}</Text>
            </View>
          </View>
        </View>

        {/* Stats */}
        {user?.weight_kg && (
          <View style={s.infoRow}>
            <View style={s.infoItem}>
              <Text style={s.infoVal}>{user.weight_kg} kg</Text>
              <Text style={s.infoLbl}>Weight</Text>
            </View>
            {user.height_cm && (
              <View style={s.infoItem}>
                <Text style={s.infoVal}>{user.height_cm} cm</Text>
                <Text style={s.infoLbl}>Height</Text>
              </View>
            )}
            <View style={s.infoItem}>
              <Text style={s.infoVal}>{user.gym_days_per_week}x</Text>
              <Text style={s.infoLbl}>Per Week</Text>
            </View>
          </View>
        )}

        {/* Goal selector */}
        <Text style={s.sectionLabel}>GOAL</Text>
        <View style={s.optionsList}>
          {GOALS.map(g => (
            <TouchableOpacity
              key={g.key}
              style={[s.optionRow, user?.goal === g.key && s.optionRowActive]}
              onPress={() => setGoal(g.key)}
              disabled={saving}
            >
              <Text style={[s.optionText, user?.goal === g.key && s.optionTextActive]}>{g.label}</Text>
              {user?.goal === g.key && <Text style={{ color: '#FF6B00' }}>✓</Text>}
            </TouchableOpacity>
          ))}
        </View>

        {/* Level selector */}
        <Text style={s.sectionLabel}>EXPERIENCE LEVEL</Text>
        <View style={s.optionsList}>
          {LEVELS.map(l => (
            <TouchableOpacity
              key={l.key}
              style={[s.optionRow, user?.level === l.key && s.optionRowActive]}
              onPress={() => setLevel(l.key)}
              disabled={saving}
            >
              <Text style={[s.optionText, user?.level === l.key && s.optionTextActive]}>{l.label}</Text>
              {user?.level === l.key && <Text style={{ color: '#FF6B00' }}>✓</Text>}
            </TouchableOpacity>
          ))}
        </View>

        {/* Equipment list */}
        {user?.available_equipment && user.available_equipment.length > 0 && (
          <>
            <Text style={s.sectionLabel}>EQUIPMENT</Text>
            <View style={s.equipmentWrap}>
              {user.available_equipment.map(eq => (
                <View key={eq} style={s.eqChip}>
                  <Text style={s.eqChipText}>{eq}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        {/* Account */}
        <Text style={s.sectionLabel}>ACCOUNT</Text>
        <TouchableOpacity style={s.logoutBtn} onPress={handleLogout}>
          <Text style={s.logoutText}>Sign Out</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0A0A0A' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#fff', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20 },
  avatarCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#141414', marginHorizontal: 16, borderRadius: 16, padding: 20, gap: 16, borderWidth: 1, borderColor: '#2A2A2A', marginBottom: 16 },
  avatar: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#FF6B00', justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  userName: { fontSize: 18, fontWeight: 'bold', color: '#fff' },
  goalBadge: { marginTop: 4, backgroundColor: '#1C1C1C', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' },
  goalBadgeText: { color: '#FF9A3C', fontSize: 12, fontWeight: '600' },
  infoRow: { flexDirection: 'row', marginHorizontal: 16, gap: 10, marginBottom: 20 },
  infoItem: { flex: 1, backgroundColor: '#141414', borderRadius: 12, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: '#2A2A2A' },
  infoVal: { fontSize: 17, fontWeight: 'bold', color: '#FF6B00' },
  infoLbl: { fontSize: 11, color: '#5C5C5C', marginTop: 2 },
  sectionLabel: { fontSize: 11, fontWeight: '600', color: '#5C5C5C', letterSpacing: 1, textTransform: 'uppercase', marginHorizontal: 20, marginTop: 20, marginBottom: 8 },
  optionsList: { marginHorizontal: 16, backgroundColor: '#141414', borderRadius: 14, borderWidth: 1, borderColor: '#2A2A2A', overflow: 'hidden' },
  optionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#2A2A2A' },
  optionRowActive: { backgroundColor: '#1C1C1C' },
  optionText: { fontSize: 15, color: '#9E9E9E' },
  optionTextActive: { color: '#fff', fontWeight: '600' },
  equipmentWrap: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, gap: 8 },
  eqChip: { backgroundColor: '#1C1C1C', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: '#2A2A2A' },
  eqChipText: { color: '#9E9E9E', fontSize: 13, textTransform: 'capitalize' },
  logoutBtn: { marginHorizontal: 16, backgroundColor: '#141414', borderRadius: 14, borderWidth: 1, borderColor: '#2A2A2A', padding: 16, alignItems: 'center' },
  logoutText: { color: '#F44336', fontSize: 16, fontWeight: '600' },
});
