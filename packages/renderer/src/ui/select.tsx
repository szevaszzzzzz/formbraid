// Adapted from shadcn/ui Base UI select (MIT). See ../../THIRD_PARTY_NOTICES.
import { Select as SelectPrimitive } from '@base-ui/react/select';
import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from 'lucide-react';
import { usePortalContainer } from './portal-container';

export const Select = SelectPrimitive.Root;
export function SelectValue({ className = '', ...props }: SelectPrimitive.Value.Props) {
  return <SelectPrimitive.Value data-slot="select-value" className={`formbraid-select-value ${className}`} {...props} />;
}

export function SelectTrigger({ className = '', children, size = 'default', ...props }: SelectPrimitive.Trigger.Props & { size?: 'sm' | 'default' }) {
  return (
    <SelectPrimitive.Trigger data-slot="select-trigger" data-size={size} className={`formbraid-select-trigger ${className}`} {...props}>
      {children}<SelectPrimitive.Icon render={<ChevronDownIcon className="formbraid-select-trigger-icon" />} />
    </SelectPrimitive.Trigger>
  );
}

export function SelectContent({ children, ...props }: SelectPrimitive.Popup.Props) {
  const container = usePortalContainer();
  if (!container) return null;
  return (
    <SelectPrimitive.Portal container={container}>
      <SelectPrimitive.Positioner sideOffset={4} align="center" alignItemWithTrigger className="formbraid-positioner">
        <SelectPrimitive.Popup data-slot="select-content" data-align-trigger="true" className="formbraid-select-popup" {...props}>
          <SelectPrimitive.ScrollUpArrow data-slot="select-scroll-up-button" className="formbraid-select-scroll-up-button"><ChevronUpIcon /></SelectPrimitive.ScrollUpArrow>
          <SelectPrimitive.List><SelectPrimitive.Group className="formbraid-select-group">{children}</SelectPrimitive.Group></SelectPrimitive.List>
          <SelectPrimitive.ScrollDownArrow data-slot="select-scroll-down-button" className="formbraid-select-scroll-down-button"><ChevronDownIcon /></SelectPrimitive.ScrollDownArrow>
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  );
}

export function SelectItem({ children, ...props }: SelectPrimitive.Item.Props) {
  return (
    <SelectPrimitive.Item className="formbraid-select-item" {...props}>
      <SelectPrimitive.ItemText className="formbraid-select-item-text">{children}</SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator render={<span className="formbraid-select-item-indicator" />}>
        <CheckIcon />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}
