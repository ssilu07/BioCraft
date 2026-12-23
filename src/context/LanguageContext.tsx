/**
 * LanguageContext.tsx
 * React Context for English (en), Arabic (ar, RTL), and Hindi (hi) localization.
 */

import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  LanguageCode,
  TranslationBundle,
  TRANSLATIONS,
  LANGUAGE_STORAGE_KEY,
  detectInitialLanguage,
} from '../i18n/translations';

interface LanguageContextValue {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: TranslationBundle;
  dir: 'ltr' | 'rtl';
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  setLanguage: () => {},
  t: TRANSLATIONS.en,
  dir: 'ltr',
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<LanguageCode>(() => detectInitialLanguage());

  const setLanguage = (lang: LanguageCode) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  };

  const t = TRANSLATIONS[language];

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dir = t.dir;
      document.documentElement.lang = language;
    }
  }, [language, t.dir]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, dir: t.dir }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
