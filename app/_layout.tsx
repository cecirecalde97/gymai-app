import { useEffect, useState } from 'react';
import { Slot, useRouter, useSegments } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18next from 'i18next';
import { TOKEN_KEY } from '../src/api/client';
import { getMe } from '../src/api/auth';
import { useAuthState } from '../src/store/authState';
import { useOnboardingState } from '../src/store/onboardingState';
import '../src/i18n'; // initializes i18next synchronously
import '../global.css';

const ONBOARDED_KEY = '@gymai_onboarded';
const LANG_KEY = '@gymai_lang';

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  const [ready, setReady] = useState(false);
  const { isAuthed, setAuthed } = useAuthState();
  const { isOnboarded: onboarded, setOnboarded } = useOnboardingState();

  useEffect(() => {
    (async () => {
      try {
        // Restore language preference
        const savedLang = await AsyncStorage.getItem(LANG_KEY);
        if (savedLang) await i18next.changeLanguage(savedLang);

        const token = await AsyncStorage.getItem(TOKEN_KEY);
        if (token) {
          await getMe();
          setAuthed(true);
          const ob = await AsyncStorage.getItem(ONBOARDED_KEY);
          if (ob) setOnboarded(true);
        }
      } catch {
        await AsyncStorage.removeItem(TOKEN_KEY);
      } finally {
        setReady(true);
      }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready) return;
    const seg0 = segments[0] as string;
    const inAuth = seg0 === '(auth)';
    const inOnboarding = seg0 === 'onboarding';
    const inTabs = seg0 === '(tabs)';

    if (!isAuthed) {
      if (!inAuth) router.replace('/(auth)/login' as any);
    } else if (!onboarded) {
      if (!inOnboarding) router.replace('/onboarding' as any);
    } else {
      if (!inTabs) router.replace('/(tabs)' as any);
    }
  }, [ready, isAuthed, onboarded]);

  if (!ready) return null;
  return <Slot />;
}
