import * as React from 'react';
import { cn } from '@/lib/utils';
import { badgeVariants, type BadgeVariantProps } from './badge-variants';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, BadgeVariantProps {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge };
