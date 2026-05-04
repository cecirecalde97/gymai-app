import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en';
import es from './es';

i18next.use(initReactI18next).init({
  compatibilityJSON: 'v4',
  lng: 'es',
  fallbackLng: 'en',
  resources: { en: { translation: en }, es: { translation: es } },
  interpolation: { escapeValue: false },
});

export default i18next;
export { en, es };
