// Adapted from shadcn/ui Base UI Tooltip (MIT). See ../../THIRD_PARTY_NOTICES.
import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip';
import { usePortalContainer } from '@myformbraid/renderer/ui';
import { className as classes } from './class-name';

export function TooltipProvider({ delay = 0, ...props }: TooltipPrimitive.Provider.Props) {
  return <TooltipPrimitive.Provider delay={delay} {...props} />;
}
export const Tooltip = TooltipPrimitive.Root;
export const TooltipTrigger = TooltipPrimitive.Trigger;
export function TooltipContent({ className, side = 'top', sideOffset = 4, align = 'center', alignOffset = 0, children, ...props }:
  TooltipPrimitive.Popup.Props & Pick<TooltipPrimitive.Positioner.Props, 'side' | 'sideOffset' | 'align' | 'alignOffset'>) {
  const container = usePortalContainer();
  if (!container) return null;
  return <TooltipPrimitive.Portal container={container}>
    <TooltipPrimitive.Positioner side={side} sideOffset={sideOffset} align={align} alignOffset={alignOffset} className="formbraid-positioner">
      <TooltipPrimitive.Popup data-slot="tooltip-content" className={classes('formbraid-tooltip-content', className)} {...props}>
        {children}<TooltipPrimitive.Arrow className="formbraid-tooltip-arrow" />
      </TooltipPrimitive.Popup>
    </TooltipPrimitive.Positioner>
  </TooltipPrimitive.Portal>;
}
