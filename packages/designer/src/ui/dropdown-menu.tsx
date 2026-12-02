// Adapted from shadcn/ui Base UI Dropdown Menu (MIT). See ../../THIRD_PARTY_NOTICES.
import { Menu as MenuPrimitive } from '@base-ui/react/menu';
import { usePortalContainer } from '@myformbraid/renderer/ui';
import { className as classes } from './class-name';

export const DropdownMenu = MenuPrimitive.Root;
export const DropdownMenuTrigger = MenuPrimitive.Trigger;
export const DropdownMenuGroup = MenuPrimitive.Group;

export function DropdownMenuContent({ className, side = 'bottom', sideOffset = 4, align = 'start', alignOffset = 0, ...props }:
  MenuPrimitive.Popup.Props & Pick<MenuPrimitive.Positioner.Props, 'side' | 'sideOffset' | 'align' | 'alignOffset'>) {
  const container = usePortalContainer();
  if (!container) return null;
  return <MenuPrimitive.Portal container={container}>
    <MenuPrimitive.Positioner side={side} sideOffset={sideOffset} align={align} alignOffset={alignOffset} className="formbraid-positioner">
      <MenuPrimitive.Popup data-slot="dropdown-menu-content" className={classes('formbraid-dropdown-menu-content', className)} {...props} />
    </MenuPrimitive.Positioner>
  </MenuPrimitive.Portal>;
}

export function DropdownMenuItem({ className, ...props }: MenuPrimitive.Item.Props) {
  return <MenuPrimitive.Item data-slot="dropdown-menu-item" className={classes('formbraid-dropdown-menu-item', className)} {...props} />;
}
