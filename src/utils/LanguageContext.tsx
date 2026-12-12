import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Languages } from 'lucide-react';
import { AppLang, MessageKey, resolveInitialLang, translate } from './i18n';

interface LanguageContextValue {
  lang: AppLang;
  setLang: (lang: AppLang) => void;
  toggleLang: () => void;
  t: (key: MessageKey) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLang: () => undefined,
  toggleLang: () => undefined,
  t: (key) => translate('en', key),
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLang>(() => {
    if (typeof window === 'undefined') return 'en';
    const stored = window.localStorage.getItem('vcl_lang');
    return resolveInitialLang(window.location.search, stored);
  });

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('vcl_lang', lang);
      } catch {
        // Ignore storage quota errors
      }
    }
  }, [lang]);

  const setLang = useCallback((next: AppLang) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'en' ? 'bn' : 'en'));
  }, []);

  const t = useCallback((key: MessageKey) => translate(lang, key), [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}

export const LanguageSwitcher: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { lang, setLang } = useLanguage();

  return (
    <div
      role="group"
      aria-label="Language selection"
      className={`inline-flex items-center p-0.5 rounded-lg bg-[#10233D] border border-white/15 shrink-0 ${className}`}
    >
      <Languages className="w-3.5 h-3.5 text-slate-400 mx-1.5 hidden sm:block" aria-hidden="true" />
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`px-2 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
          lang === 'en' ? 'bg-[#00D9FF] text-[#071426]' : 'text-slate-300 hover:text-white'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('bn')}
        className={`px-2 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
          lang === 'bn' ? 'bg-[#00D9FF] text-[#071426]' : 'text-slate-300 hover:text-white'
        }`}
      >
        বাংলা
      </button>
    </div>
  );
};
