import { STATIC_TRANSLATIONS } from '@/i18n/staticTranslations';

export type StaticLanguageCode = keyof typeof STATIC_TRANSLATIONS;
export type UILanguage = 'tr' | StaticLanguageCode;

export type TranslateVariables = Record<string, string | number>;

export type TranslateOptions = {
  fallback?: string;
  variables?: TranslateVariables;
};

export type UILanguageContextValue = {
  language: UILanguage;
  setLanguage: (language: UILanguage) => void;
  availableLanguages: UILanguage[];
  t: (key: string, options?: TranslateOptions) => string;
  translateList: (keyPrefix: string, fallback: string[]) => string[];
  getLanguageLabel: (code: UILanguage, locale?: string) => string;
};
