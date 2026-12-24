import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import mk from './locales/mk.json';
import { localStorageUtils } from './utils/storage.ts';
import { Language } from './enums/Language.ts';

const language = localStorageUtils.getLanguage();

const setPageLanguage = (lng: string) => {
  document.documentElement.lang = lng.toLowerCase();
};

i18n.on('languageChanged', setPageLanguage);

i18n
  .use(initReactI18next)
  .init({
    resources: {
      EN: { translation: en },
      MK: { translation: mk },
    },
    lng: language,
    fallbackLng: Language.EN,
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
