import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator, Alert, ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { login, register } from '../../src/api/auth';
import { useAuthState } from '../../src/store/authState';

export default function LoginScreen() {
  const router = useRouter();
  const { setAuthed } = useAuthState();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    if (!email || !password) return Alert.alert('Error', 'Fill in email and password');
    if (mode === 'register' && !name) return Alert.alert('Error', 'Enter your name');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register(email.trim(), password, name.trim());
      }
      setAuthed(true);
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <Text style={s.logo}>💪 GymAI</Text>
        <Text style={s.subtitle}>Your personal gym trainer</Text>

        {/* Mode toggle */}
        <View style={s.toggle}>
          <TouchableOpacity
            style={[s.toggleBtn, mode === 'login' && s.toggleActive]}
            onPress={() => setMode('login')}
          >
            <Text style={[s.toggleText, mode === 'login' && s.toggleTextActive]}>Login</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.toggleBtn, mode === 'register' && s.toggleActive]}
            onPress={() => setMode('register')}
          >
            <Text style={[s.toggleText, mode === 'register' && s.toggleTextActive]}>Register</Text>
          </TouchableOpacity>
        </View>

        {mode === 'register' && (
          <TextInput
            style={s.input}
            placeholder="Your name"
            placeholderTextColor="#5C5C5C"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
          />
        )}
        <TextInput
          style={s.input}
          placeholder="Email"
          placeholderTextColor="#5C5C5C"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <TextInput
          style={s.input}
          placeholder="Password"
          placeholderTextColor="#5C5C5C"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TouchableOpacity style={s.btn} onPress={handleSubmit} disabled={loading}>
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={s.btnText}>{mode === 'login' ? 'Sign In' : 'Create Account'}</Text>
          }
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0A0A0A' },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  logo: { fontSize: 36, fontWeight: 'bold', color: '#FF6B00', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 15, color: '#9E9E9E', textAlign: 'center', marginBottom: 40 },
  toggle: { flexDirection: 'row', backgroundColor: '#141414', borderRadius: 12, marginBottom: 24, padding: 4 },
  toggleBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  toggleActive: { backgroundColor: '#FF6B00' },
  toggleText: { color: '#9E9E9E', fontWeight: '600' },
  toggleTextActive: { color: '#fff' },
  input: {
    backgroundColor: '#1C1C1C', borderWidth: 1, borderColor: '#2A2A2A',
    borderRadius: 12, height: 52, paddingHorizontal: 16, color: '#fff',
    fontSize: 16, marginBottom: 12,
  },
  btn: {
    backgroundColor: '#FF6B00', borderRadius: 12, height: 52,
    justifyContent: 'center', alignItems: 'center', marginTop: 8,
  },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});
