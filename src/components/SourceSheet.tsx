import React from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Sheet,
  SheetContent,
} from '@/components/ui/sheet';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useIsMobile } from '@/hooks/use-mobile';

interface Source {
  id: string;
  relevance_score: number;
  text: string;
  book?: string;
  topic?: string;
  reference_number?: number;
  page_number?: number; // YENİ EKLENDİ
  metadata?: Record<string, any>; // YENİ EKLENDİ
}

interface SourceSheetLabels {
  titleFallback: string;
  bookFallback: string;
  noExcerpt: string;
}

interface SourceSheetProps {
  source: Source;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  labels: SourceSheetLabels;
  trigger?: React.ReactNode;
}

const markdownComponents = {
  p: ({ node, ...props }: any) => <p {...props} className="mb-3 last:mb-0 leading-6" />,
  strong: ({ node, ...props }: any) => <strong {...props} className="font-semibold" />,
  em: ({ node, ...props }: any) => <em {...props} className="italic" />,
  a: ({ node, ...props }: any) => (
    <a {...props} className="text-primary underline-offset-2 hover:underline" />
  ),
  ul: ({ node, ...props }: any) => <ul {...props} className="list-disc pl-5 space-y-2" />,
  ol: ({ node, ...props }: any) => <ol {...props} className="list-decimal pl-5 space-y-2" />,
  li: ({ node, ...props }: any) => <li {...props} className="pb-1" />,
};

const SourceSheet: React.FC<SourceSheetProps> = ({
  source,
  open,
  onOpenChange,
  labels,
  trigger,
}) => {
  const isMobile = useIsMobile();
  const title = source.topic || labels.titleFallback;
  const book = source.book || labels.bookFallback;
  const text = source.text || labels.noExcerpt;

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        {trigger}
        <SheetContent
          side="bottom"
          className="mx-auto flex h-[85vh] w-full max-w-2xl flex-col rounded-t-2xl border-none bg-card shadow-2xl"
        >
          <div className="flex max-h-full flex-col">
            <div className="shrink-0 border-b border-border/50 px-4 pb-3 pt-2 sm:px-5">
              <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-muted" />
              <div className="space-y-1.5">
                <h3 className="text-center text-base font-semibold text-foreground sm:text-lg">
                  {title}
                </h3>
                <p className="text-center text-xs text-muted-foreground sm:text-sm">
                  {source.metadata?.source_url ? (
                    <a 
                      href={source.metadata.source_url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="hover:text-primary hover:underline transition-colors"
                    >
                      {book}
                    </a>
                  ) : (
                    book
                  )}
                  {/* Sayfa numarası varsa göster */}
                  {source.page_number && ` (s. ${source.page_number})`}
                </p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
              <div className="rounded-lg border border-border/50 bg-muted/30 p-3 sm:p-4">
                <ReactMarkdown components={markdownComponents}>{text}</ReactMarkdown>
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange} modal={false}>
      {trigger}
      <PopoverContent
        className="w-[420px] max-h-[480px] overflow-hidden p-0 shadow-lg"
        side="top"
        align="center"
        sideOffset={8}
      >
        <div className="border-b border-border/50 bg-muted/30 px-3.5 py-2.5">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold leading-tight text-foreground">
              {title}
            </h3>
            <p className="text-xs text-muted-foreground leading-tight">
              {source.metadata?.source_url ? (
                <a 
                  href={source.metadata.source_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="hover:text-primary hover:underline transition-colors"
                >
                  {book}
                </a>
              ) : (
                book
              )}
              {/* Sayfa numarası varsa göster */}
              {source.page_number && ` (s. ${source.page_number})`}
            </p>
          </div>
        </div>

        <div className="max-h-[400px] overflow-y-auto px-3.5 py-3">
          <div className="text-sm leading-relaxed text-foreground/90">
            <ReactMarkdown components={markdownComponents}>{text}</ReactMarkdown>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default SourceSheet;
export type { Source, SourceSheetLabels };
