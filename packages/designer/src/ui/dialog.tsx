// Adapted from shadcn/ui Base UI Dialog (MIT). See ../../THIRD_PARTY_NOTICES.
import type { ComponentProps } from 'react';
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { XIcon } from 'lucide-react';
import { Button, usePortalContainer } from '@myformbraid/renderer/ui';
import { className as classes } from './class-name';

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({ className, children, showCloseButton = true, closeLabel = '关闭', ...props }:
  DialogPrimitive.Popup.Props & { showCloseButton?: boolean; closeLabel?: string }) {
  const container = usePortalContainer();
  if (!container) return null;
  return <DialogPrimitive.Portal container={container}>
    <DialogPrimitive.Backdrop data-slot="dialog-overlay" className="formbraid-dialog-overlay" />
    <DialogPrimitive.Popup data-slot="dialog-content" className={classes('formbraid-dialog-content', className)} {...props}>
      {children}
      {showCloseButton && <DialogPrimitive.Close data-slot="dialog-close" aria-label={closeLabel}
        render={<Button variant="ghost" size="icon-sm" className="formbraid-dialog-close" />}><XIcon aria-hidden="true" /></DialogPrimitive.Close>}
    </DialogPrimitive.Popup>
  </DialogPrimitive.Portal>;
}
export function DialogHeader({ className = '', ...props }: ComponentProps<'div'>) {
  return <div data-slot="dialog-header" className={`formbraid-dialog-header ${className}`} {...props} />;
}
export function DialogFooter({ className = '', children, showCloseButton = false, closeLabel = '关闭', ...props }:
  ComponentProps<'div'> & { showCloseButton?: boolean; closeLabel?: string }) {
  return <div data-slot="dialog-footer" className={`formbraid-dialog-footer ${className}`} {...props}>
    {children}{showCloseButton && <DialogClose render={<Button variant="outline" />}>{closeLabel}</DialogClose>}
  </div>;
}
export function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return <DialogPrimitive.Title data-slot="dialog-title" className={classes('formbraid-dialog-title', className)} {...props} />;
}
export function DialogDescription({ className, ...props }: DialogPrimitive.Description.Props) {
  return <DialogPrimitive.Description data-slot="dialog-description" className={classes('formbraid-dialog-description', className)} {...props} />;
}
