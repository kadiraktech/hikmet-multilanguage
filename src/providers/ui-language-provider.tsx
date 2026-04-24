import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { baseUiCopy } from '@/i18n/baseUiCopy';
import { STATIC_TRANSLATIONS } from '@/i18n/staticTranslations';

import type {
  TranslateOptions,
  TranslateVariables,
  UILanguage,
  UILanguageContextValue,
} from './ui-language-types';
import { UILanguageContext } from './ui-language-context';

const STORAGE_KEY = 'hikmet-ui-language';

const flattenTranslations = (input: unknown, prefix = ''): Record<string, string> => {
  if (input === null || input === undefined) {
    return {};
  }

  if (typeof input === 'string' || typeof input === 'number' || typeof input === 'boolean') {
    return prefix ? { [prefix]: String(input) } : { };
  }

  if (Array.isArray(input)) {
    return input.reduce<Record<string, string>>((acc, value, index) => {
      const key = prefix ? `${prefix}.${index}` : String(index);
      const nested = flattenTranslations(value, key);
      Object.assign(acc, nested);
      return acc;
    }, {});
  }

  if (typeof input === 'object') {
    return Object.entries(input as Record<string, unknown>).reduce<Record<string, string>>((acc, [key, value]) => {
      const scopeKey = prefix ? `${prefix}.${key}` : key;
      const nested = flattenTranslations(value, scopeKey);
      Object.assign(acc, nested);
      return acc;
    }, {});
  }

  return {};
};

const BASE_TRANSLATIONS = flattenTranslations(baseUiCopy);

const TRANSLATIONS_BY_LANGUAGE: Record<UILanguage, Record<string, string>> = {
  tr: BASE_TRANSLATIONS,
  ...Object.entries(STATIC_TRANSLATIONS).reduce<Record<UILanguage, Record<string, string>>>((acc, [code, map]) => {
    acc[code as UILanguage] = map;
    return acc;
  }, {} as Record<UILanguage, Record<string, string>>),
};

const AVAILABLE_LANGUAGES = Object.keys(TRANSLATIONS_BY_LANGUAGE) as UILanguage[];
const SUPPORTED_LANGUAGE_SET = new Set<UILanguage>(AVAILABLE_LANGUAGES);

const RTL_LANGUAGES = new Set<UILanguage>(['ar', 'fa', 'he', 'ur']);
let displayNamesWarningLogged = false;

const formatWithVariables = (template: string, variables?: TranslateVariables) => {
  if (!variables) {
    return template;
  }
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, token: string) => {
    const value = variables[token];
    return value === undefined || value === null ? '' : String(value);
  });
};

const normalizeLanguageCode = (code: string | null | undefined): UILanguage | null => {
  if (!code) return null;
  const normalized = code.toLowerCase();
  const primary = normalized.split('-')[0] as UILanguage;
  if (SUPPORTED_LANGUAGE_SET.has(primary)) {
    return primary;
  }
  if (SUPPORTED_LANGUAGE_SET.has(normalized as UILanguage)) {
    return normalized as UILanguage;
  }
  return null;
};

const detectBrowserLanguage = (): UILanguage => {
  if (typeof window === 'undefined') {
    return 'tr';
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const storedNormalized = normalizeLanguageCode(stored ?? undefined);
    if (storedNormalized) {
      return storedNormalized;
    }
  } catch (error) {
    console.warn('[i18n] Unable to access stored UI language.', error);
  }

  if (typeof navigator !== 'undefined') {
    const browserLanguages = Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language];

    for (const candidate of browserLanguages) {
      const normalized = normalizeLanguageCode(candidate);
      if (normalized) {
        return normalized;
      }
    }
  }

  return 'tr';
};

export const UILanguageProvider = ({ children }: { children: React.ReactNode }) => {
  const [language, setLanguageState] = useState<UILanguage>(() => detectBrowserLanguage());

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
      document.documentElement.dir = RTL_LANGUAGES.has(language) ? 'rtl' : 'ltr';
    }
  }, [language]);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, language);
      }
    } catch (error) {
      console.warn('[i18n] Unable to persist UI language.', error);
    }
  }, [language]);

  const englishTranslations = TRANSLATIONS_BY_LANGUAGE.en as Record<string, string> | undefined;

  const translateInternal = useCallback((key: string): string | undefined => {
    const candidateMaps: Array<Record<string, string> | undefined> = [
      TRANSLATIONS_BY_LANGUAGE[language],
      language !== 'en' ? englishTranslations : undefined,
      BASE_TRANSLATIONS,
    ];

    for (const map of candidateMaps) {
      if (!map) continue;
      const value = map[key];
      if (value !== undefined) {
        return value;
      }
    }
    return undefined;
  }, [language, englishTranslations]);

  const t = useCallback<UILanguageContextValue['t']>((key, options) => {
    const raw = translateInternal(key) ?? options?.fallback ?? key;
    return formatWithVariables(raw, options?.variables);
  }, [translateInternal]);

  const translateList = useCallback<UILanguageContextValue['translateList']>((keyPrefix, fallback) => {
    return fallback.map((fallbackItem, index) => (
      t(`${keyPrefix}.${index}`, { fallback: fallbackItem })
    ));
  }, [t]);

  const getLanguageLabel = useCallback<UILanguageContextValue['getLanguageLabel']>((code, locale) => {
    const localesToTry = [locale, language, 'en'].filter(Boolean) as string[];

    for (const loc of localesToTry) {
      try {
        if (typeof Intl !== 'undefined' && 'DisplayNames' in Intl) {
          const displayNames = new Intl.DisplayNames([loc], { type: 'language' });
          const label = displayNames.of(code);
          if (label) {
            return label.charAt(0).toUpperCase() + label.slice(1);
          }
        }
      } catch (error) {
        if (!displayNamesWarningLogged) {
          console.warn('[i18n] Intl.DisplayNames failed', error);
          displayNamesWarningLogged = true;
        }
      }
    }

    if (code === 'tr') return 'Türkçe';
    if (code === 'en') return 'English';

    return code.toUpperCase();
  }, [language]);

  const setLanguage = useCallback((next: UILanguage) => {
    if (!SUPPORTED_LANGUAGE_SET.has(next)) {
      return;
    }
    setLanguageState(next);
  }, []);

  const value = useMemo<UILanguageContextValue>(() => ({
    language,
    setLanguage,
    availableLanguages: AVAILABLE_LANGUAGES,
    t,
    translateList,
    getLanguageLabel,
  }), [language, setLanguage, t, translateList, getLanguageLabel]);

  return (
    <UILanguageContext.Provider value={value}>
      {children}
    </UILanguageContext.Provider>
  );
};
