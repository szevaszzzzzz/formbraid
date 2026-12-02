import { useId, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { UiRoot, Button, Card, CardContent, CardHeader, CardTitle } from '@myformbraid/renderer/ui';
import { TooltipProvider } from '../ui/tooltip';

export interface DesignerFrameProps extends Omit<ComponentProps<'div'>, 'children'> {
  toolbar: ReactNode;
  palette: ReactNode;
  children: ReactNode;
  inspector: ReactNode;
  canvasTitle?: ReactNode;
  canvasHeader?: ReactNode;
  labels?: { palette?: string; canvas?: string; inspector?: string };
}

/** 三栏布局与 UI 主题容器，不维护 Schema、选中或编辑历史。 */
export function DesignerFrame({ toolbar, palette, inspector, canvasTitle, canvasHeader, children, labels = {}, className = '', ref, ...props }: DesignerFrameProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const navigation = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  const [workspace, setWorkspace] = useState('canvas');
  useImperativeHandle(ref, () => root.current!, []);
  useLayoutEffect(() => {
    const element = root.current;
    const nav = navigation.current;
    if (!element || !nav) return;
    // 断点由命名容器查询统一决定，不按宿主窗口宽度判断。
    const update = () => {
      const narrow = getComputedStyle(nav).display !== 'none';
      const focused = document.activeElement;
      const panel = focused instanceof HTMLElement ? focused.closest<HTMLElement>('[data-workspace]') : null;
      if (narrow && panel && element.contains(panel) && panel.dataset.workspace !== workspace) {
        nav.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
      } else if (!narrow && focused instanceof Node && nav.contains(focused)) {
        element.querySelector<HTMLElement>(`[data-workspace="${workspace}"]`)?.focus({ preventScroll: true });
      }
      setCompact(narrow);
    };
    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(element);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [workspace]);
  const panels = [
    { key: 'palette', label: labels.palette ?? '组件', content: palette },
    { key: 'canvas', label: labels.canvas ?? '画布', content: children },
    { key: 'inspector', label: labels.inspector ?? '属性', content: inspector },
  ];
  return <UiRoot ref={root} className={`formbraid-designer ${className}`} {...props}>
    <TooltipProvider>
      <div ref={navigation} className="formbraid-designer-workspaces" role="group" aria-label="设计工作区">
        {panels.map(panel => <Button key={panel.key} variant={workspace === panel.key ? 'secondary' : 'ghost'}
          aria-pressed={workspace === panel.key} aria-controls={`${id}-${panel.key}-panel`}
          onClick={() => setWorkspace(panel.key)}>{panel.label}</Button>)}
      </div>
      <div className="formbraid-designer-panels">{panels.map(panel => <Card key={panel.key} size="sm" className={`formbraid-designer-panel formbraid-designer-${panel.key}`}
        id={`${id}-${panel.key}-panel`} data-workspace={panel.key} tabIndex={-1}
        hidden={compact && workspace !== panel.key} inert={compact && workspace !== panel.key}
        role="region" aria-labelledby={`${id}-${panel.key}`}>
        <CardHeader><div className="formbraid-designer-panel-heading">
          <CardTitle id={`${id}-${panel.key}`} className={panel.key === 'canvas' ? 'formbraid-designer-canvas-title' : undefined}>{panel.key === 'canvas' ? canvasTitle ?? panel.label : panel.label}</CardTitle>
          {panel.key === 'canvas' && <div className="formbraid-designer-toolbar" role="toolbar" aria-label="画布操作">{toolbar}</div>}
        </div>
          {panel.key === 'canvas' && canvasHeader}
        </CardHeader>
        <CardContent>{panel.content}</CardContent>
      </Card>)}</div>
    </TooltipProvider>
  </UiRoot>;
}
