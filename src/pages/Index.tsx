import React from 'react';

import ChatInputForm from '@/components/ChatInputForm';
import ChatMessage from '@/components/ChatMessage';
import ChatHistorySidebar from '@/components/ChatHistorySidebar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useChat, type Message } from '@/hooks/useChat';
import { useChatHistory } from '@/hooks/useChatHistory';
import { Sparkles, Shield, CheckCircle2, Info, MessageSquarePlus, Languages } from 'lucide-react';
import SettingsDialog from '@/components/SettingsDialog';
import { useUILanguage } from '@/providers/ui-language-context';
import { baseUiCopy } from '@/i18n/baseUiCopy';

const Index = () => {
  const { t, translateList, language: uiLanguage, getLanguageLabel } = useUILanguage();
  
  // Chat history management
  const {
    sessions,
    currentSessionId,
    createNewSession,
    updateSession,
    loadSessionMessages,
    switchToSession,
    deleteSession,
    clearAllHistory,
  } = useChatHistory();

  // Handle messages change for history tracking
  const handleMessagesChange = React.useCallback((messages: Message[]) => {
    // Create a new session if this is the first message and no session exists
    if (!currentSessionId && messages.length > 0) {
      const newSessionId = createNewSession();
      updateSession(newSessionId, messages);
    } else if (currentSessionId && messages.length > 0) {
      updateSession(currentSessionId, messages);
    }
  }, [currentSessionId, createNewSession, updateSession]);

  const {
    messages,
    input,
    setInput,
    handleSubmit,
    handleSampleQuestion,
    handleLuckyQuestion,
    startNewChat: originalStartNewChat,
    loadMessages,
    useReasoner,
    toggleReasoner,
    isLoading,
    isStreaming,
    statusMessage,
    foreign,
    requestForeignSupport,
    enableAutoTranslation,
    disableForeignSupport,
  } = useChat({ onMessagesChange: handleMessagesChange });

  // Enhanced startNewChat that creates a new session only if current chat has messages
  const startNewChat = React.useCallback(() => {
    // Only create a new session if there are messages in the current chat
    if (messages.length > 0) {
      originalStartNewChat();
      createNewSession();
    } else {
      // If no messages, just clear the input (essentially already in a new chat state)
      originalStartNewChat();
    }
  }, [originalStartNewChat, createNewSession, messages.length]);

  // Handle session selection
  const handleSelectSession = React.useCallback((sessionId: string) => {
    const loadedMessages = loadSessionMessages(sessionId);
    loadMessages(loadedMessages);
    switchToSession(sessionId);
  }, [loadSessionMessages, loadMessages, switchToSession]);

  const displayMessages = React.useMemo(
    () =>
      messages.filter(
        (message): message is Message & { role: 'user' | 'assistant' } =>
          message.role === 'user' || message.role === 'assistant',
      ),
    [messages],
  );

  const hasMessages = displayMessages.length > 0;
  const messagesEndRef = React.useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = React.useRef<HTMLDivElement | null>(null);
  const [isAutoScrollEnabled, setIsAutoScrollEnabled] = React.useState(true);
  const userScrollInteractionRef = React.useRef(false);
  const autoScrollEnabledRef = React.useRef(true);
  const lastUserMessageRef = React.useRef<HTMLDivElement | null>(null);
  const prevUserMessageCountRef = React.useRef(0);
  const [hasInitialisedUserCount, setHasInitialisedUserCount] = React.useState(false);
  const wheelInteractionTimeoutRef = React.useRef<number | null>(null);
  const [autoConsentOpen, setAutoConsentOpen] = React.useState(false);
  const [showTranslationNotification, setShowTranslationNotification] = React.useState(false);
  const sampleQuestions = React.useMemo(
    () => translateList('home.sampleQuestions', [...baseUiCopy.home.sampleQuestions]),
    [translateList],
  );
  const autoLanguageBullets = React.useMemo(
    () => translateList('dialogs.autoLanguage.bullets', [...baseUiCopy.dialogs.autoLanguage.bullets]),
    [translateList],
  );
  const autoLanguagePreface = React.useMemo(
    () => t('dialogs.autoLanguage.detectedPreface', {
      variables: { language: getLanguageLabel(uiLanguage) },
      fallback: '',
    }),
    [t, getLanguageLabel, uiLanguage],
  );

  const lastUserMessageIndex = React.useMemo(() => {
    for (let i = displayMessages.length - 1; i >= 0; i -= 1) {
      if (displayMessages[i]?.role === 'user') {
        return i;
      }
    }
    return -1;
  }, [displayMessages]);


  const userMessageCount = React.useMemo(
    () => displayMessages.reduce((acc, message) => (message.role === 'user' ? acc + 1 : acc), 0),
    [displayMessages],
  );

  const scrollUserMessageIntoView = React.useCallback(() => {
    const container = scrollContainerRef.current;
    const target = lastUserMessageRef.current;

    if (!container || !target) {
      return;
    }

    window.requestAnimationFrame(() => {
      const containerRect = container.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const offset = targetRect.top - containerRect.top;
      const desiredTop = Math.max(0, container.scrollTop + offset);
      container.scrollTo({ top: desiredTop, behavior: 'auto' });
    });
  }, []);

  // Handler for the "Turn on translation" button in rejection message
  const handleForeignSupportRequest = React.useCallback(() => {
    const shouldOpen = requestForeignSupport();
    if (shouldOpen) {
      setAutoConsentOpen(true);
    }
  }, [requestForeignSupport]);

  React.useEffect(() => {
    autoScrollEnabledRef.current = isAutoScrollEnabled;
  }, [isAutoScrollEnabled]);

  const disableAutoScroll = React.useCallback(() => {
    if (!autoScrollEnabledRef.current) {
      return;
    }
    autoScrollEnabledRef.current = false;
    setIsAutoScrollEnabled(false);
  }, []);

  React.useEffect(() => {
    if (isAutoScrollEnabled && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [displayMessages, isAutoScrollEnabled]);

  React.useEffect(() => {
    if (!hasInitialisedUserCount) {
      prevUserMessageCountRef.current = userMessageCount;
      setHasInitialisedUserCount(true);
      return;
    }

    if (userMessageCount > prevUserMessageCountRef.current) {
      prevUserMessageCountRef.current = userMessageCount;
      disableAutoScroll();
      userScrollInteractionRef.current = false;

      window.requestAnimationFrame(() => {
        scrollUserMessageIntoView();
      });
      return;
    }

    prevUserMessageCountRef.current = userMessageCount;
  }, [userMessageCount, disableAutoScroll, hasInitialisedUserCount, scrollUserMessageIntoView]);

  React.useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const DISABLE_THRESHOLD_PX = 32;
    const REENABLE_THRESHOLD_PX = 1;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      const distanceFromBottom = scrollHeight - (scrollTop + clientHeight);

      if (distanceFromBottom > DISABLE_THRESHOLD_PX && autoScrollEnabledRef.current) {
        userScrollInteractionRef.current = true;
        disableAutoScroll();
      }

      if (userScrollInteractionRef.current) {
        return;
      }

      if (!autoScrollEnabledRef.current && distanceFromBottom <= REENABLE_THRESHOLD_PX) {
        autoScrollEnabledRef.current = true;
        setIsAutoScrollEnabled(true);
      }
    };

    const handlePointerDown = () => {
      userScrollInteractionRef.current = true;
      disableAutoScroll();
    };

    const handlePointerUp = () => {
      userScrollInteractionRef.current = false;
      window.requestAnimationFrame(() => {
        const { scrollTop, scrollHeight, clientHeight } = container;
        const distanceFromBottom = scrollHeight - (scrollTop + clientHeight);
        if (!autoScrollEnabledRef.current && distanceFromBottom <= REENABLE_THRESHOLD_PX) {
          autoScrollEnabledRef.current = true;
          setIsAutoScrollEnabled(true);
        }
      });
    };

    const handleWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) > 0) {
        userScrollInteractionRef.current = true;
        disableAutoScroll();

        if (wheelInteractionTimeoutRef.current) {
          window.clearTimeout(wheelInteractionTimeoutRef.current);
        }

        wheelInteractionTimeoutRef.current = window.setTimeout(() => {
          userScrollInteractionRef.current = false;
          const { scrollTop, scrollHeight, clientHeight } = container;
          const distanceFromBottom = scrollHeight - (scrollTop + clientHeight);
          if (!autoScrollEnabledRef.current && distanceFromBottom <= REENABLE_THRESHOLD_PX) {
            autoScrollEnabledRef.current = true;
            setIsAutoScrollEnabled(true);
          }
        }, 200);
      }
    };

    const handleTouchStart = () => {
      userScrollInteractionRef.current = true;
      disableAutoScroll();
    };

    const handleTouchEnd = () => {
      userScrollInteractionRef.current = false;
      window.requestAnimationFrame(() => {
        const { scrollTop, scrollHeight, clientHeight } = container;
        const distanceFromBottom = scrollHeight - (scrollTop + clientHeight);
        if (!autoScrollEnabledRef.current && distanceFromBottom <= REENABLE_THRESHOLD_PX) {
          autoScrollEnabledRef.current = true;
          setIsAutoScrollEnabled(true);
        }
      });
    };

    container.addEventListener('scroll', handleScroll);
    container.addEventListener('pointerdown', handlePointerDown, { passive: true });
    container.addEventListener('pointerup', handlePointerUp, { passive: true });
    container.addEventListener('pointercancel', handlePointerUp, { passive: true });
    container.addEventListener('wheel', handleWheel, { passive: true });
    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchend', handleTouchEnd, { passive: true });
    container.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    return () => {
      if (wheelInteractionTimeoutRef.current) {
        window.clearTimeout(wheelInteractionTimeoutRef.current);
        wheelInteractionTimeoutRef.current = null;
      }
      container.removeEventListener('scroll', handleScroll);
      container.removeEventListener('pointerdown', handlePointerDown);
      container.removeEventListener('pointerup', handlePointerUp);
      container.removeEventListener('pointercancel', handlePointerUp);
      container.removeEventListener('wheel', handleWheel);
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchend', handleTouchEnd);
      container.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [disableAutoScroll, hasMessages]);

  React.useEffect(() => {
    if (!hasMessages) {
      setIsAutoScrollEnabled(true);
      userScrollInteractionRef.current = false;
      prevUserMessageCountRef.current = 0;
      setHasInitialisedUserCount(false);
    }
  }, [hasMessages]);

  React.useEffect(() => {
    if (foreign.enabled) {
      setShowTranslationNotification(true);
    }
  }, [foreign.enabled]);

  const translationBadgeLabel = React.useMemo(
    () => (foreign.autoMode
      ? t('home.translationNotification.badgeAuto')
      : t('home.translationNotification.badgeTranslation')),
    [foreign.autoMode, t],
  );

  const translationStatusLabel = React.useMemo(() => {
    if (foreign.language) {
      const suffix = foreign.languageCode ? ` (${foreign.languageCode.toUpperCase()})` : '';
      return `${foreign.language}${suffix}`;
    }
    return foreign.autoMode
      ? t('home.translationNotification.activeAuto')
      : t('home.translationNotification.activeTranslation');
  }, [foreign.language, foreign.languageCode, foreign.autoMode, t]);

  return (
    <div className="flex h-dvh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between px-3 py-2.5 sm:px-6 sm:py-3">
          {/* Left side - Chat History + Title */}
          <div className="flex items-center gap-2">
            <ChatHistorySidebar
              sessions={sessions}
              currentSessionId={currentSessionId}
              onNewChat={startNewChat}
              onSelectSession={handleSelectSession}
              onDeleteSession={deleteSession}
              onClearAll={clearAllHistory}
            />
            <button
              onClick={startNewChat}
              className="group transition-opacity hover:opacity-80"
              aria-label={t('navigation.resetChat', { fallback: 'Ana sayfaya dön' })}
            >
              <h1 
                className="text-lg font-semibold tracking-tight text-foreground sm:text-xl md:text-2xl"
                style={{ fontFamily: '"Playfair Display", "Cormorant Garamond", serif' }}
              >
                {t('app.title')}
              </h1>
            </button>
          </div>

          {/* Right side - Language Switch + New Chat + Settings */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            {/* Language Matching Toggle */}
            <Button
              variant={foreign.autoMode ? "default" : "ghost"}
              size="icon"
              onClick={() => {
                if (foreign.autoMode) {
                  disableForeignSupport();
                } else {
                  setAutoConsentOpen(true);
                }
              }}
              className="h-8 w-8 sm:h-9 sm:w-9"
              aria-label={t('navigation.languageMatching.label')}
              title={t('navigation.languageMatching.description')}
            >
              <Languages className="h-4 w-4 sm:h-5 sm:w-5" />
            </Button>

            {/* New Chat Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={startNewChat}
              className="h-8 w-8 sm:h-9 sm:w-9"
              aria-label={t('navigation.newChat', { fallback: 'Yeni Sohbet' })}
              title={t('navigation.newChat', { fallback: 'Yeni Sohbet' })}
            >
              <MessageSquarePlus className="h-4 w-4 sm:h-5 sm:w-5" />
            </Button>

            {/* Settings */}
            <SettingsDialog />
          </div>
        </div>
      </header>

      {hasMessages ? (
        <main className="relative flex min-h-0 flex-1 flex-col">
          <div className="flex-1 overflow-y-auto" ref={scrollContainerRef}>
            <div className="mx-auto flex w-full max-w-4xl flex-col gap-3 px-3 pb-6 pt-3 sm:gap-4 sm:px-6 sm:pb-8 sm:pt-4">
              {displayMessages.map((message, index) => {
                const showForeignCta = !foreign.enabled && Boolean(message.metadata?.foreign_support_offer);
                return (
                  <ChatMessage
                    key={`${message.role}-${index}`}
                    message={message}
                    isLastMessage={index === displayMessages.length - 1}
                    isLoading={isLoading}
                    isStreaming={isStreaming}
                    statusMessage={statusMessage}
                    showForeignSupportCta={showForeignCta && index === displayMessages.length - 1}
                    foreignConsentLoading={foreign.consentLoading}
                    onForeignSupportRequest={showForeignCta ? handleForeignSupportRequest : undefined}
                    ref={(node) => {
                      if (index === lastUserMessageIndex) {
                        lastUserMessageRef.current = node;
                      } else if (lastUserMessageRef.current === node) {
                        lastUserMessageRef.current = null;
                      }
                    }}
                  />
                );
              })}

              <div ref={messagesEndRef} />
            </div>
          </div>
          <div className="bg-transparent">
            <div className="mx-auto w-full max-w-4xl px-3 pb-4 pt-3 sm:px-4 sm:pb-6 sm:pt-4 sm:transform sm:-translate-x-2">
              {foreign.enabled && showTranslationNotification && (
                <div className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary/5 px-2.5 py-1.5 text-primary sm:mb-3 sm:px-3 sm:py-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="border-primary/40 text-[10px] font-medium text-primary sm:text-xs">
                      {translationBadgeLabel}
                    </Badge>
                    <span className="text-[10px] font-medium text-primary/90 sm:text-xs">
                      {translationStatusLabel}
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-[10px] text-primary/70 hover:text-primary sm:text-xs"
                    onClick={() => setShowTranslationNotification(false)}
                    aria-label={t('general.close')}
                  >
                    ✕
                  </Button>
                </div>
              )}
              <ChatInputForm
                input={input}
                isLoading={isLoading}
                setInput={setInput}
                handleSubmit={handleSubmit}
                useReasoner={useReasoner}
                onToggleReasoner={toggleReasoner}
                className="w-full"
              />
            </div>
          </div>
        </main>
      ) : (
        <main className="flex flex-1 flex-col items-center justify-center px-3 py-6 sm:px-6 sm:py-12">
          <div className="mx-auto w-full max-w-xl space-y-4 text-center sm:space-y-6">
            <div className="space-y-2 sm:space-y-3">
              <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground sm:text-sm">{t('home.hero.badgeLabel')}</p>
              <h2 className="text-xl font-semibold text-foreground sm:text-2xl md:text-3xl">
                {t('home.hero.greeting')}
              </h2>
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {t('home.hero.description')}
              </p>
            </div>
            <div className="space-y-2.5 text-left sm:space-y-3">
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground sm:text-xs">
                {t('home.hero.suggestionLabel')}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {sampleQuestions.map((question) => (
                  <Button
                    key={question}
                    variant="secondary"
                    disabled={isLoading}
                    onClick={() => handleSampleQuestion(question)}
                    className="h-auto min-h-[44px] justify-start whitespace-normal rounded-xl px-3 py-2.5 text-left text-xs leading-snug shadow-sm transition hover:shadow-md active:scale-[0.98] sm:px-4 sm:py-3 sm:text-sm sm:leading-6"
                  >
                    {question}
                  </Button>
                ))}
              </div>
            </div>
            <div className="flex flex-col items-stretch gap-2.5 sm:flex-row sm:items-center sm:justify-center sm:gap-3">
              <Button
                type="button"
                onClick={handleLuckyQuestion}
                disabled={isLoading}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium shadow-sm transition hover:shadow-md active:scale-[0.98]"
              >
                <Sparkles className="h-4 w-4" />
                {t('home.hero.luckyButton')}
              </Button>
            </div>
            {foreign.enabled && showTranslationNotification && (
              <div className="mx-auto w-full max-w-xl">
                <div className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary/5 px-2.5 py-1.5 text-primary sm:mb-3 sm:px-3 sm:py-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="border-primary/40 text-[10px] font-medium text-primary sm:text-xs">
                      {translationBadgeLabel}
                    </Badge>
                    <span className="text-[10px] font-medium text-primary/90 sm:text-xs">
                      {translationStatusLabel}
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-[10px] text-primary/70 hover:text-primary sm:text-xs"
                    onClick={() => setShowTranslationNotification(false)}
                    aria-label={t('general.close')}
                  >
                    ✕
                  </Button>
                </div>
              </div>
            )}
            <ChatInputForm
              input={input}
              isLoading={isLoading}
              setInput={setInput}
              handleSubmit={handleSubmit}
              useReasoner={useReasoner}
              onToggleReasoner={toggleReasoner}
              className="w-full"
            />
          </div>
        </main>
      )}

      <Dialog open={autoConsentOpen} onOpenChange={setAutoConsentOpen}>
        <DialogContent className="mx-auto w-[calc(100%-2rem)] max-w-[420px] gap-0 p-0 sm:w-full sm:max-w-[440px]">
          <div className="border-b border-border/50 px-4 pb-3 pt-4 sm:px-5 sm:pb-4 sm:pt-5">
            <DialogHeader className="space-y-1.5">
              <DialogTitle className="text-center text-base font-semibold sm:text-lg">
                {t('dialogs.autoLanguage.title')}
              </DialogTitle>
              <DialogDescription className="text-center text-[10px] leading-relaxed text-muted-foreground sm:text-xs">
                {t('dialogs.autoLanguage.description')}
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="max-h-[50vh] space-y-2.5 overflow-y-auto px-4 py-3 sm:max-h-[55vh] sm:space-y-3 sm:px-5 sm:py-4">
            {autoLanguagePreface && (
              <div className="rounded-lg border border-primary/20 bg-primary/5 px-3 py-2">
                <p className="text-[10px] leading-relaxed text-foreground sm:text-xs">
                  {autoLanguagePreface}
                </p>
              </div>
            )}
            
            <div className="space-y-2">
              <p className="text-[10px] font-medium text-foreground sm:text-xs">
                {t('dialogs.autoLanguage.acknowledgementIntro')}
              </p>
              <div className="space-y-2 rounded-lg border border-border/50 bg-muted/30 p-3 sm:p-3.5">
                {autoLanguageBullets.map((bullet, index) => (
                  <div key={bullet} className="flex items-start gap-2.5">
                    <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
                      {index + 1}
                    </div>
                    <p className="text-[10px] leading-relaxed text-foreground sm:text-xs">{bullet}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-green-500/20 bg-green-500/5 px-3 py-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600 dark:text-green-500" />
              <p className="text-[10px] leading-snug text-foreground sm:text-xs">
                {t('dialogs.autoLanguage.smartFeature')}
              </p>
            </div>
          </div>

          <div className="border-t border-border/50 bg-muted/10 px-4 py-3 sm:px-5 sm:py-3.5">
            <DialogFooter>
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setAutoConsentOpen(false)} 
                className="min-h-[42px] text-xs sm:min-h-[44px] sm:text-sm"
              >
                {t('general.cancel')}
              </Button>
              <Button
                type="button"
                onClick={() => {
                  enableAutoTranslation();
                  setAutoConsentOpen(false);
                }}
                className="min-h-[42px] text-xs sm:min-h-[44px] sm:text-sm"
              >
                {t('dialogs.autoLanguage.enableAction')}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
};

export default Index;
