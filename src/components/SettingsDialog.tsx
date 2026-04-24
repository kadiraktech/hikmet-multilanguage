import { useState } from 'react';
import { Languages, Palette, Settings2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useTheme } from '@/components/theme-context';
import { useUILanguage } from '@/providers/ui-language-context';
import type { UILanguage } from '@/providers/ui-language-types';

const THEME_OPTIONS: Array<{ value: 'light' | 'dark' | 'system'; labelKey: string }> = [
  { value: 'light', labelKey: 'settings.theme.light' },
  { value: 'dark', labelKey: 'settings.theme.dark' },
  { value: 'system', labelKey: 'settings.theme.system' },
];

const SettingsDialog = () => {
  const [open, setOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const {
    language,
    setLanguage,
    availableLanguages,
    getLanguageLabel,
    t,
  } = useUILanguage();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t('settings.title', { fallback: 'Settings' })}
          className="relative hover:bg-accent/50"
        >
          <Settings2 className="h-[1.2rem] w-[1.2rem] transition-transform hover:rotate-90" />
          <span className="sr-only">{t('settings.title', { fallback: 'Settings' })}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="mx-auto w-[calc(100%-2rem)] max-w-[340px] gap-0 p-0 sm:w-full sm:max-w-[360px]">
        <div className="border-b border-border/50 px-4 pb-3 pt-4 sm:px-5 sm:pb-4 sm:pt-5">
          <DialogHeader className="space-y-1.5">
            <DialogTitle className="text-center text-base font-semibold sm:text-lg">
              {t('settings.title', { fallback: 'Settings' })}
            </DialogTitle>
            <DialogDescription className="text-center text-[10px] leading-relaxed text-muted-foreground sm:text-xs">
              {t('settings.description', { fallback: 'Customize the interface language and theme.' })}
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="max-h-[50vh] space-y-3 overflow-y-auto px-4 py-3 sm:max-h-[60vh] sm:px-5 sm:py-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Languages className="h-4 w-4 text-muted-foreground" />
              <Label htmlFor="ui-language" className="text-xs font-medium text-foreground sm:text-sm">
                {t('settings.language.label', { fallback: 'Interface Language' })}
              </Label>
            </div>
            <Select
              value={language}
              onValueChange={(value) => setLanguage(value as UILanguage)}
            >
              <SelectTrigger id="ui-language" className="h-9 text-xs sm:h-10 sm:text-sm">
                <SelectValue placeholder={t('settings.language.placeholder', { fallback: 'Select language' })} />
              </SelectTrigger>
              <SelectContent>
                {availableLanguages.map((code) => (
                  <SelectItem key={code} value={code}>
                    {getLanguageLabel(code)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[9px] leading-snug text-muted-foreground sm:text-[10px]">
              {t('settings.language.description', { fallback: 'Choose the language used by the interface.' })}
            </p>
          </div>

          <div className="h-px bg-border/50" />

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-muted-foreground" />
              <Label htmlFor="ui-theme" className="text-xs font-medium text-foreground sm:text-sm">
                {t('settings.theme.label', { fallback: 'Theme' })}
              </Label>
            </div>
            <Select value={theme} onValueChange={(value) => setTheme(value as 'light' | 'dark' | 'system')}>
              <SelectTrigger id="ui-theme" className="h-9 text-xs sm:h-10 sm:text-sm">
                <SelectValue placeholder={t('settings.theme.placeholder', { fallback: 'Choose theme' })} />
              </SelectTrigger>
              <SelectContent>
                {THEME_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {t(option.labelKey, { fallback: option.value })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[9px] leading-snug text-muted-foreground sm:text-[10px]">
              {t('settings.theme.description', { fallback: 'Adjust how the application looks.' })}
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SettingsDialog;
