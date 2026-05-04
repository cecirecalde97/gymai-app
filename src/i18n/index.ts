import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';
import en from './en.json';
import es from './es.json';

const LANGUAGE_KEY = '@gymai_language';

export async function initI18n() {
  let savedLang: string | null = null;
  try {
    savedLang = await AsyncStorage.getItem(LANGUAGE_KEY);
  } catch {}

  const deviceLang = Localization.getLocales?.()?.[0]?.languageCode ?? 'en';
  const fallbackLang = deviceLang.startsWith('es') ? 'es' : 'en';
  const lang = savedLang ?? fallbackLang;

  await i18n.use(initReactI18next).init({
    resources: { en: { translation: en }, es: { translation: es } },
    lng: lang,
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });

  return i18n;
}

export async function saveLanguage(lang: string) {
  await AsyncStorage.setItem(LANGUAGE_KEY, lang);
  await i18n.changeLanguage(lang);
}

export default i18n;
