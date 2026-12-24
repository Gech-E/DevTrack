import type { HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
  {
    variants: {
      variant: {
        default: 'border-white/10 bg-white/5 text-[var(--muted)]',
        accent: 'border-[var(--accent)]/35 bg-[var(--accent)]/15 text-[#7fe6db]',
        success: 'border-emerald-400/35 bg-emerald-400/15 text-emerald-300',
        warning: 'border-amber-400/35 bg-amber-400/15 text-amber-200',
        danger: 'border-red-400/35 bg-red-400/15 text-red-300',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>;

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
