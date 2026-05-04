import { useEffect, useState } from 'react';
import { Slot, useRouter, useSegments } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TOKEN_KEY } from '../src/api/client';
import { getMe } from '../src/api/auth';
import '../global.css';

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    (async () => {
      try {
        const token = await AsyncStorage.getItem(TOKEN_KEY);
        if (token) {
          await getMe();
          setAuthed(true);
        }
      } catch {
        await AsyncStorage.removeItem(TOKEN_KEY);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!ready) return;
    const inAuth = (segments[0] as string) === '(auth)';
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (!authed && !inAuth) router.replace('/(auth)/login' as any);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (authed && inAuth) router.replace('/(tabs)' as any);
  }, [ready, authed, segments]);

  if (!ready) return null;
  return <Slot />;
}
