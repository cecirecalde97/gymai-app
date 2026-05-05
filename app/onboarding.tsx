import { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import i18next from 'i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { updateProfile } from '../src/api/users';
import { useOnboardingState } from '../src/store/onboardingState';

// ─── Simple icon components (no react-native-svg dependency) ─────────────────

function BarbellIcon() {
  return (
    <View style={icon.wrap}>
      <View style={[icon.bar, { width: 32, height: 4 }]} />
      <View style={[icon.plate, { left: -4 }]} />
      <View style={[icon.plate, { right: -4 }]} />
    </View>
  );
}

function DumbbellIcon() {
  return (
    <View style={icon.wrap}>
      <View style={[icon.bar, { width: 24, height: 3 }]} />
      <View style={[icon.smallPlate, { left: 0 }]} />
      <View style={[icon.smallPlate, { right: 0 }]} />
    </View>
  );
}

function CableIcon() {
  return (
    <View style={icon.wrap}>
      <View style={[icon.bar, { width: 4, height: 20, borderRadius: 2 }]} />
      <View style={[icon.bar, { width: 16, height: 3, position: 'absolute', bottom: 0 }]} />
    </View>
  );
}

function MachineIcon() {
  return (
    <View style={icon.wrap}>
      <View style={{ width: 24, height: 24, borderWidth: 2, borderColor: '#FF6B00', borderRadius: 4 }} />
      <View style={[icon.bar, { width: 12, height: 3, position: 'absolute' }]} />
    </View>
  );
}

function KettlebellIcon() {
  return (
    <View style={icon.wrap}>
      <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#FF6B00', marginTop: 6 }} />
      <View style={{ width: 10, height: 6, borderTopLeftRadius: 5, borderTopRightRadius: 5, borderWidth: 2, borderColor: '#FF6B00', borderBottomWidth: 0, marginTop: -3 }} />
    </View>
  );
}

function BandIcon() {
  return (
    <View style={icon.wrap}>
      <View style={{ width: 28, height: 10, borderRadius: 5, borderWidth: 2, borderColor: '#FF6B00' }} />
    </View>
  );
}

function FoamRollerIcon() {
  return (
    <View style={icon.wrap}>
      <View style={{ width: 32, height: 14, borderRadius: 7, borderWidth: 2, borderColor: '#FF6B00' }} />
    </View>
  );
}

function CheckCircleIcon({ size = 72 }: { size?: number }) {
  return (
    <View style={{
      width: size, height: size, borderRadius: size / 2,
      backgroundColor: '#FF6B00', justifyContent: 'center', alignItems: 'center',
    }}>
      <View style={{ width: size * 0.45, height: size * 0.25, borderLeftWidth: 3, borderBottomWidth: 3, borderColor: '#fff', transform: [{ rotate: '-45deg' }], marginTop: -size * 0.05 }} />
    </View>
  );
}

const icon = StyleSheet.create({
  wrap: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
  bar: { backgroundColor: '#FF6B00', borderRadius: 2, position: 'absolute' },
  plate: { position: 'absolute', width: 8, height: 14, backgroundColor: '#FF6B00', borderRadius: 2, top: '50%', marginTop: -7 },
  smallPlate: { position: 'absolute', width: 6, height: 10, backgroundColor: '#FF6B00', borderRadius: 2, top: '50%', marginTop: -5 },
});

// ─── Logo ────────────────────────────────────────────────────────────────────

function GymLogo() {
  return (
    <View style={styles.logoWrap}>
      <View style={styles.logoInner}>
        <View style={styles.barbellH} />
        <View style={[styles.barbellPlate, { left: -6 }]} />
        <View style={[styles.barbellPlate, { right: -6 }]} />
      </View>
    </View>
  );
}

// ─── Progress dots ────────────────────────────────────────────────────────────

function Dots({ step, total }: { step: number; total: number }) {
  return (
    <View style={styles.dotsRow}>
      {Array.from({ length: total }).map((_, i) => (
        <View key={i} style={[styles.dot, i === step && styles.dotActive]} />
      ))}
    </View>
  );
}

// ─── Data ────────────────────────────────────────────────────────────────────

const GOAL_OPTIONS = [
  { id: 'weight_loss', label: 'Lose Weight', emoji: '🔥' },
  { id: 'muscle_gain', label: 'Build Muscle', emoji: '💪' },
  { id: 'maintenance', label: 'Maintenance', emoji: '⚖️' },
  { id: 'strength', label: 'Gain Strength', emoji: '🏋️' },
  { id: 'endurance', label: 'Improve Endurance', emoji: '🏃' },
];

const LEVEL_OPTIONS = [
  { id: 'beginner', titleKey: 'level_beginner', subKey: 'level_beginner_sub' },
  { id: 'intermediate', titleKey: 'level_intermediate', subKey: 'level_intermediate_sub' },
  { id: 'advanced', titleKey: 'level_advanced', subKey: 'level_advanced_sub' },
];

const SEX_OPTIONS = [
  { id: 'male', label: 'Male', emoji: '♂️' },
  { id: 'female', label: 'Female', emoji: '♀️' },
  { id: 'other', label: 'Prefer not to say', emoji: '⚧' },
];

const EQUIPMENT_OPTIONS = [
  { id: 'barbell', label: 'Barbell', Icon: BarbellIcon },
  { id: 'dumbbell', label: 'Dumbbell', Icon: DumbbellIcon },
  { id: 'cable', label: 'Cable', Icon: CableIcon },
  { id: 'machine', label: 'Machine', Icon: MachineIcon },
  { id: 'kettlebell', label: 'Kettlebell', Icon: KettlebellIcon },
  { id: 'resistance_band', label: 'Resistance Band', Icon: BandIcon },
  { id: 'foam_roller', label: 'Foam Roller', Icon: FoamRollerIcon },
];

const DAYS = [2, 3, 4, 5, 6];
const TOTAL_STEPS = 8;

// ─── Main component ───────────────────────────────────────────────────────────

export default function OnboardingScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { setOnboarded } = useOnboardingState();

  const [step, setStep] = useState(0);
  const [lang, setLang] = useState<'en' | 'es'>('en');
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [weight, setWeight] = useState('');
  const [wu, setWu] = useState<'kg' | 'lbs'>('kg');
  const [height, setHeight] = useState('');
  const [hu, setHu] = useState<'cm' | 'ft'>('cm');
  const [sex, setSex] = useState<string>('');
  const [goal, setGoal] = useState<string>('');
  const [level, setLevel] = useState<string>('');
  const [days, setDays] = useState(4);
  const [eq, setEq] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const next = () => setStep((s) => Math.min(s + 1, TOTAL_STEPS - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  const toggleEquipment = (id: string) => {
    setEq((prev) => {
      // If body weight only is selected, clear it and set this item
      if (prev.includes('body weight')) return [id];
      return prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
    });
  };

  const selectBodyWeightOnly = () => {
    setEq((prev) => prev.includes('body weight') ? [] : ['body weight']);
  };

  const handleFinish = async () => {
    setSaving(true);
    try {
      const weightKg = wu === 'lbs' ? parseFloat(weight) / 2.205 : parseFloat(weight);
      const heightCm = hu === 'ft' ? parseFloat(height) * 30.48 : parseFloat(height);

      try {
        await updateProfile({
          name: name || undefined,
          age: age ? parseInt(age) : undefined,
          weight_kg: weight ? Math.round(weightKg * 10) / 10 : undefined,
          height_cm: height ? Math.round(heightCm) : undefined,
          sex: sex as any,
          goal: goal as any,
          level: level as any,
          gym_days_per_week: days,
          available_equipment: eq,
          weight_unit: wu,
          height_unit: hu,
          preferred_language: lang,
        });
      } catch (e) {
        console.error('onboarding profile save error (non-fatal):', e);
      }

      await AsyncStorage.setItem('@gymai_onboarded', '1');
      await AsyncStorage.setItem('@gymai_lang', lang);
      setOnboarded(true);
      router.replace('/(tabs)' as any);
    } catch (e) {
      console.error('onboarding finish error', e);
    } finally {
      setSaving(false);
    }
  };

  const renderStep = () => {
    switch (step) {
      case 0: return <StepWelcome t={t} lang={lang} setLang={setLang} onNext={next} />;
      case 1: return (
        <StepBasicInfo
          t={t}
          name={name} setName={setName}
          age={age} setAge={setAge}
          weight={weight} setWeight={setWeight} wu={wu} setWu={setWu}
          height={height} setHeight={setHeight} hu={hu} setHu={setHu}
          onNext={next}
        />
      );
      case 2: return <StepSex t={t} sex={sex} setSex={setSex} onNext={next} />;
      case 3: return <StepGoal t={t} goal={goal} setGoal={setGoal} onNext={next} />;
      case 4: return <StepLevel t={t} level={level} setLevel={setLevel} onNext={next} />;
      case 5: return <StepDays t={t} days={days} setDays={setDays} onNext={next} />;
      case 6: return <StepEquipment t={t} eq={eq} toggleEquipment={toggleEquipment} selectBodyWeightOnly={selectBodyWeightOnly} onNext={next} />;
      case 7: return (
        <StepSummary
          t={t} name={name} age={age} weight={weight} wu={wu}
          sex={sex} goal={goal} level={level} days={days}
          saving={saving} onFinish={handleFinish}
        />
      );
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={styles.header}>
          {step > 0 && (
            <TouchableOpacity onPress={back} style={styles.backBtn}>
              <Text style={styles.backText}>‹</Text>
            </TouchableOpacity>
          )}
          <Dots step={step} total={TOTAL_STEPS} />
        </View>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {renderStep()}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ─── Step 0: Welcome + Language ───────────────────────────────────────────────

function StepWelcome({ t, lang, setLang, onNext }: any) {
  const handleLang = async (l: 'en' | 'es') => {
    setLang(l);
    await i18next.changeLanguage(l);
  };

  return (
    <View style={styles.stepWrap}>
      <GymLogo />
      <Text style={styles.title}>{t('onboarding.welcome_title')}</Text>
      <Text style={styles.subtitle}>{t('onboarding.welcome_subtitle')}</Text>

      <View style={styles.langRow}>
        <TouchableOpacity
          style={[styles.langBtn, lang === 'en' && styles.langBtnActive]}
          onPress={() => handleLang('en')}
        >
          <Text style={[styles.langBtnText, lang === 'en' && styles.langBtnTextActive]}>EN</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.langBtn, lang === 'es' && styles.langBtnActive]}
          onPress={() => handleLang('es')}
        >
          <Text style={[styles.langBtnText, lang === 'es' && styles.langBtnTextActive]}>Español</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.langNote}>{t('language.note')}</Text>

      <TouchableOpacity style={[styles.primaryBtn, { marginTop: 32 }]} onPress={onNext}>
        <Text style={styles.primaryBtnText}>{t('onboarding.get_started')}</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Step 1: Basic Info ───────────────────────────────────────────────────────

function StepBasicInfo({ t, name, setName, age, setAge, weight, setWeight, wu, setWu, height, setHeight, hu, setHu, onNext }: any) {
  return (
    <View style={styles.stepWrap}>
      <Text style={styles.title}>{t('onboarding.basic_info')}</Text>

      <View style={styles.fieldWrap}>
        <Text style={styles.fieldLabel}>{t('onboarding.name_label')}</Text>
        <TextInput
          style={styles.input}
          placeholderTextColor="#5C5C5C"
          placeholder="e.g. Alex"
          value={name}
          onChangeText={setName}
        />
      </View>

      <View style={styles.fieldWrap}>
        <Text style={styles.fieldLabel}>{t('onboarding.age_label')}</Text>
        <TextInput
          style={styles.input}
          placeholderTextColor="#5C5C5C"
          placeholder="e.g. 25"
          value={age}
          onChangeText={setAge}
          keyboardType="numeric"
        />
      </View>

      <View style={styles.fieldWrap}>
        <Text style={styles.fieldLabel}>{t('onboarding.weight_label')}</Text>
        <View style={styles.inputWithToggle}>
          <TextInput
            style={[styles.input, { flex: 1, marginBottom: 0 }]}
            placeholderTextColor="#5C5C5C"
            placeholder={wu === 'kg' ? 'e.g. 75' : 'e.g. 165'}
            value={weight}
            onChangeText={setWeight}
            keyboardType="numeric"
          />
          <View style={styles.unitToggle}>
            <TouchableOpacity
              style={[styles.unitBtn, wu === 'kg' && styles.unitBtnActive]}
              onPress={() => setWu('kg')}
            >
              <Text style={[styles.unitText, wu === 'kg' && styles.unitTextActive]}>kg</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.unitBtn, wu === 'lbs' && styles.unitBtnActive]}
              onPress={() => setWu('lbs')}
            >
              <Text style={[styles.unitText, wu === 'lbs' && styles.unitTextActive]}>lbs</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={styles.fieldWrap}>
        <Text style={styles.fieldLabel}>{t('onboarding.height_label')}</Text>
        <View style={styles.inputWithToggle}>
          <TextInput
            style={[styles.input, { flex: 1, marginBottom: 0 }]}
            placeholderTextColor="#5C5C5C"
            placeholder={hu === 'cm' ? 'e.g. 175' : 'e.g. 5.9'}
            value={height}
            onChangeText={setHeight}
            keyboardType="numeric"
          />
          <View style={styles.unitToggle}>
            <TouchableOpacity
              style={[styles.unitBtn, hu === 'cm' && styles.unitBtnActive]}
              onPress={() => setHu('cm')}
            >
              <Text style={[styles.unitText, hu === 'cm' && styles.unitTextActive]}>cm</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.unitBtn, hu === 'ft' && styles.unitBtnActive]}
              onPress={() => setHu('ft')}
            >
              <Text style={[styles.unitText, hu === 'ft' && styles.unitTextActive]}>ft</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <TouchableOpacity style={[styles.primaryBtn, { marginTop: 24 }]} onPress={onNext}>
        <Text style={styles.primaryBtnText}>{t('common.next')}</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Step 2: Biological Sex ───────────────────────────────────────────────────

function StepSex({ t, sex, setSex, onNext }: any) {
  return (
    <View style={styles.stepWrap}>
      <Text style={styles.title}>{t('onboarding.sex_title')}</Text>
      <Text style={styles.subtitle}>{t('onboarding.sex_subtitle')}</Text>

      {SEX_OPTIONS.map((opt) => (
        <TouchableOpacity
          key={opt.id}
          style={[styles.card, sex === opt.id && styles.cardActive]}
          onPress={() => setSex(opt.id)}
        >
          <Text style={styles.cardEmoji}>{opt.emoji}</Text>
          <Text style={[styles.cardLabel, sex === opt.id && styles.cardLabelActive]}>{opt.label}</Text>
        </TouchableOpacity>
      ))}

      <TouchableOpacity
        style={[styles.primaryBtn, { marginTop: 24 }, !sex && styles.primaryBtnDisabled]}
        onPress={onNext}
        disabled={!sex}
      >
        <Text style={styles.primaryBtnText}>{t('common.next')}</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Step 3: Goal ─────────────────────────────────────────────────────────────

function StepGoal({ t, goal, setGoal, onNext }: any) {
  return (
    <View style={styles.stepWrap}>
      <Text style={styles.title}>{t('onboarding.your_goal')}</Text>

      {GOAL_OPTIONS.map((opt) => (
        <TouchableOpacity
          key={opt.id}
          style={[styles.card, goal === opt.id && styles.cardActive]}
          onPress={() => setGoal(opt.id)}
        >
          <Text style={styles.cardEmoji}>{opt.emoji}</Text>
          <Text style={[styles.cardLabel, goal === opt.id && styles.cardLabelActive]}>{opt.label}</Text>
        </TouchableOpacity>
      ))}

      <TouchableOpacity
        style={[styles.primaryBtn, { marginTop: 24 }, !goal && styles.primaryBtnDisabled]}
        onPress={onNext}
        disabled={!goal}
      >
        <Text style={styles.primaryBtnText}>{t('common.next')}</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Step 4: Level ────────────────────────────────────────────────────────────

function StepLevel({ t, level, setLevel, onNext }: any) {
  return (
    <View style={styles.stepWrap}>
      <Text style={styles.title}>{t('onboarding.experience_level')}</Text>

      {LEVEL_OPTIONS.map((opt) => (
        <TouchableOpacity
          key={opt.id}
          style={[styles.card, level === opt.id && styles.cardActive]}
          onPress={() => setLevel(opt.id)}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardLabel, level === opt.id && styles.cardLabelActive]}>{t(`onboarding.${opt.titleKey}`)}</Text>
            <Text style={styles.cardSub}>{t(`onboarding.${opt.subKey}`)}</Text>
          </View>
        </TouchableOpacity>
      ))}

      <TouchableOpacity
        style={[styles.primaryBtn, { marginTop: 24 }, !level && styles.primaryBtnDisabled]}
        onPress={onNext}
        disabled={!level}
      >
        <Text style={styles.primaryBtnText}>{t('common.next')}</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Step 5: Gym Days ─────────────────────────────────────────────────────────

function StepDays({ t, days, setDays, onNext }: any) {
  return (
    <View style={styles.stepWrap}>
      <Text style={styles.title}>{t('onboarding.gym_days')}</Text>

      <View style={styles.daysRow}>
        {DAYS.map((d) => (
          <TouchableOpacity
            key={d}
            style={[styles.dayCircle, d === days && styles.dayCircleActive]}
            onPress={() => setDays(d)}
          >
            <Text style={[styles.dayText, d === days && styles.dayTextActive]}>{d}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={[styles.primaryBtn, { marginTop: 40 }]} onPress={onNext}>
        <Text style={styles.primaryBtnText}>{t('common.next')}</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Step 6: Equipment ───────────────────────────────────────────────────────

function StepEquipment({ t, eq, toggleEquipment, selectBodyWeightOnly, onNext }: any) {
  const bodyWeightOnly = eq.includes('body weight');

  return (
    <View style={styles.stepWrap}>
      <Text style={styles.title}>{t('onboarding.equipment_title')}</Text>
      <Text style={styles.subtitle}>{t('onboarding.equipment_subtitle')}</Text>

      <View style={styles.equipGrid}>
        {EQUIPMENT_OPTIONS.map(({ id, label, Icon }) => {
          const active = !bodyWeightOnly && eq.includes(id);
          return (
            <TouchableOpacity
              key={id}
              style={[styles.equipCard, active && styles.cardActive]}
              onPress={() => toggleEquipment(id)}
            >
              <Icon />
              <Text style={[styles.equipLabel, active && styles.cardLabelActive]}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity
        style={[styles.bodyWeightBtn, bodyWeightOnly && styles.cardActive]}
        onPress={selectBodyWeightOnly}
      >
        <Text style={[styles.cardLabel, bodyWeightOnly && styles.cardLabelActive]}>
          {t('onboarding.body_weight_only')}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.primaryBtn, { marginTop: 16 }, (eq.length === 0) && styles.primaryBtnDisabled]}
        onPress={onNext}
        disabled={eq.length === 0}
      >
        <Text style={styles.primaryBtnText}>{t('common.next')}</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Step 7: Summary ─────────────────────────────────────────────────────────

function StepSummary({ t, name, age, weight, wu, sex, goal, level, days, saving, onFinish }: any) {
  const goalLabel = GOAL_OPTIONS.find((g) => g.id === goal)?.label ?? goal;
  const sexLabel = SEX_OPTIONS.find((s) => s.id === sex)?.label ?? sex;
  const levelOpt = LEVEL_OPTIONS.find((l) => l.id === level);
  const levelLabel = levelOpt ? t(`onboarding.${levelOpt.titleKey}`) : level;

  const rows = [
    { label: 'Sex', value: sexLabel },
    { label: 'Name', value: name || '—' },
    { label: 'Age', value: age || '—' },
    { label: 'Weight', value: weight ? `${weight} ${wu}` : '—' },
    { label: 'Goal', value: goalLabel },
    { label: 'Level', value: levelLabel },
    { label: 'Days/wk', value: String(days) },
  ];

  return (
    <View style={styles.stepWrap}>
      <View style={{ alignItems: 'center', marginBottom: 24 }}>
        <CheckCircleIcon size={72} />
      </View>
      <Text style={[styles.title, { textAlign: 'center' }]}>{t('onboarding.ready_title')}</Text>
      <Text style={[styles.subtitle, { textAlign: 'center', marginBottom: 24 }]}>{t('onboarding.ready_subtitle')}</Text>

      <View style={styles.summaryCard}>
        {rows.map((row, i) => (
          <View key={row.label} style={[styles.summaryRow, i < rows.length - 1 && styles.summaryRowBorder]}>
            <Text style={styles.summaryLabel}>{row.label}</Text>
            <Text style={styles.summaryValue}>{row.value}</Text>
          </View>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.primaryBtn, { marginTop: 24 }, saving && styles.primaryBtnDisabled]}
        onPress={onFinish}
        disabled={saving}
      >
        <Text style={styles.primaryBtnText}>{saving ? '...' : t('onboarding.start_training')}</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0A0A0A' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 4 },
  backBtn: { marginRight: 12, padding: 4 },
  backText: { color: '#9E9E9E', fontSize: 28, lineHeight: 28 },
  dotsRow: { flex: 1, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#2A2A2A' },
  dotActive: { backgroundColor: '#FF6B00' },
  scroll: { paddingHorizontal: 24, paddingBottom: 40 },
  stepWrap: { paddingTop: 32 },

  // Logo
  logoWrap: {
    width: 84, height: 84, borderRadius: 20, marginBottom: 28, alignSelf: 'center',
    backgroundColor: '#FF6B00', justifyContent: 'center', alignItems: 'center',
  },
  logoInner: { justifyContent: 'center', alignItems: 'center', width: 50, height: 50 },
  barbellH: { width: 40, height: 6, backgroundColor: '#fff', borderRadius: 3, position: 'absolute' },
  barbellPlate: { position: 'absolute', width: 10, height: 18, backgroundColor: '#fff', borderRadius: 3, top: '50%', marginTop: -9 },

  // Typography
  title: { fontSize: 28, fontWeight: '700', color: '#fff', marginBottom: 10, lineHeight: 34 },
  subtitle: { fontSize: 15, color: '#9E9E9E', lineHeight: 22, marginBottom: 28 },

  // Language
  langRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  langBtn: { flex: 1, height: 48, borderRadius: 12, backgroundColor: '#141414', borderWidth: 1.5, borderColor: '#2A2A2A', justifyContent: 'center', alignItems: 'center' },
  langBtnActive: { borderColor: '#FF6B00', backgroundColor: 'rgba(255,107,0,0.12)' },
  langBtnText: { color: '#9E9E9E', fontSize: 15, fontWeight: '600' },
  langBtnTextActive: { color: '#FF6B00' },
  langNote: { fontSize: 12, color: '#5C5C5C', textAlign: 'center' },

  // Buttons
  primaryBtn: { height: 52, backgroundColor: '#FF6B00', borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  primaryBtnDisabled: { opacity: 0.4 },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  // Form fields
  fieldWrap: { marginBottom: 16 },
  fieldLabel: { color: '#5C5C5C', fontSize: 12, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: {
    height: 50, backgroundColor: '#141414', borderRadius: 12, borderWidth: 1, borderColor: '#2A2A2A',
    paddingHorizontal: 14, color: '#fff', fontSize: 15, marginBottom: 0,
  },
  inputWithToggle: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  unitToggle: { flexDirection: 'row', backgroundColor: '#1C1C1C', borderRadius: 10, overflow: 'hidden' },
  unitBtn: { paddingHorizontal: 12, paddingVertical: 10 },
  unitBtnActive: { backgroundColor: '#FF6B00', borderRadius: 10 },
  unitText: { color: '#9E9E9E', fontSize: 13, fontWeight: '600' },
  unitTextActive: { color: '#fff' },

  // Selection cards
  card: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#141414',
    borderRadius: 14, borderWidth: 1.5, borderColor: '#2A2A2A',
    padding: 16, marginBottom: 10,
  },
  cardActive: { borderColor: '#FF6B00', backgroundColor: 'rgba(255,107,0,0.12)' },
  cardEmoji: { fontSize: 24, marginRight: 14 },
  cardLabel: { fontSize: 15, fontWeight: '600', color: '#9E9E9E' },
  cardLabelActive: { color: '#fff' },
  cardSub: { fontSize: 12, color: '#5C5C5C', marginTop: 2 },

  // Days
  daysRow: { flexDirection: 'row', justifyContent: 'center', gap: 12, marginTop: 32 },
  dayCircle: {
    width: 52, height: 52, borderRadius: 26, backgroundColor: '#141414',
    borderWidth: 1.5, borderColor: '#2A2A2A', justifyContent: 'center', alignItems: 'center',
  },
  dayCircleActive: { backgroundColor: '#FF6B00', borderColor: '#FF6B00' },
  dayText: { color: '#9E9E9E', fontSize: 16, fontWeight: '700' },
  dayTextActive: { color: '#fff' },

  // Equipment grid
  equipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 10 },
  equipCard: {
    width: '47%', backgroundColor: '#141414', borderRadius: 14, borderWidth: 1.5,
    borderColor: '#2A2A2A', padding: 14, alignItems: 'center', gap: 8,
  },
  equipLabel: { fontSize: 12, color: '#9E9E9E', fontWeight: '600', textAlign: 'center' },
  bodyWeightBtn: {
    backgroundColor: '#141414', borderRadius: 14, borderWidth: 1.5, borderColor: '#2A2A2A',
    padding: 16, alignItems: 'center', marginBottom: 4,
  },

  // Summary
  summaryCard: { backgroundColor: '#141414', borderRadius: 16, borderWidth: 1, borderColor: '#2A2A2A', overflow: 'hidden' },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 13 },
  summaryRowBorder: { borderBottomWidth: 1, borderBottomColor: '#2A2A2A' },
  summaryLabel: { fontSize: 14, color: '#5C5C5C' },
  summaryValue: { fontSize: 14, color: '#fff', fontWeight: '600' },
});
