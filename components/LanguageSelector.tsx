
import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { Globe } from 'lucide-react';

const LanguageSelector = ({ variant = 'default' }: { variant?: 'default' | 'minimal' }) => {
  const { language, setLanguage } = useLanguage();

  const languages = [
    { code: 'fr', label: 'Français', flag: '🇫🇷' },
    { code: 'en', label: 'English', flag: '🇺🇸' },
    { code: 'es', label: 'Español', flag: '🇪🇸' },
  ];

  if (variant === 'minimal') {
      return (
        <div className="flex items-center gap-2">
            {languages.map(lang => (
                <button
                    key={lang.code}
                    onClick={() => setLanguage(lang.code as any)}
                    className={`text-xs font-bold px-2 py-1 rounded transition ${language === lang.code ? 'bg-indigo-100 text-indigo-700' : 'text-slate-400 hover:text-slate-600'}`}
                >
                    {lang.flag}
                </button>
            ))}
        </div>
      );
  }

  return (
    <div className="relative group">
      <button className="flex items-center gap-2 text-slate-500 hover:text-slate-700 px-3 py-2 rounded-lg hover:bg-slate-100 transition">
        <Globe className="w-4 h-4" />
        <span className="uppercase font-bold text-xs">{language}</span>
      </button>
      
      <div className="absolute right-0 top-full mt-2 w-32 bg-white rounded-xl shadow-xl border border-slate-100 overflow-hidden hidden group-hover:block z-50 animate-fade-in">
        {languages.map((lang) => (
          <button
            key={lang.code}
            onClick={() => setLanguage(lang.code as any)}
            className={`w-full text-left px-4 py-3 text-sm flex items-center gap-3 hover:bg-slate-50 transition ${language === lang.code ? 'font-bold text-indigo-600 bg-indigo-50' : 'text-slate-600'}`}
          >
            <span>{lang.flag}</span>
            {lang.label}
          </button>
        ))}
      </div>
    </div>
  );
};

export default LanguageSelector;
