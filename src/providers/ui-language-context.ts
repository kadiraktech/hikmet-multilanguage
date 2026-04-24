import { createContext, useContext } from 'react';

import type { UILanguageContextValue } from './ui-language-types';

export const UILanguageContext = createContext<UILanguageContextValue | null>(null);

export const useUILanguage = () => {
  const context = useContext(UILanguageContext);
  if (!context) {
    throw new Error('useUILanguage must be used within a UILanguageProvider');
  }
  return context;
};
