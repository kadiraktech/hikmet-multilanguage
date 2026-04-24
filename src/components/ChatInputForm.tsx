import { FormEvent, KeyboardEvent } from 'react';

import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Send, BrainCircuit } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useUILanguage } from '@/providers/ui-language-context';

interface ChatInputFormProps {
  input: string;
  isLoading: boolean;
  setInput: (value: string) => void;
  handleSubmit: (e?: FormEvent<HTMLFormElement>) => void;
  useReasoner: boolean;
  onToggleReasoner: () => void;
  className?: string;
}

const ChatInputForm = ({ input, isLoading, setInput, handleSubmit, useReasoner, onToggleReasoner, className }: ChatInputFormProps) => {
  const { t } = useUILanguage();
  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isLoading) {
        handleSubmit();
      }
    }
  };

  const reasonerActiveLabel = t('chatInput.reasonerDisable', { fallback: 'Disable DeepSeek Reasoner' });
  const reasonerInactiveLabel = t('chatInput.reasonerEnable', { fallback: 'Enable DeepSeek Reasoner' });

  return (
    <form onSubmit={handleSubmit} className={cn('group w-full', className)}>
      <div className="grid w-full grid-cols-[1fr_auto] items-end gap-2 rounded-[28px] border border-border/50 bg-muted/80 p-2.5 shadow-[0_18px_48px_-30px_rgba(0,0,0,0.8)] supports-[backdrop-filter]:backdrop-blur dark:border-white/18 dark:bg-secondary/25">
        <div className="flex min-h-[3.25rem] items-center px-2 py-1">
          <Textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('chatInput.placeholder', { fallback: 'Sorunuzu yazın' })}
            className="max-h-[40vh] min-h-[2.75rem] flex-1 resize-none border-none bg-transparent p-0 text-sm leading-6 text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 sm:text-base"
            rows={1}
            disabled={isLoading}
          />
        </div>
        <div className="flex items-center gap-1">
          <TooltipProvider>
            <Tooltip delayDuration={150}>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant={useReasoner ? 'default' : 'secondary'}
                  size="sm"
                  disabled={isLoading}
                  aria-pressed={useReasoner}
                  aria-label={useReasoner ? reasonerActiveLabel : reasonerInactiveLabel}
                  className={cn('flex items-center gap-1 rounded-full px-3 transition', useReasoner ? 'shadow-sm' : 'bg-secondary/90 hover:bg-secondary')}
                  onClick={onToggleReasoner}
                >
                  <BrainCircuit className="h-4 w-4" />
                  <span className="hidden text-xs font-medium sm:inline">
                    {t('chatInput.reasonerButtonText', { fallback: 'Reasoner' })}
                  </span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs text-center text-xs sm:text-sm">
                {t('chatInput.reasonerTooltip', {
                  fallback: 'Enable deeper reasoning for more detailed but slightly slower answers.',
                })}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <Button
            type="submit"
            disabled={isLoading || !input.trim()}
            aria-label={t('chatInput.sendLabel', { fallback: 'Mesaj gönder' })}
            className="grid h-9 w-9 place-items-center rounded-full bg-primary text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50 sm:h-10 sm:w-10"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </form>
  );
};

export default ChatInputForm;
