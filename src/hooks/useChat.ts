import { useState, useCallback, useMemo, useRef, useEffect, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useUILanguage } from '@/providers/ui-language-context';

// Defining the shape of a message for type safety
export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  metadata?: Record<string, unknown>;
}

// Defining the public interface of our hook
export interface UseChatOptions {
  initialMessages?: Message[];
  api?: string;
}

type SubmitOptions = {
  event?: FormEvent<HTMLFormElement>;
  messageOverride?: string;
};

type ForeignSupportMode = 'off' | 'auto';

type StreamPayload = {
  status?: string;
  message?: unknown;
  metadata?: Record<string, unknown>;
  content?: string;
};

interface ConsentParagraph {
  text: string;
  response_language: string;
  response_language_code?: string;
  translated_from?: string | null;
  translated_from_code?: string | null;
}

export interface ForeignConsentBundle {
  detected_language?: string | null;
  detected_language_code?: string | null;
  detected_language_label?: string | null;
  disclaimer: ConsentParagraph;
  acknowledgement: ConsentParagraph;
  decline: ConsentParagraph;
  language_context?: Record<string, unknown> | null;
}

export interface ForeignSupportState {
  enabled: boolean;
  mode: ForeignSupportMode;
  autoMode: boolean;
  language: string | null;
  languageCode: string | null;
  languageContext: Record<string, unknown> | null;
  offerActive: boolean;
  consentOpen: boolean;
  consentBundle: ForeignConsentBundle | null;
  consentLoading: boolean;
  consentError: string | null;
}

export interface UseChatWithHistoryOptions extends UseChatOptions {
  onMessagesChange?: (messages: Message[]) => void;
}

export const useChat = ({
  initialMessages = [],
  // Public build: use an optional Vite env value, otherwise rely on the same-origin API path.
  api = (import.meta.env.VITE_API_URL as string | undefined) ?? '',
  onMessagesChange,
}: UseChatWithHistoryOptions = {}) => {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Notify parent about messages changes for history tracking
  useEffect(() => {
    if (onMessagesChange) {
      onMessagesChange(messages);
    }
  }, [messages, onMessagesChange]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [useReasoner, setUseReasoner] = useState(false);
  const [foreignMode, setForeignMode] = useState<ForeignSupportMode>('off');
  const foreignEnabled = foreignMode !== 'off';
  const isForeignAutoMode = foreignMode === 'auto';
  const { t, language: uiLanguage } = useUILanguage();
  const [foreignLanguage, setForeignLanguage] = useState<string | null>(null);
  const [foreignLanguageCode, setForeignLanguageCode] = useState<string | null>(null);
  const [foreignLanguageContext, setForeignLanguageContext] = useState<Record<string, unknown> | null>(null);
  const [foreignOfferActive, setForeignOfferActive] = useState(false);
  const [foreignConsentOpen, setForeignConsentOpen] = useState(false);
  const [foreignConsentLoading, setForeignConsentLoading] = useState(false);
  const [foreignConsentError, setForeignConsentError] = useState<string | null>(null);
  const [foreignConsentBundle, setForeignConsentBundle] = useState<ForeignConsentBundle | null>(null);

  const copy = useMemo(() => ({
    validation: {
      emptyQuestion: t('chat.validation.emptyQuestion'),
    },
    status: {
      foreignAuto: t('chat.status.foreignAuto'),
      reasoner: t('chat.status.reasoner'),
      default: t('chat.status.default'),
      lucky: t('chat.status.lucky'),
    },
    streaming: {
      translationActive: t('chat.streaming.translationActive'),
      composing: t('chat.streaming.composing'),
    },
    errors: {
      emptyResponse: t('chat.errors.emptyResponse'),
      rejectionFallback: t('chat.errors.rejectionFallback'),
      unknownServer: t('chat.errors.unknownServer'),
      connection: t('chat.errors.connection'),
      consentFetch: t('chat.errors.consentFetch'),
      translationPrepare: t('chat.errors.translationPrepare'),
      suggestionFetch: t('chat.errors.suggestionFetch'),
      suggestionInvalid: t('chat.errors.suggestionInvalid'),
      suggestion: t('chat.errors.suggestion'),
    },
    toast: {
      translationAlreadyEnabled: t('chat.toast.translationAlreadyEnabled'),
      translationAlreadyDisabled: t('chat.toast.translationAlreadyDisabled'),
      noPendingMessage: t('chat.toast.noPendingMessage'),
      translationEnabled: t('chat.toast.translationEnabled'),
      autoEnabled: t('chat.toast.autoEnabled'),
      autoDisabled: t('chat.toast.autoDisabled'),
    },
  }), [t]);

  const pendingForeignRequestRef = useRef<{ messages: Message[]; userMessage: string } | null>(null);

  const normalizedApi = useMemo(() => {
    if (!api) return '';
    return api.trim().replace(/\/+$/, '');
  }, [api]);

  const apiBase = useMemo(() => {
    if (!normalizedApi) return '';
    const suffix = '/query';
    return normalizedApi.endsWith(suffix) ? normalizedApi.slice(0, -suffix.length) : normalizedApi;
  }, [normalizedApi]);

  // [MULTILINGUAL CORE v3.0] All queries now go through /core/query or /query
  // Foreign pipeline has been deprecated and removed
  const coreQueryEndpoint = useMemo(() => {
    if (apiBase) return `${apiBase}/query`;
    if (normalizedApi) return normalizedApi;
    return '/query';
  }, [apiBase, normalizedApi]);

  const submitMessage = useCallback(async ({ event, messageOverride }: SubmitOptions = {}) => {
    if (event) event.preventDefault();

    const contentSource = messageOverride ?? input;
    const userMessageContent = contentSource.trim();
    if (!userMessageContent) {
      toast.error(copy.validation.emptyQuestion);
      return;
    }

    const userMessage: Message = { role: 'user', content: userMessageContent };
    const requestMessages: Message[] = [...messages, userMessage];
    pendingForeignRequestRef.current = { messages: requestMessages, userMessage: userMessageContent };

    setMessages(prev => [...prev, userMessage, { role: 'assistant', content: '' }]);
    setInput('');
    setIsLoading(true);
    setIsStreaming(false);
    setError(null);
    setForeignOfferActive(false);
    setForeignConsentOpen(false);
    setForeignConsentError(null);
    if (!foreignEnabled) {
      setForeignConsentBundle(null);
    }
    const statusText = foreignEnabled
      ? copy.status.foreignAuto
      : (useReasoner ? copy.status.reasoner : copy.status.default);
    setStatusMessage(statusText);

    try {
      // [MULTILINGUAL CORE v3.0] All queries now use the same endpoint
      // Language handling is done via language_context parameter
      const requestUrl = coreQueryEndpoint;

      const payload: Record<string, unknown> = {
        messages: requestMessages,
        use_reasoner: useReasoner,
      };

      // Build language_context for all requests
      if (foreignEnabled) {
        // Foreign mode is enabled - set auto translation
        const contextPayload: Record<string, unknown> = {
          translation_mode: 'auto',
          auto_detect_language: true,
        };

        if (isForeignAutoMode) {
          // Auto mode: let backend detect language completely
          // Do NOT include any language hints, let backend detect from query
          // Backend will detect language from the message content
        } else {
          // Manual mode: use specified language from previous detection
          if (foreignLanguageCode) {
            contextPayload.requested_language_code = foreignLanguageCode;
            contextPayload.response_language_code = foreignLanguageCode;
            const translationRequired = foreignLanguageCode !== 'tr';
            contextPayload.translation_required = translationRequired;
          }
          if (foreignLanguage) {
            contextPayload.requested_language_label = foreignLanguage;
            contextPayload.response_language_label = foreignLanguage;
          }
        }

        payload.language_context = contextPayload;
      } else {
        // Foreign mode is OFF - Turkish only
        payload.language_context = {
          translation_mode: 'off',
          auto_detect_language: false,
          requested_language_code: 'tr',
          requested_language_label: 'Turkish',
          response_language_code: 'tr',
          response_language_label: 'Turkish',
          translation_required: false,
          processing_language_code: 'tr',
          processing_language_label: 'Turkish',
        };
      }

      const response = await fetch(requestUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.body) {
        throw new Error(copy.errors.emptyResponse);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      const handleStreamData = (raw: unknown) => {
        if (!raw || typeof raw !== 'object') {
          return;
        }

        const data = raw as StreamPayload;
        const metadata = data?.metadata;
        if (metadata && typeof metadata === 'object') {
          const languageContext = (metadata as Record<string, unknown>).language_context;
          if (languageContext && typeof languageContext === 'object') {
            const contextObject = languageContext as Record<string, unknown>;
            setForeignLanguageContext(contextObject);
            
            // Only update foreignMode from backend if user hasn't explicitly disabled it
            // We check the current foreignMode state to preserve user's preference
            const contextMode = typeof contextObject.translation_mode === 'string'
              ? contextObject.translation_mode
              : undefined;
            
            // Don't override user's explicit 'off' setting with backend's suggestion
            // Only update if:
            // 1. Mode is changing from off to auto (user enabled it)
            // 2. Backend confirms the mode we already have
            if (contextMode === 'auto' && foreignMode !== 'off') {
              setForeignMode('auto');
            } else if (contextMode === 'off' && foreignMode === 'off') {
              setForeignMode('off');
            }
            // If user has foreignMode='off' but backend sends 'auto', ignore it
            // This preserves user's preference

            const requestedLabel = typeof contextObject.requested_language_label === 'string'
              ? contextObject.requested_language_label
              : undefined;
            const responseLabel = typeof contextObject.response_language_label === 'string'
              ? contextObject.response_language_label
              : undefined;
            const requestedCode = typeof contextObject.requested_language_code === 'string'
              ? contextObject.requested_language_code
              : undefined;
            const responseCode = typeof contextObject.response_language_code === 'string'
              ? contextObject.response_language_code
              : undefined;
            const updateLanguage = Boolean((metadata as Record<string, unknown>).translation_pipeline)
              || Boolean(contextObject.translation_required)
              || foreignEnabled;

            if (updateLanguage) {
              if (requestedLabel) {
                setForeignLanguage(requestedLabel);
              } else if (responseLabel) {
                setForeignLanguage(responseLabel);
              }

              const resolvedCode = requestedCode ?? responseCode;
              if (resolvedCode) {
                setForeignLanguageCode(resolvedCode.toLowerCase());
              }
            }
          }
        }

        if (data.status === 'done') {
          setMessages(prev => prev.map((msg, index) => {
            if (index === prev.length - 1 && msg.role === 'assistant') {
              // Don't override content if it's already there (from streaming)
              // Only use data.content if it exists and current content is empty
              const shouldUpdateContent = typeof data.content === 'string' && data.content && !msg.content;
              const newContent = shouldUpdateContent ? data.content : msg.content;
              
              return {
                ...msg,
                content: newContent,
                // Merge metadata, with data.metadata taking precedence (especially for sources)
                metadata: { ...msg.metadata, ...(data.metadata || {}) },
              };
            }
            return msg;
          }));
          pendingForeignRequestRef.current = null;
          setForeignOfferActive(false);
        } else if (data.status === 'streaming_started') {
          setIsStreaming(true);
          const translationPipelineActive = Boolean(data.metadata?.translation_pipeline);
          setStatusMessage(translationPipelineActive ? copy.streaming.translationActive : copy.streaming.composing);
          setMessages(prev => prev.map((msg, index) => (
            index === prev.length - 1 && msg.role === 'assistant'
              ? { ...msg, metadata: { ...msg.metadata, ...data.metadata } }
              : msg
          )));
        } else if (data.status === 'streaming') {
          setMessages(prev => prev.map((msg, index) => (
            index === prev.length - 1 && msg.role === 'assistant'
              ? { ...msg, content: msg.content + data.content }
              : msg
          )));
        } else if (data.status === 'rejected') {
          const rejectionMetadata: Record<string, unknown> = {
            generator: 'guardian',
            model: 'guardian',
            ...(data.metadata ?? {}),
          };
          const messageText: string = typeof data.message === 'string' ? data.message : copy.errors.rejectionFallback;
          const languageSupportedFlag = rejectionMetadata.language_supported as boolean | undefined;
          const rejectionType = rejectionMetadata.rejection_type as string | undefined;
          const offerForeignSupport = foreignMode === 'off' && (
            languageSupportedFlag === false ||
            rejectionType === 'language_guard' ||
            /only assist in turkish/i.test(messageText)
          );

          if (offerForeignSupport) {
            rejectionMetadata.foreign_support_offer = true;
            setForeignOfferActive(true);
            const detectedLabelRaw =
              typeof rejectionMetadata.detected_language_label === 'string'
                ? (rejectionMetadata.detected_language_label as string).trim()
                : undefined;
            const detectedRaw =
              typeof rejectionMetadata.detected_language === 'string'
                ? (rejectionMetadata.detected_language as string).trim()
                : undefined;
            const detectedCodeRaw =
              typeof rejectionMetadata.detected_language_code === 'string'
                ? (rejectionMetadata.detected_language_code as string).trim().toLowerCase()
                : undefined;

            if (detectedLabelRaw) {
              setForeignLanguage(detectedLabelRaw);
            } else if (detectedRaw) {
              setForeignLanguage(detectedRaw);
            }

            if (detectedCodeRaw) {
              setForeignLanguageCode(detectedCodeRaw);
            } else if (detectedRaw) {
              setForeignLanguageCode(detectedRaw.toLowerCase());
            }

            if (rejectionMetadata.language_context && typeof rejectionMetadata.language_context === 'object') {
              setForeignLanguageContext(rejectionMetadata.language_context as Record<string, unknown>);
            }
          } else {
            setForeignOfferActive(false);
            pendingForeignRequestRef.current = null;
          }

          setMessages(prev => {
            const updated = prev.slice(0, -1);
            updated.push({
              role: 'assistant',
              content: messageText,
              metadata: rejectionMetadata,
            });
            return updated;
          });
          setStatusMessage('');
        } else if (data.status === 'error') {
          pendingForeignRequestRef.current = null;
          const errorMessage = typeof data.message === 'string' ? data.message : copy.errors.unknownServer;
          throw new Error(errorMessage);
        } else if (data.status) {
          // Backend can send either 'message' (legacy) or 'messageKey' (i18n)
          const payload = data as Record<string, unknown>;
          const messageKey = typeof payload.messageKey === 'string' ? payload.messageKey : undefined;
          const message = typeof payload.message === 'string' ? payload.message : undefined;
          
          if (messageKey) {
            // Use i18n key to get localized message
            const localizedMessage = t(messageKey);
            setStatusMessage(localizedMessage);
          } else if (message) {
            // Legacy: Backend sends pre-translated message
            setStatusMessage(message);
          }
        }
      };
      
      const processBuffer = () => {
        let boundary = buffer.indexOf('\n\n');
        while (boundary !== -1) {
          const message = buffer.substring(0, boundary);
          buffer = buffer.substring(boundary + 2);

          if (message.startsWith('data:')) {
            const jsonStr = message.replace('data: ', '').trim();
            if (jsonStr) {
              try {
                const data = JSON.parse(jsonStr);
                handleStreamData(data);
              } catch (err) {
                console.error('Error parsing JSON from stream:', jsonStr, err);
              }
            }
          }
          boundary = buffer.indexOf('\n\n');
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        processBuffer();
      }

      if (buffer.trim()) {
        const finalMessage = buffer.replace('data: ', '').trim();
        if (finalMessage) {
          try {
            const data = JSON.parse(finalMessage);
            handleStreamData(data);
          } catch (e) {
            console.error('Error parsing final chunk:', finalMessage, e);
          }
        }
      }

    } catch (err) {
      const e = err instanceof Error ? err : new Error(copy.errors.connection);
      pendingForeignRequestRef.current = null;
      setForeignOfferActive(false);
      setError(e);
      setMessages(prev => {
        const updated = [...prev];
        const lastMessage = updated[updated.length - 1];
        if (lastMessage?.role === 'assistant' && lastMessage.content === '') {
          lastMessage.content = `Error: ${e.message}`;
        } else {
          updated.push({ role: 'assistant', content: `Error: ${e.message}` });
        }
        return updated;
      });
      toast.error(e.message);
    } finally {
      setIsLoading(false);
      setIsStreaming(false);
      setStatusMessage('');
    }
  }, [
    input,
    messages,
    normalizedApi,
    api,
    coreQueryEndpoint,
    foreignMode,
    foreignEnabled,
    isForeignAutoMode,
    foreignLanguage,
    foreignLanguageCode,
    foreignLanguageContext,
    useReasoner,
    copy,
  ]);

  const handleSubmit = useCallback((e?: FormEvent<HTMLFormElement>) => {
    void submitMessage({ event: e });
  }, [submitMessage]);

  const handleSampleQuestion = useCallback((question: string) => {
    if (isLoading) return;
    void submitMessage({ messageOverride: question });
  }, [submitMessage, isLoading]);

  const requestForeignSupport = useCallback(() => {
    if (foreignMode !== 'off') {
      toast.info(copy.toast.translationAlreadyEnabled);
      return false;
    }

    const pending = pendingForeignRequestRef.current;
    if (!pending) {
      toast.error(copy.toast.noPendingMessage);
      return false;
    }

    // Signal that the auto consent dialog should be opened
    // The actual enabling happens in enableAutoTranslation callback
    return true;
  }, [foreignMode, copy]);

  const confirmForeignSupport = useCallback(() => {
    setForeignConsentOpen(false);
    setForeignConsentBundle(null);
    setForeignConsentError(null);
    
    // Enable auto mode instead of manual
    setForeignMode('auto');
    setForeignOfferActive(false);
    
    // Clear any language-specific context for auto mode
    setForeignLanguage(null);
    setForeignLanguageCode(null);
    setForeignLanguageContext(prev => {
      const base: Record<string, unknown> = prev ? { ...prev } : {};
      delete base.requested_language_code;
      delete base.requested_language_label;
      delete base.response_language_code;
      delete base.response_language_label;
      delete base.translation_required;
      delete base.translation_requested_language;
      delete base.translation_requested_language_code;
      base.translation_mode = 'auto';
      base.auto_detect_language = true;
      return base;
    });

    const pending = pendingForeignRequestRef.current;
    if (pending) {
      setMessages(prev => {
        const updated = [...prev];
        const lastAssistant = updated[updated.length - 1];
        if (lastAssistant?.role === 'assistant' && lastAssistant.metadata?.foreign_support_offer) {
          updated.pop();
        }
        const lastUser = updated[updated.length - 1];
        if (lastUser?.role === 'user' && lastUser.content === pending.userMessage) {
          updated.pop();
        }
        return updated;
      });
      setInput(pending.userMessage);
    }

    pendingForeignRequestRef.current = null;
    toast.success(copy.toast.autoEnabled);
  }, [setInput, copy, setMessages]);

  const enableAutoTranslation = useCallback(() => {
    setForeignConsentError(null);
    setForeignMode('auto');
    setForeignOfferActive(false);
    setForeignLanguage(null);
    setForeignLanguageCode(null);
    setForeignLanguageContext(prev => {
      const base: Record<string, unknown> = prev ? { ...prev } : {};
      delete base.requested_language_code;
      delete base.requested_language_label;
      delete base.response_language_code;
      delete base.response_language_label;
      delete base.translation_required;
      delete base.translation_requested_language;
      delete base.translation_requested_language_code;
      return {
        ...base,
        translation_mode: 'auto',
        auto_detect_language: true,
      };
    });

    // If there's a pending foreign request, restore the user's message
    const pending = pendingForeignRequestRef.current;
    if (pending) {
      // Remove rejection message and restore user input
      setMessages(prev => {
        const updated = [...prev];
        const lastAssistant = updated[updated.length - 1];
        if (lastAssistant?.role === 'assistant' && lastAssistant.metadata?.foreign_support_offer) {
          updated.pop();
        }
        const lastUser = updated[updated.length - 1];
        if (lastUser?.role === 'user' && lastUser.content === pending.userMessage) {
          updated.pop();
        }
        return updated;
      });
      setInput(pending.userMessage);
      pendingForeignRequestRef.current = null;
    }

    toast.success(copy.toast.autoEnabled);
  }, [copy, setInput, setMessages]);

  const disableForeignSupport = useCallback(() => {
    // Use setForeignMode callback to get the most recent value
    // This avoids stale closure issues
    setForeignMode(currentMode => {
      console.log('[disableForeignSupport] Current foreignMode:', currentMode);
      
      if (currentMode === 'off') {
        console.log('[disableForeignSupport] Already disabled, showing toast');
        toast.info(copy.toast.translationAlreadyDisabled);
        return currentMode; // Don't change state
      }
      
      console.log('[disableForeignSupport] Disabling foreign support');
      toast.success(copy.toast.autoDisabled);
      return 'off'; // Change to off
    });
    
    // Clean up related state
    setForeignLanguage(null);
    setForeignLanguageCode(null);
    setForeignLanguageContext(null);
    setForeignOfferActive(false);
    pendingForeignRequestRef.current = null;
  }, [copy]);

  const handleLuckyQuestion = useCallback(async () => {
    if (isLoading) return;

    // Determine the language for the lucky question
    // Priority: UI language > foreign mode language > Turkish default
    let questionLang = 'tr'; // default to Turkish
    
    if (uiLanguage !== 'tr') {
      // User has a non-Turkish UI language selected, use that
      questionLang = uiLanguage;
    } else if (foreignEnabled && foreignLanguageCode) {
      // UI is Turkish but foreign mode is active with a specific language
      questionLang = foreignLanguageCode;
    } else if (foreignEnabled) {
      // UI is Turkish, foreign mode is active but no specific language yet
      // Default to English for auto mode
      questionLang = 'en';
    }
    // Otherwise: Turkish UI, no foreign mode → use Turkish (default)

    const langParam = `?lang=${questionLang}`;
    console.log('[Lucky Question] uiLanguage:', uiLanguage, 'foreignEnabled:', foreignEnabled, 'foreignLanguageCode:', foreignLanguageCode, 'questionLang:', questionLang);
    
    const suggestionEndpoint = apiBase
      ? `${apiBase}/suggest-question${langParam}`
      : (normalizedApi ? `${normalizedApi}/suggest-question${langParam}` : `/suggest-question${langParam}`);

    setIsLoading(true);
    setStatusMessage(copy.status.lucky);

    try {
      const response = await fetch(suggestionEndpoint);
      if (!response.ok) {
        throw new Error(copy.errors.suggestionFetch);
      }

      const data = await response.json();
      const suggestedQuestion = typeof data.question === 'string' ? data.question.trim() : '';
      if (!suggestedQuestion) {
        throw new Error(copy.errors.suggestionInvalid);
      }

      await submitMessage({ messageOverride: suggestedQuestion });
    } catch (err) {
      const error = err instanceof Error ? err : new Error(copy.errors.suggestion);
      setError(error);
      setStatusMessage('');
      setIsLoading(false);
      setIsStreaming(false);
      toast.error(error.message);
    }
  }, [apiBase, normalizedApi, submitMessage, isLoading, foreignEnabled, foreignLanguageCode, uiLanguage, copy]);

  const toggleReasoner = useCallback(() => {
    setUseReasoner(prev => !prev);
  }, []);

  const foreignState: ForeignSupportState = {
    enabled: foreignEnabled,
    mode: foreignMode,
    autoMode: isForeignAutoMode,
    language: foreignLanguage,
    languageCode: foreignLanguageCode,
    languageContext: foreignLanguageContext,
    offerActive: foreignOfferActive,
    consentOpen: foreignConsentOpen,
    consentBundle: foreignConsentBundle,
    consentLoading: foreignConsentLoading,
    consentError: foreignConsentError,
  };

  // Function to start a new chat (reset conversation)
  const startNewChat = useCallback(() => {
    setMessages([]);
    setInput('');
    setIsStreaming(false);
    setIsLoading(false);
    setStatusMessage('');
  }, [setMessages, setInput]);

  // Function to load messages from history
  const loadMessages = useCallback((loadedMessages: Message[]) => {
    setMessages(loadedMessages);
    setInput('');
    setIsStreaming(false);
    setIsLoading(false);
    setStatusMessage('');
  }, []);

  return {
    messages,
    input,
    setInput,
    handleSubmit,
    handleSampleQuestion,
    handleLuckyQuestion,
    startNewChat,
    loadMessages,
    useReasoner,
    toggleReasoner,
    isLoading,
    isStreaming,
    error,
    statusMessage,
    foreign: foreignState,
    requestForeignSupport,
    enableAutoTranslation,
    disableForeignSupport,
  };
};
