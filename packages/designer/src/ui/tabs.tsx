// Adapted from shadcn/ui Base UI Tabs (MIT). See ../../THIRD_PARTY_NOTICES.
import { Tabs as TabsPrimitive } from '@base-ui/react/tabs';
import { className as classes } from './class-name';

export function Tabs({ className, orientation = 'horizontal', ...props }: TabsPrimitive.Root.Props) {
  return <TabsPrimitive.Root data-slot="tabs" orientation={orientation} className={classes('formbraid-tabs formbraid:group/tabs', className)} {...props} />;
}
export function TabsList({ className, variant = 'default', ...props }: TabsPrimitive.List.Props & { variant?: 'default' | 'line' }) {
  return <TabsPrimitive.List data-slot="tabs-list" data-variant={variant} className={classes(`formbraid-tabs-list formbraid-tabs-list-${variant} formbraid:group/tabs-list`, className)} {...props} />;
}
export function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return <TabsPrimitive.Tab data-slot="tabs-trigger" className={classes('formbraid-tabs-trigger', className)} {...props} />;
}
export function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  return <TabsPrimitive.Panel data-slot="tabs-content" className={classes('formbraid-tabs-content', className)} {...props} />;
}
