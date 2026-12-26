import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import mk from './locales/mk.json';
import { localStorageUtils } from './utils/storage.ts';
import { tokenUtils } from './utils/tokenUtils.ts';
import { DEFAULT_LANGUAGE, languageOfAddress } from './config/publicPages.ts';
import { Language } from './enums/Language.ts';

/** Signed-out visitors get the language of the address they open; everyone else keeps the one they chose. */
const openingLanguage = (): Language => {
  const addressed = languageOfAddress(window.location.pathname);
  if (addressed && !tokenUtils.isAuthenticated()) {
    localStorageUtils.setLanguage(addressed);
  }
  return localStorageUtils.getLanguage();
};

const setPageLanguage = (lng: string) => {
  document.documentElement.lang = lng.toLowerCase();
};

if (!import.meta.env.SSR) {
  i18n.on('languageChanged', setPageLanguage);
}

i18n
  .use(initReactI18next)
  .init({
    resources: {
      EN: { translation: en },
      MK: { translation: mk },
    },
    lng: import.meta.env.SSR ? DEFAULT_LANGUAGE : openingLanguage(),
    fallbackLng: DEFAULT_LANGUAGE,
    interpolation: {
      escapeValue: false,
    },
  });

export const changeLanguage = (lng: Language) => {
  i18n.changeLanguage(lng).then(() => {
    localStorageUtils.setLanguage(lng);
  });
};

export default i18n;
