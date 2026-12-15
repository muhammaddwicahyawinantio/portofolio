import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import enCommon from '../locales/en/common.json';
import idCommon from '../locales/id/common.json';
import { requestScrollTriggerRefresh } from './gsap.js';

export type SupportedLang = 'en' | 'id';
export const LANG_STORAGE_KEY = 'lang';

export type LocalizedText =
  | string
  | {
      en?: string;
      id?: string;
    }
  | null
  | undefined;

export type LocalizedStringArray =
  | string[]
  | {
      en?: string[];
      id?: string[];
    }
  | null
  | undefined;

export interface BilingualValue {
  en: string;
  id: string;
}

export function normalizeBilingual(raw: unknown): BilingualValue {
  if (!raw) return { en: '', id: '' };
  if (typeof raw === 'string') return { en: raw, id: '' };
  if (typeof raw === 'object') {
    const obj = raw as { en?: unknown; id?: unknown };
    return {
      en: typeof obj.en === 'string' ? obj.en : '',
      id: typeof obj.id === 'string' ? obj.id : '',
    };
  }
  return { en: '', id: '' };
}

export function normalizeLang(value: string | null | undefined): SupportedLang {
  return value === 'id' ? 'id' : 'en';
}

export function getInitialLang(): SupportedLang {
  if (typeof window === 'undefined') return 'en';
  try {
    const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
    return normalizeLang(stored);
  } catch {
    return 'en';
  }
}

function syncDocumentLang(lang: SupportedLang) {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
  }
}

const initialLang = getInitialLang();
syncDocumentLang(initialLang);

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources: {
      en: { common: enCommon },
      id: { common: idCommon },
    },
    lng: initialLang,
    fallbackLng: 'en',
    defaultNS: 'common',
    ns: ['common'],
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
  });

  i18n.on('languageChanged', (next) => {
    const normalized = normalizeLang(next);
    syncDocumentLang(normalized);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LANG_STORAGE_KEY, normalized);
      } catch {
        // ignore storage quota errors
      }
      window.requestAnimationFrame(() => {
        requestScrollTriggerRefresh();
      });
    }
  });
}

export function setAppLanguage(lang: SupportedLang): void {
  const next = normalizeLang(lang);
  if (i18n.language !== next) {
    void i18n.changeLanguage(next);
  } else {
    syncDocumentLang(next);
  }
}

export function getLocalized(field: LocalizedText, lang?: string): string {
  if (!field) return '';
  if (typeof field === 'string') return field;
  const active = normalizeLang(lang ?? i18n.language);
  const preferred = field[active];
  if (typeof preferred === 'string' && preferred.trim().length > 0) {
    return preferred;
  }
  return field.en ?? '';
}

export function getLocalizedArray(field: LocalizedStringArray, lang?: string): string[] {
  if (!field) return [];
  if (Array.isArray(field)) return field;
  const active = normalizeLang(lang ?? i18n.language);
  const preferred = field[active];
  if (Array.isArray(preferred) && preferred.length > 0) {
    return preferred;
  }
  return Array.isArray(field.en) ? field.en : [];
}

export default i18n;
