// Adapted from shadcn/ui Base UI checkbox, radio-group and switch (MIT). See ../../THIRD_PARTY_NOTICES.
import { Checkbox as CheckboxPrimitive } from '@base-ui/react/checkbox';
import { Radio as RadioPrimitive } from '@base-ui/react/radio';
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group';
import { Switch as SwitchPrimitive } from '@base-ui/react/switch';
import { CheckIcon } from 'lucide-react';

export function RadioGroup({ className = '', ...props }: RadioGroupPrimitive.Props) {
  return <RadioGroupPrimitive data-slot="radio-group" className={`formbraid-radio-group ${className}`} {...props} />;
}

export function Checkbox({ className = '', ...props }: CheckboxPrimitive.Root.Props) {
  return (
    <CheckboxPrimitive.Root data-slot="checkbox" className={`formbraid-checkbox ${className}`} {...props}>
      <CheckboxPrimitive.Indicator data-slot="checkbox-indicator" className="formbraid-checkbox-indicator">
        <CheckIcon />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export function RadioItem({ className = '', ...props }: RadioPrimitive.Root.Props) {
  return (
    <RadioPrimitive.Root data-slot="radio-group-item" className={`formbraid-radio ${className}`} {...props}>
      <RadioPrimitive.Indicator data-slot="radio-group-indicator" className="formbraid-radio-indicator">
        <span className="formbraid-radio-indicator-icon" />
      </RadioPrimitive.Indicator>
    </RadioPrimitive.Root>
  );
}

export function Switch({ className = '', size = 'default', ...props }: SwitchPrimitive.Root.Props & { size?: 'sm' | 'default' }) {
  return (
    <SwitchPrimitive.Root data-slot="switch" data-size={size} className={`formbraid-switch formbraid:group/switch ${className}`} {...props}>
      <SwitchPrimitive.Thumb data-slot="switch-thumb" className="formbraid-switch-thumb" />
    </SwitchPrimitive.Root>
  );
}
