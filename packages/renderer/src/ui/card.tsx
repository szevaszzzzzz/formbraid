// Adapted from shadcn/ui Base UI Card (MIT). See ../../THIRD_PARTY_NOTICES.
import type { ComponentProps } from 'react';

export function Card({ className = '', size = 'default', ...props }: ComponentProps<'div'> & { size?: 'default' | 'sm' }) {
  return <div data-slot="card" data-size={size} className={`formbraid-card formbraid:group/card ${className}`} {...props} />;
}

export function CardHeader({ className = '', ...props }: ComponentProps<'div'>) {
  return <div data-slot="card-header" className={`formbraid-card-header formbraid:group/card-header ${className}`} {...props} />;
}

export function CardTitle({ className = '', ...props }: ComponentProps<'div'>) {
  return <div data-slot="card-title" className={`formbraid-card-title ${className}`} {...props} />;
}

export function CardDescription({ className = '', ...props }: ComponentProps<'div'>) {
  return <div data-slot="card-description" className={`formbraid-card-description ${className}`} {...props} />;
}

export function CardContent({ className = '', ...props }: ComponentProps<'div'>) {
  return <div data-slot="card-content" className={`formbraid-card-content ${className}`} {...props} />;
}
