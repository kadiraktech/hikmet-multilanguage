import { useState } from 'react';
import { PopoverTrigger } from '@/components/ui/popover';
import { SheetTrigger } from '@/components/ui/sheet';
import { badgeVariants } from '@/components/ui/badge-variants';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import SourceSheet, { type SourceSheetLabels } from '@/components/SourceSheet';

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

interface CitationBadgeLabels {
  triggerTitle: string;
  popoverTitleFallback: string;
  popoverBookFallback: string;
  popoverNoExcerpt: string;
  closeLabel: string;
  mobileSheetLabels: {
    titleFallback: string;
    bookFallback: string;
    noExcerpt: string;
  };
}

interface CitationBadgeProps {
  source: Source;
  labels: CitationBadgeLabels;
}

const CitationBadge = ({ source, labels }: CitationBadgeProps) => {
  const [open, setOpen] = useState(false);
  const reference = source.reference_number;
  const isMobile = useIsMobile();

  if (!reference) return null;

  const sheetLabels: SourceSheetLabels = {
    titleFallback: labels.popoverTitleFallback,
    bookFallback: labels.popoverBookFallback,
    noExcerpt: labels.popoverNoExcerpt,
  };

  const badgeButton = (
    <button
      type="button"
      className={cn(
        badgeVariants({ variant: 'reference' }),
        'relative -top-0.5 mx-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center text-[11px] font-semibold leading-none align-middle'
      )}
      title={`${labels.triggerTitle} ${reference}`}
    >
      {reference}
    </button>
  );

  const trigger = isMobile ? (
    <SheetTrigger asChild>{badgeButton}</SheetTrigger>
  ) : (
    <PopoverTrigger asChild>{badgeButton}</PopoverTrigger>
  );

  const sourceWithDefaults = {
    ...source,
    book: source.book || labels.popoverBookFallback,
    topic: source.topic || labels.popoverTitleFallback,
  };

  return (
    <SourceSheet
      source={sourceWithDefaults}
      open={open}
      onOpenChange={setOpen}
      labels={sheetLabels}
      trigger={trigger}
    />
  );
};

export default CitationBadge;

