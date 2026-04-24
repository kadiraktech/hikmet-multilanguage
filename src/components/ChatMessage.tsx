import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import CitationBadge from '@/components/CitationBadge';
import SourceSheet, { type Source as SourceType, type SourceSheetLabels } from '@/components/SourceSheet';
import ReactMarkdown from 'react-markdown';
import type { Components } from 'react-markdown';
import { cn } from '@/lib/utils';
import { ChevronDown, ChevronRight, Sparkles } from 'lucide-react';
import { useIsMobile } from '@/hooks/use-mobile';
import { useUILanguage } from '@/providers/ui-language-context';

interface Source {
  id: string;
  relevance_score: number;
  text: string;
  book?: string;
  topic?: string;
  reference_number?: number;
  page_number?: number;
  metadata?: Record<string, any>;
}

interface ChatMessageProps {
  message: {
    role: 'user' | 'assistant';
    content: string;
    metadata?: {
      sources?: Source[];
      generator?: string;
      model?: string;
      query_intent?: string;
      rag_bypassed?: boolean;
      foreign_support_offer?: boolean;
    };
  };
  isLastMessage: boolean;
  isLoading: boolean;
  isStreaming: boolean;
  statusMessage: string;
  showForeignSupportCta?: boolean;
  foreignConsentLoading?: boolean;
  onForeignSupportRequest?: () => void;
}

interface MobileSourceSheetLabels extends SourceSheetLabels {}

interface CitationBadgeLabels {
  triggerTitle: string;
  popoverTitleFallback: string;
  popoverBookFallback: string;
  popoverNoExcerpt: string;
  closeLabel: string;
  mobileSheetLabels: MobileSourceSheetLabels;
}

// This function parses the content and renders text and citations
const parseAndRenderContent = (content: string, sources: Source[] = [], citationLabels: CitationBadgeLabels) => {

  // Helper function to process text and replace citation markers
  const processChildrenForCitations = (children: React.ReactNode) => {
    return React.Children.toArray(children).flatMap((child, i) => {
      if (typeof child === 'string') {
        // First, move citations from before punctuation to after
        // e.g., "text[1]." becomes "text.[1]"
        let processedText = child.replace(/(\[\d+\])([.!?,;:])/g, '$2$1');
        
        return processedText.split(/(\[\d+\])/g).filter(Boolean).map((part, j) => {
          const citationMatch = part.match(/\[(\d+)\]/);
          if (citationMatch) {
            const refNum = parseInt(citationMatch[1], 10);
            const source = sources.find(s => s.reference_number === refNum);
            if (source) {
              return <CitationBadge key={`${i}-${j}`} source={source} labels={citationLabels} />;
            }
          }
          return part;
        });
      }
      return child;
    });
  };

  type MarkdownElementProps = { node?: { tagName?: string }; children?: React.ReactNode };

  const components: Components = {
    p: ({ children, ...props }) => (
      <p {...props} className="my-3 leading-7 first:mt-0 last:mb-0">
        {processChildrenForCitations(children)}
      </p>
    ),
    li: ({ children, ...props }) => {
      const renderedChildren = React.Children.toArray(children);
      if (renderedChildren.length > 0) {
        const firstChild = renderedChildren[0];
        if (React.isValidElement(firstChild)) {
          const firstChildProps = firstChild.props as MarkdownElementProps;
          if (firstChildProps.node?.tagName === 'p') {
            return (
              <li {...props} className="pl-1">
                <span className="leading-7">{processChildrenForCitations(firstChildProps.children)}</span>
              </li>
            );
          }
        }
      }
      return (
        <li {...props} className="pl-1 leading-7">
          {processChildrenForCitations(children)}
        </li>
      );
    },
    strong: ({ children, ...props }) => (
      <strong {...props} className="font-semibold">
        {processChildrenForCitations(children)}
      </strong>
    ),
    em: ({ children, ...props }) => <em {...props}>{processChildrenForCitations(children)}</em>,
    a: ({ children, ...props }) => (
      <a {...props} className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">
        {processChildrenForCitations(children)}
      </a>
    ),
    blockquote: ({ children, ...props }) => (
      <blockquote {...props} className="mt-6 border-l-2 pl-6 italic">
        {processChildrenForCitations(children)}
      </blockquote>
    ),
    ul: (props) => <ul {...props} className="my-3 list-disc list-outside space-y-1 pl-5" />,
    ol: (props) => <ol {...props} className="my-3 list-decimal list-outside space-y-1 pl-5" />,
    code: ({ inline, className, children, ...props }) => (
      !inline ? (
        <pre className="bg-muted/50 text-muted-foreground rounded-md p-3 my-2 font-mono text-sm overflow-x-auto">
          <code className={className} {...props}>
            {children}
          </code>
        </pre>
      ) : (
        <code {...props} className="bg-muted/50 text-foreground rounded-sm px-1.5 py-1 font-mono text-sm">
          {children}
        </code>
      )
    ),
  };

  return <ReactMarkdown components={components}>{content}</ReactMarkdown>;
};

