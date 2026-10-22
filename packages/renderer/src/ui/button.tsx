// Adapted from shadcn/ui Base UI button (MIT). See ../../THIRD_PARTY_NOTICES.
import { Button as ButtonPrimitive } from '@base-ui/react/button';

interface ButtonVariants {
  variant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'destructive' | 'link';
  size?: 'default' | 'xs' | 'sm' | 'lg' | 'icon' | 'icon-xs' | 'icon-sm' | 'icon-lg';
}

export function buttonVariants({ variant = 'default', size = 'default' }: ButtonVariants = {}) {
  return `formbraid-button formbraid-button-variant-${variant} formbraid-button-size-${size}`;
}

export function Button({ className, variant = 'default', size = 'default', ...props }: ButtonPrimitive.Props & ButtonVariants) {
  const classes = buttonVariants({ variant, size });
  return <ButtonPrimitive data-slot="button" type="button"
    className={typeof className === 'function' ? state => `${classes} ${className(state)}` : `${classes} ${className ?? ''}`}
    {...props} />;
}
