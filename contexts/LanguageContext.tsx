
import React, { createContext, useContext, useState, useEffect } from 'react';
import { translations } from '../i18n/translations';

type Language = 'fr' | 'en' | 'es';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>('fr');

  useEffect(() => {
    const storedLang = window.localStorage.getItem('language');
    if (storedLang && ['fr', 'en', 'es'].includes(storedLang)) {
      setLanguage(storedLang as Language);
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem('language', language);
  }, [language]);

  const t = (key: string, params?: Record<string, string | number>) => {
    const langData = translations[language] || translations['en'];
    let text = (langData as any)[key] || (translations['en'] as any)[key] || key;

    if (params) {
      Object.entries(params).forEach(([paramKey, paramValue]) => {
        text = text.replace(`{${paramKey}}`, String(paramValue));
      });
    }
    return text;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    console.warn('useLanguage called outside of LanguageProvider, falling back to default translations.');
    const fallback = translations['fr'];
    return {
      language: 'fr' as Language,
      setLanguage: () => {},
      t: (key: string, params?: Record<string, string | number>) => {
        let text = (fallback as any)[key] || (translations['en'] as any)[key] || key;
        if (params) {
          Object.entries(params).forEach(([paramKey, paramValue]) => {
            text = text.replace(`{${paramKey}}`, String(paramValue));
          });
        }
        return text;
      },
    };
  }
  return context;
};
