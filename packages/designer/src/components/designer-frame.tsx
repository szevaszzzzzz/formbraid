import { useId } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { UiRoot, Card, CardContent, CardHeader, CardTitle } from '@formbraid/renderer/ui';
import { TooltipProvider } from '../ui/tooltip';

export interface DesignerFrameProps extends Omit<ComponentProps<'div'>, 'children'> {
  toolbar: ReactNode;
  palette: ReactNode;
  children: ReactNode;
  inspector: ReactNode;
  labels?: { palette?: string; canvas?: string; inspector?: string };
}

/** 三栏布局与 UI 主题容器，不维护 Schema、选中或编辑历史。 */
export function DesignerFrame({ toolbar, palette, inspector, children, labels = {}, className = '', ...props }: DesignerFrameProps) {
  const id = useId();
  const panels = [
    { key: 'palette', label: labels.palette ?? '字段', content: palette },
    { key: 'canvas', label: labels.canvas ?? '画布', content: children },
    { key: 'inspector', label: labels.inspector ?? '属性', content: inspector },
  ];
  return <UiRoot className={`formbraid-designer ${className}`} {...props}>
    <TooltipProvider>
      <div className="formbraid-designer-toolbar">{toolbar}</div>
      <div className="formbraid-designer-panels">{panels.map(panel => <Card key={panel.key} size="sm" className={`formbraid-designer-panel formbraid-designer-${panel.key}`}
        role="region" aria-labelledby={`${id}-${panel.key}`}>
        <CardHeader><CardTitle id={`${id}-${panel.key}`}>{panel.label}</CardTitle></CardHeader>
        <CardContent>{panel.content}</CardContent>
      </Card>)}</div>
    </TooltipProvider>
  </UiRoot>;
}