const TypingDots = () => (
  <span className="flex items-center gap-1">
    <span className="h-1.5 w-1.5 animate-[typing-dot_1.2s_infinite] rounded-full bg-muted-foreground" />
    <span className="h-1.5 w-1.5 animate-[typing-dot_1.2s_infinite] rounded-full bg-muted-foreground [animation-delay:0.15s]" />
    <span className="h-1.5 w-1.5 animate-[typing-dot_1.2s_infinite] rounded-full bg-muted-foreground [animation-delay:0.3s]" />
  </span>
);
const ChatMessage = React.forwardRef<HTMLDivElement, ChatMessageProps>(
  (
    {
      message,
      isLastMessage,
      isLoading,
      isStreaming,
      statusMessage,
      showForeignSupportCta = false,
      foreignConsentLoading = false,
      onForeignSupportRequest,
    },
    ref,
  ) => {
  const { role, content, metadata } = message;
  const isUser = role === 'user';
  const sources = metadata?.sources;
  
  const [expandedSourceId, setExpandedSourceId] = React.useState<string | null>(null);
  const [mobileSource, setMobileSource] = React.useState<Source | null>(null);
  const isMobile = useIsMobile();
  const { t } = useUILanguage();
  const [visibleContent, setVisibleContent] = React.useState(content);

  const copy = React.useMemo(() => {
    const mobileSheetLabels: MobileSourceSheetLabels = {
      titleFallback: t('chatMessage.sources.mobile.titleFallback'),
      bookFallback: t('chatMessage.sources.mobile.bookFallback'),
      noExcerpt: t('chatMessage.sources.mobile.noExcerpt'),
    };

    return {
      header: {
        responding: t('chatMessage.header.responding'),
        rag: t('chatMessage.header.rag'),
        conversational: t('chatMessage.header.conversational'),
        clarification: t('chatMessage.header.clarification'),
        reasoner: t('chatMessage.header.reasoner'),
        guardian: t('chatMessage.header.guardian'),
        error: t('chatMessage.header.error'),
        info: t('chatMessage.header.info'),
        default: t('chatMessage.header.default'),
      },
      statusFallback: t('chatMessage.statusFallback'),
      ctaMessage: t('chatMessage.cta.message'),
      ctaButton: t('chatMessage.cta.button'),
      ctaLoading: t('chatMessage.cta.loading'),
      sourcesTitle: t('chatMessage.sources.title'),
      sourceFallback: t('chatMessage.sources.fallback'),
      bookFallback: t('chatMessage.sources.bookFallback'),
      excerptFallback: t('chatMessage.sources.excerptFallback'),
      pendingText: t('chatMessage.sources.pendingText'),
      pendingBook: t('chatMessage.sources.pendingBook'),
      pendingTopic: (ref: number) => t('chatMessage.sources.pendingTopic', {
        fallback: `Reference ${ref}`,
        variables: { ref },
      }),
      mobileSheetLabels,
      citationBadge: {
        triggerTitle: t('chatMessage.sources.citationBadge.triggerTitle'),
        popoverTitleFallback: t('chatMessage.sources.citationBadge.popoverTitleFallback'),
        popoverBookFallback: t('chatMessage.sources.citationBadge.popoverBookFallback'),
        popoverNoExcerpt: t('chatMessage.sources.citationBadge.popoverNoExcerpt'),
        closeLabel: t('chatMessage.sources.citationBadge.closeLabel'),
        mobileSheetLabels,
      },
    } as const;
  }, [t]);
  const animationFrameRef = React.useRef<number>();

  React.useEffect(() => {
    if (!isLastMessage) {
      setVisibleContent(content);
      return;
    }

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }

    if (!content) {
      setVisibleContent('');
      return;
    }

    const animate = () => {
      setVisibleContent(prev => {
        if (!isLastMessage) {
          return content;
        }

        if (prev === content) {
          return content;
        }

        const nextLength = Math.min(
          content.length,
          prev.length + Math.max(1, Math.ceil((content.length - prev.length) / 6))
        );

        const nextValue = content.slice(0, nextLength);
        if (nextValue.length < content.length) {
          animationFrameRef.current = requestAnimationFrame(animate);
        }
        return nextValue;
      });
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = undefined;
      }
    };
  }, [content, isLastMessage]);

  React.useEffect(() => {
    if (!isLastMessage) {
      setVisibleContent(content);
    }
  }, [isLastMessage, content]);

  const latestContent = React.useMemo(() => (isLastMessage ? visibleContent : content), [isLastMessage, visibleContent, content]);

  const displaySources = React.useMemo<Source[]>(() => {
    if (sources && sources.length > 0) {
      return sources;
    }

    const matches = Array.from(latestContent.matchAll(/\[(\d+)\]/g));
    if (!matches.length) {
      return [];
    }

    const uniqueRefs = Array.from(new Set(matches.map(match => Number.parseInt(match[1] ?? '', 10)).filter(Number.isFinite))) as number[];
    return uniqueRefs.map((ref) => ({
      id: `pending-${ref}`,
      relevance_score: 0,
      text: copy.pendingText,
      book: copy.pendingBook,
      topic: copy.pendingTopic(ref),
      reference_number: ref,
    }));
  }, [latestContent, sources, copy]);

  React.useEffect(() => {
    if (!mobileSource || !sources || sources.length === 0) {
      return;
    }

    const updated = sources.find((src) => src.reference_number === mobileSource.reference_number);
    if (updated) {
      setMobileSource(updated);
    }
  }, [mobileSource, sources]);

  const handleSourceInteraction = React.useCallback((id: string, source: Source) => {
    if (isMobile) {
      setMobileSource(source);
      return;
    }
    setExpandedSourceId(prev => (prev === id ? null : id));
  }, [isMobile]);

  const assistantContainerClasses = 'w-full max-w-3xl rounded-lg border border-border bg-card px-3 py-3 text-sm leading-6 shadow-sm sm:px-4 sm:py-4';
  const userContainerClasses = 'max-w-2xl rounded-lg bg-primary px-3 py-2.5 text-sm leading-6 text-primary-foreground sm:px-4 sm:py-3';

  const modelLabel = React.useMemo(() => {
    const rawModel = metadata?.model;
    const model = rawModel?.toLowerCase();
    if (!model) {
      return 'Hikmet Chat';
    }
    if (model.includes('guardian')) {
      return 'Hikmet Guardian';
    }
    if (model.includes('reasoner')) {
      return 'Hikmet Reasoner';
    }
    if (model.includes('deepseek')) {
      return 'Hikmet Chat';
    }
    return 'Hikmet';
  }, [metadata?.model]);

  const headerLabel = React.useMemo(() => {
    if (isLastMessage && (isLoading || isStreaming)) {
      return copy.header.responding;
    }

    const generator = metadata?.generator ?? (() => {
      if (content.startsWith('Error:')) return 'error';
      if (content.toLowerCase().includes('please') || content.toLowerCase().includes('kindly')) return 'info';
      return undefined;
    })();

    switch (generator) {
      case 'rag':
        return copy.header.rag;
      case 'conversational':
        return copy.header.conversational;
      case 'clarification':
        return copy.header.clarification;
      case 'reasoner':
        return copy.header.reasoner;
      case 'guardian':
        return copy.header.guardian;
      case 'error':
        return copy.header.error;
      case 'info':
        return copy.header.info;
      default:
        return copy.header.default;
    }
  }, [isLastMessage, isLoading, isStreaming, metadata?.generator, content, copy]);

  if (isUser) {
    return (
      <div ref={ref} className="my-2 flex justify-end animate-fade-in">
        <div
          className={cn(userContainerClasses, 'border border-primary/50 shadow-sm')}
        >
          <p className="font-sans text-sm whitespace-pre-wrap leading-6">{content}</p>
        </div>
      </div>
    );
  }

  return (
    <div ref={ref} className="my-2 flex animate-fade-in">
      <div
        className={cn(
          assistantContainerClasses,
          'border-border/70'
        )}
      >
        <div className="mb-3 flex flex-col gap-1 text-xs uppercase tracking-wide text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 font-semibold text-muted-foreground">
            <Sparkles className="h-4 w-4 text-primary" />
            <span>{headerLabel}</span>
          </div>
          {modelLabel && (
            <span className="text-[11px] font-medium text-muted-foreground/80">
              {modelLabel}
            </span>
          )}
        </div>

        <div className="prose prose-sm dark:prose-invert prose-headings:font-semibold prose-headings:text-foreground prose-p:text-foreground/90 prose-p:leading-6 prose-li:text-foreground/90 prose-strong:text-foreground prose-blockquote:border-l-2 prose-blockquote:border-primary/40 prose-blockquote:text-foreground/80 prose-code:rounded-sm prose-code:bg-muted prose-code:px-1.5 prose-code:py-0.5 prose-pre:bg-muted/60 prose-pre:text-foreground">
          {parseAndRenderContent(latestContent, displaySources, copy.citationBadge)}
        </div>
        
        {isLastMessage && (isLoading || isStreaming) && (
          <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
            <TypingDots />
            <span>{statusMessage || copy.statusFallback}</span>
          </div>
        )}

        {!isLoading && !isStreaming && showForeignSupportCta && onForeignSupportRequest && (
          <div className="mt-4 rounded-lg border border-primary/40 bg-primary/5 p-3 text-sm text-muted-foreground sm:mt-5 sm:p-4">
            <p className="mb-2.5 text-xs text-foreground sm:mb-3 sm:text-sm">
              {copy.ctaMessage}
            </p>
            <Button
              type="button"
              variant="default"
              size="sm"
              className="h-9 rounded-full px-4 text-xs sm:text-sm"
              onClick={onForeignSupportRequest}
              disabled={foreignConsentLoading}
            >
              {foreignConsentLoading ? copy.ctaLoading : copy.ctaButton}
            </Button>
          </div>
        )}

        {!isLoading && sources && sources.length > 0 && (
          <div className="mt-4 border-t border-border/50 pt-3 sm:mt-5 sm:pt-4">
            <p className="mb-3 text-xs font-medium text-muted-foreground sm:text-sm">{copy.sourcesTitle}</p>
            <div className="space-y-2">
              {sources.map((source, index) => {
                const title = source.topic || copy.sourceFallback;
                const book = source.book || copy.bookFallback;
                const sourceId = source.id || `source-${index}`;
                const isExpanded = !isMobile && expandedSourceId === sourceId;

                return (
                  <div key={source.id || index} className="overflow-hidden rounded-lg border border-border/50 bg-card shadow-sm">
                    <button
                      type="button"
                      onClick={() => handleSourceInteraction(sourceId, source)}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:gap-3 sm:px-4 sm:py-3"
                      aria-expanded={isExpanded}
                    >
                      <div className="flex items-center gap-2.5 sm:gap-3">
                        <Badge variant="outline" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full px-0 text-xs font-semibold">
                          {source.reference_number || index + 1}
                        </Badge>
                        <div className="flex flex-col gap-0.5">
                          <span className="text-xs font-medium text-foreground sm:text-sm">{title}</span>
                          <span className="text-[10px] text-muted-foreground sm:text-xs">
                            {source.metadata?.source_url ? (
                              <a 
                                href={source.metadata.source_url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="hover:text-primary hover:underline transition-colors"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {book}
                              </a>
                            ) : (
                              book
                            )}
                            {/* Sayfa numarası varsa göster */}
                            {source.page_number && ` (s. ${source.page_number})`}
                          </span>
                        </div>
                      </div>
                      {isMobile ? (
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                      ) : (
                        <ChevronDown
                          className={cn(
                            'h-4 w-4 shrink-0 text-muted-foreground transition-transform',
                            isExpanded ? 'rotate-180' : 'rotate-0',
                          )}
                        />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="border-t border-border/50 px-3 py-3 sm:px-4">
                        <div className="max-h-64 overflow-y-auto rounded-lg border border-border/50 bg-muted/30 p-3">
                          <div className="prose prose-sm dark:prose-invert max-w-none">
                            <ReactMarkdown
                              components={{
                                p: ({ node, ...props }) => <p {...props} className="mb-3 last:mb-0" />,
                                strong: ({ node, ...props }) => <strong {...props} className="font-semibold" />,
                                em: ({ node, ...props }) => <em {...props} className="italic" />,
                                a: ({ node, ...props }) => <a {...props} className="text-primary hover:underline" />,
                                ul: ({ node, ...props }) => <ul {...props} className="list-disc pl-5 space-y-2" />,
                                ol: ({ node, ...props }) => <ol {...props} className="list-decimal pl-5 space-y-2" />,
                                li: ({ node, ...props }) => <li {...props} className="pb-1" />,
                              }}
                            >
                                {source.text || copy.excerptFallback}
                            </ReactMarkdown>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {isMobile && mobileSource && (
          <SourceSheet
            source={mobileSource}
            open={!!mobileSource}
            onOpenChange={(open) => {
              if (!open) {
                setMobileSource(null);
              }
            }}
            labels={copy.mobileSheetLabels}
          />
        )}
      </div>
    </div>
  );
});

ChatMessage.displayName = 'ChatMessage';

export default ChatMessage;
