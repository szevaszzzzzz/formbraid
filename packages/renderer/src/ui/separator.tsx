// Adapted from shadcn/ui Base UI Separator / FieldSeparator (MIT). See ../../THIRD_PARTY_NOTICES.
import type { ComponentProps } from 'react';
import { Separator as SeparatorPrimitive } from '@base-ui/react/separator';

export function Separator({ className = '', orientation = 'horizontal', ...props }: SeparatorPrimitive.Props) {
  return <SeparatorPrimitive data-slot="separator" orientation={orientation} className={`formbraid-separator ${className}`} {...props} />;
}

export function FieldSeparator({ children, className = '', ...props }: ComponentProps<'div'>) {
  return <div data-slot="field-separator" data-content={!!children} className={`formbraid-field-separator ${className}`} {...props}>
    <Separator aria-hidden="true" />
    {children && <span data-slot="field-separator-content" className="formbraid-field-separator-content">{children}</span>}
  </div>;
}
