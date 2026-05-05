import { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Alert, SafeAreaView, ActivityIndicator, Switch,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import i18next from 'i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getMe, logout } from '../../src/api/auth';
import { updateProfile } from '../../src/api/users';
import { getStats } from '../../src/api/history';
import { useAuthState } from '../../src/store/authState';
import type { User } from '../../src/api/auth';
import type { Stats } from '../../src/api/history';

const BG = '#0A0A0A';
const CARD = '#141414';
const BORDER = '#2A2A2A';
const ACCENT = '#FF6B00';
const DIM = '#9E9E9E';
const DIMMER = '#5C5C5C';
const NOTIF_KEY = '@gymai_notifications';
const LANG_KEY = '@gymai_language';

const EQUIPMENT_LIST = [
  { id: 'barbell', label: 'Barbell' },
  { id: 'dumbbell', label: 'Dumbbell' },
  { id: 'cable', label: 'Cable' },
  { id: 'machine', label: 'Machine' },
  { id: 'kettlebell', label: 'Kettlebell' },
  { id: 'resistance_band', label: 'Resistance Band' },
  { id: 'foam_roller', label: 'Foam Roller' },
  { id: 'body weight', label: 'Body Weight Only' },
];

// ─── Row helper ───────────────────────────────────────────────────────────────
function SettingRow({
  label, value, danger, onPress, last,
}: { label: string; value?: string; danger?: boolean; onPress?: () => void; last?: boolean }) {
  const Inner = (
    <View style={[p.row, last && p.rowLast]}>
      <Text style={[p.rowLabel, danger && p.rowLabelDanger]}>{label}</Text>
      {value ? (
        <View style={p.rowRight}>
          <Text style={p.rowValue}>{value}</Text>
          <Text style={p.rowChevron}>›</Text>
        </View>
      ) : null}
    </View>
  );
  if (onPress) return <TouchableOpacity onPress={onPress}>{Inner}</TouchableOpacity>;
  return Inner;
}

// ─── Language toggle ──────────────────────────────────────────────────────────
function LangToggle({ lang, onChangeLang }: { lang: string; onChangeLang: (l: string) => void }) {
  const { t } = useTranslation();
  return (
    <View style={[p.row, p.rowLast]}>
      <Text style={p.rowLabel}>{t('profile.language_label')}</Text>
      <View style={p.langRow}>
        {(['en', 'es'] as const).map(l => (
          <TouchableOpacity
            key={l}
            style={[p.langBtn, lang === l && p.langBtnActive]}
            onPress={() => onChangeLang(l)}
          >
            <Text style={[p.langBtnText, lang === l && p.langBtnTextActive]}>
              {l === 'en' ? 'English' : 'Español'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

// ─── Main screen ─────────────────────────────────────────────────────────────
export default function ProfileScreen() {
  const { setAuthed } = useAuthState();
  const { t, i18n } = useTranslation();
  const lang = i18n.language;

  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const [eqDraft, setEqDraft] = useState<string[]>([]);

  useFocusEffect(useCallback(() => {
    (async () => {
      try {
        const [me, st, notifStr] = await Promise.all([
          getMe(),
          getStats(),
          AsyncStorage.getItem(NOTIF_KEY),
        ]);
        setUser(me);
        setEqDraft(me.available_equipment ?? []);
        setStats(st);
        if (notifStr !== null) setNotifications(notifStr === 'true');
      } catch {}
      setLoading(false);
    })();
  }, []));

  async function handleUpdateGoal(goal: string) {
    if (!user || saving) return;
    setSaving(true);
    try { setUser(await updateProfile({ goal })); } catch {}
    setSaving(false);
  }

  async function handleUpdateDays(days: number) {
    if (!user || saving) return;
    setSaving(true);
    try { setUser(await updateProfile({ gym_days_per_week: days })); } catch {}
    setSaving(false);
  }

  function toggleEq(id: string) {
    if (id === 'body weight') {
      setEqDraft(prev => prev.includes('body weight') ? [] : ['body weight']);
    } else {
      setEqDraft(prev => {
        const filtered = prev.filter(x => x !== 'body weight');
        return filtered.includes(id) ? filtered.filter(x => x !== id) : [...filtered, id];
      });
    }
  }

  async function handleSaveEquipment() {
    if (!user || saving) return;
    setSaving(true);
    try {
      const updated = await updateProfile({ available_equipment: eqDraft });
      setUser(updated);
      setEqDraft(updated.available_equipment ?? []);
    } catch {}
    setSaving(false);
  }

  async function handleUpdateLevel(level: string) {
    if (!user || saving) return;
    setSaving(true);
    try { setUser(await updateProfile({ level })); } catch {}
    setSaving(false);
  }

  async function handleToggleNotifications(val: boolean) {
    setNotifications(val);
    await AsyncStorage.setItem(NOTIF_KEY, String(val));
  }

  async function handleChangeLang(l: string) {
    await i18next.changeLanguage(l);
    await AsyncStorage.setItem(LANG_KEY, l);
    try { await updateProfile({ preferred_language: l }); } catch {}
  }

  async function handleToggleUnits(unit: 'kg' | 'lbs') {
    if (!user || saving) return;
    const heightUnit = unit === 'kg' ? 'cm' : 'ft';
    setSaving(true);
    try {
      setUser(await updateProfile({ weight_unit: unit, height_unit: heightUnit }));
    } catch {}
    setSaving(false);
  }

  async function handleLogout() {
    Alert.alert(t('profile.sign_out'), t('common.are_you_sure', 'Are you sure?'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('profile.sign_out'), style: 'destructive', onPress: async () => {
          await logout();
          setAuthed(false);
        },
      },
    ]);
  }

  if (loading) return (
    <SafeAreaView style={p.root}>
      <ActivityIndicator color={ACCENT} style={{ marginTop: 60 }} />
    </SafeAreaView>
  );

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  const goalLabel = user?.goal
    ? t(`goals.${user.goal}`, user.goal.replace(/_/g, ' '))
    : '—';

  const levelLabel = user?.level
    ? t(`levels.${user.level}`, user.level)
    : '—';

  const totalTimeHours = stats?.totalTime
    ? `${Math.round(stats.totalTime / 60)}h`
    : '0h';

  const favMuscle = stats?.mostTrained
    ? stats.mostTrained.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
    : '—';

  const GOALS = [
    { key: 'weight_loss', label: t('goals.weight_loss') },
    { key: 'muscle_gain', label: t('goals.muscle_gain') },
    { key: 'maintenance', label: t('goals.maintenance') },
    { key: 'strength', label: t('goals.strength') },
    { key: 'endurance', label: t('goals.endurance') },
  ];

  const LEVELS = [
    { key: 'beginner', label: t('levels.beginner') },
    { key: 'intermediate', label: t('levels.intermediate') },
    { key: 'advanced', label: t('levels.advanced') },
  ];

  return (
    <SafeAreaView style={p.root}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={p.title}>{t('profile.title')}</Text>

        {/* ── Avatar card ── */}
        <View style={p.avatarCard}>
          <LinearGradient
            colors={['#FF6B00', '#FF9A3C']}
            style={p.avatar}
          >
            <Text style={p.avatarText}>{initials}</Text>
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <Text style={p.userName}>{user?.name}</Text>
            <View style={p.goalBadge}>
              <Text style={p.goalBadgeText}>{goalLabel}</Text>
            </View>
          </View>
        </View>

        {/* ── Physical stats ── */}
        {(user?.weight_kg || user?.height_cm || user?.level) && (
          <View style={p.physRow}>
            {user?.weight_kg ? (
              <View style={p.physCard}>
                <Text style={p.physVal}>{user.weight_kg}{user.weight_unit ?? 'kg'}</Text>
                <Text style={p.physLbl}>{t('onboarding.weight_label')}</Text>
              </View>
            ) : null}
            {user?.height_cm ? (
              <View style={p.physCard}>
                <Text style={p.physVal}>{user.height_cm}{user.height_unit ?? 'cm'}</Text>
                <Text style={p.physLbl}>{t('onboarding.height_label')}</Text>
              </View>
            ) : null}
            {user?.level ? (
              <View style={p.physCard}>
                <Text style={p.physVal}>{levelLabel}</Text>
                <Text style={p.physLbl}>{t('profile.level_label')}</Text>
              </View>
            ) : null}
            {user?.gym_days_per_week ? (
              <View style={p.physCard}>
                <Text style={p.physVal}>{user.gym_days_per_week}d</Text>
                <Text style={p.physLbl}>{t('profile.gym_days_label', 'Days/wk')}</Text>
              </View>
            ) : null}
          </View>
        )}

        {/* ── My Stats ── */}
        <Text style={p.sectionLabel}>{t('profile.my_stats')}</Text>
        <View style={p.statsGrid}>
          {[
            [t('profile.total_workouts'), String(stats?.totalSessions ?? 0)],
            [t('profile.total_time'), totalTimeHours],
            [t('profile.favorite_muscle'), favMuscle],
            [t('profile.longest_streak'), `${stats?.longestStreak ?? 0}`],
          ].map(([label, val]) => (
            <View key={label} style={p.statTile}>
              <Text style={p.statTileVal} numberOfLines={1}>{val}</Text>
              <Text style={p.statTileLbl} numberOfLines={2}>{label}</Text>
            </View>
          ))}
        </View>

        {/* ── Training Settings ── */}
        <Text style={p.sectionLabel}>{t('profile.training_settings')}</Text>
        <View style={p.card}>
          {GOALS.map((g, i) => (
            <TouchableOpacity
              key={g.key}
              style={[p.row, i === GOALS.length - 1 && p.rowLast, user?.goal === g.key && p.rowActive]}
              onPress={() => handleUpdateGoal(g.key)}
              disabled={saving}
            >
              <Text style={[p.rowLabel, user?.goal === g.key && p.rowLabelActive]}>{g.label}</Text>
              {user?.goal === g.key && <Text style={p.checkmark}>✓</Text>}
            </TouchableOpacity>
          ))}
        </View>

        <View style={[p.card, { marginTop: 10 }]}>
          {LEVELS.map((l, i) => (
            <TouchableOpacity
              key={l.key}
              style={[p.row, i === LEVELS.length - 1 && p.rowLast, user?.level === l.key && p.rowActive]}
              onPress={() => handleUpdateLevel(l.key)}
              disabled={saving}
            >
              <Text style={[p.rowLabel, user?.level === l.key && p.rowLabelActive]}>{l.label}</Text>
              {user?.level === l.key && <Text style={p.checkmark}>✓</Text>}
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Gym Days ── */}
        <View style={[p.card, { marginTop: 10 }]}>
          <View style={[p.row, p.rowLast]}>
            <Text style={p.rowLabel}>{t('profile.gym_days_label', 'Days / Week')}</Text>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {[2, 3, 4, 5, 6].map(d => (
                <TouchableOpacity
                  key={d}
                  style={[p.dayBtn, user?.gym_days_per_week === d && p.dayBtnActive]}
                  onPress={() => handleUpdateDays(d)}
                  disabled={saving}
                >
                  <Text style={[p.dayBtnText, user?.gym_days_per_week === d && p.dayBtnTextActive]}>
                    {d}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Equipment */}
        <View style={[p.card, { marginTop: 10 }]}>
          <View style={p.equipHeader}>
            <Text style={p.rowLabel}>{t('profile.equipment_label', 'Equipment')}</Text>
          </View>
          <View style={p.equipGrid}>
            {EQUIPMENT_LIST.map(({ id, label }) => {
              const active = eqDraft.includes(id);
              return (
                <TouchableOpacity
                  key={id}
                  style={[p.equipChip, active && p.equipChipActive]}
                  onPress={() => toggleEq(id)}
                  disabled={saving}
                >
                  <Text style={[p.equipChipText, active && p.equipChipTextActive]}>{label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {JSON.stringify([...eqDraft].sort()) !== JSON.stringify([...(user?.available_equipment ?? [])].sort()) && (
            <TouchableOpacity style={p.equipSaveBtn} onPress={handleSaveEquipment} disabled={saving}>
              <Text style={p.equipSaveBtnText}>{t('common.save', 'Save')}</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* ── Preferences ── */}
        <Text style={p.sectionLabel}>{t('profile.preferences')}</Text>
        <View style={p.card}>
          <LangToggle lang={lang} onChangeLang={handleChangeLang} />
        </View>
        <View style={[p.card, { marginTop: 10 }]}>
          <View style={[p.row, p.rowLast]}>
            <Text style={p.rowLabel}>{t('profile.notifications_label')}</Text>
            <Switch
              value={notifications}
              onValueChange={handleToggleNotifications}
              trackColor={{ false: BORDER, true: 'rgba(255,107,0,0.5)' }}
              thumbColor={notifications ? ACCENT : DIM}
            />
          </View>
        </View>
        <View style={[p.card, { marginTop: 10 }]}>
          <View style={[p.row, p.rowLast]}>
            <Text style={p.rowLabel}>{t('profile.units_label', 'Units')}</Text>
            <View style={p.langRow}>
              {(['kg', 'lbs'] as const).map(u => (
                <TouchableOpacity
                  key={u}
                  style={[p.langBtn, (user?.weight_unit ?? 'kg') === u && p.langBtnActive]}
                  onPress={() => handleToggleUnits(u)}
                  disabled={saving}
                >
                  <Text style={[p.langBtnText, (user?.weight_unit ?? 'kg') === u && p.langBtnTextActive]}>
                    {u === 'kg' ? 'kg / cm' : 'lbs / ft'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
        <View style={[p.card, { marginTop: 10 }]}>
          <SettingRow label={t('profile.rest_time_label', 'Rest Time')} value="60s" last />
        </View>

        {/* ── Account ── */}
        <Text style={p.sectionLabel}>{t('profile.account')}</Text>
        <View style={p.card}>
          {user?.email ? (
            <SettingRow label={user.email} />
          ) : null}
          <SettingRow
            label={t('profile.sign_out')}
            danger
            onPress={handleLogout}
            last
          />
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const p = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  title: { fontSize: 28, fontWeight: '800', color: '#fff', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16 },

  // Avatar
  avatarCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: CARD, marginHorizontal: 16, borderRadius: 16, padding: 18, gap: 14, borderWidth: 1, borderColor: BORDER, marginBottom: 14 },
  avatar: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 20, fontWeight: '800', color: '#fff' },
  userName: { fontSize: 17, fontWeight: '700', color: '#fff', marginBottom: 4 },
  goalBadge: { backgroundColor: 'rgba(255,107,0,0.15)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' },
  goalBadgeText: { color: ACCENT, fontSize: 12, fontWeight: '600' },

  // Physical stats
  physRow: { flexDirection: 'row', marginHorizontal: 16, gap: 10, marginBottom: 4 },
  physCard: { flex: 1, backgroundColor: CARD, borderRadius: 12, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: BORDER },
  physVal: { fontSize: 16, fontWeight: '700', color: ACCENT },
  physLbl: { fontSize: 10, color: DIMMER, marginTop: 2 },

  // Section label
  sectionLabel: { fontSize: 11, fontWeight: '600', color: DIMMER, letterSpacing: 1, textTransform: 'uppercase', marginHorizontal: 20, marginTop: 20, marginBottom: 8 },

  // My stats grid
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: 16, gap: 10, marginBottom: 4 },
  statTile: { width: '47%', backgroundColor: CARD, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: BORDER },
  statTileVal: { fontSize: 20, fontWeight: '800', color: ACCENT, marginBottom: 4 },
  statTileLbl: { fontSize: 11, color: DIMMER, lineHeight: 15 },

  // Card + rows
  card: { marginHorizontal: 16, backgroundColor: CARD, borderRadius: 14, borderWidth: 1, borderColor: BORDER, overflow: 'hidden' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: BORDER },
  rowLast: { borderBottomWidth: 0 },
  rowActive: { backgroundColor: '#1C1C1C' },
  rowLabel: { fontSize: 15, color: DIM },
  rowLabelActive: { color: '#fff', fontWeight: '600' },
  rowLabelDanger: { color: '#F44336', fontWeight: '600' },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowValue: { fontSize: 13, color: DIM },
  rowChevron: { fontSize: 18, color: DIMMER },
  checkmark: { color: ACCENT, fontSize: 16 },

  // Gym days buttons
  dayBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#2A2A2A', justifyContent: 'center', alignItems: 'center' },
  dayBtnActive: { backgroundColor: ACCENT },
  dayBtnText: { fontSize: 13, fontWeight: '600', color: DIM },
  dayBtnTextActive: { color: '#fff' },

  // Equipment chips
  equipHeader: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 },
  equipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 14, paddingBottom: 12 },
  equipChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, backgroundColor: '#2A2A2A', borderWidth: 1, borderColor: '#2A2A2A' },
  equipChipActive: { backgroundColor: 'rgba(255,107,0,0.15)', borderColor: ACCENT },
  equipChipText: { fontSize: 13, color: DIM, fontWeight: '500' },
  equipChipTextActive: { color: ACCENT, fontWeight: '600' },
  equipSaveBtn: { marginHorizontal: 14, marginBottom: 12, backgroundColor: ACCENT, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  equipSaveBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  // Language toggle
  langRow: { flexDirection: 'row', gap: 8 },
  langBtn: { flex: 1, height: 34, borderRadius: 10, backgroundColor: '#2A2A2A', justifyContent: 'center', alignItems: 'center' },
  langBtnActive: { backgroundColor: ACCENT },
  langBtnText: { fontSize: 12, fontWeight: '600', color: DIM },
  langBtnTextActive: { color: '#fff' },
});
