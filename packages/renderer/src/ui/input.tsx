// Adapted from shadcn/ui Base UI input and textarea (MIT). See ../../THIRD_PARTY_NOTICES.
import type { ComponentProps } from 'react';
import { Input as InputPrimitive } from '@base-ui/react/input';

export function Input({ className = '', ...props }: ComponentProps<'input'>) {
  return <InputPrimitive data-slot="input" className={`formbraid-input ${className}`} {...props} />;
}

export function Textarea({ className = '', ...props }: ComponentProps<'textarea'>) {
  return <textarea data-slot="textarea" className={`formbraid-textarea ${className}`} {...props} />;
}
