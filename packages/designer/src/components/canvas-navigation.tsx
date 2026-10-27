import { useLayoutEffect, useRef } from 'react';
import { Button } from '@formbraid/renderer/ui';
import { ChevronRight } from 'lucide-react';
import type { DesignerController } from '../state/use-designer';
import { nodeTitle } from '../state/catalog';

/** 路径只读取现有索引；导航不写入 Schema 或编辑历史。 */
export function CanvasNavigation({ designer }: { designer: DesignerController }) {
  const navigation = useRef<HTMLElement>(null);
  const path: { id: string | null; title: string }[] = [];
  let entry = designer.selected;
  while (entry) {
    path.unshift({ id: entry.node.id, title: nodeTitle(entry.node, designer.catalog) });
    entry = entry.parent ? designer.index.get(entry.parent.id) : undefined;
  }
  path.unshift({ id: null, title: '表单' });
  const pathKey = JSON.stringify(path);
  useLayoutEffect(() => {
    const element = navigation.current;
    if (!element) return;
    const reveal = () => {
      const current = element.querySelector<HTMLElement>('[aria-current]');
      if (!current || !element.getClientRects().length) return;
      const viewport = element.getBoundingClientRect();
      const item = current.getBoundingClientRect();
      if (item.right > viewport.right) element.scrollLeft += item.right - viewport.right;
      else if (item.left < viewport.left) element.scrollLeft -= viewport.left - item.left;
    };
    reveal();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(reveal);
    observer.observe(element);
    return () => observer.disconnect();
  }, [pathKey]);
  return <div className="formbraid-designer-canvas-heading">
    <nav ref={navigation} className="formbraid-designer-path" aria-label="选中组件路径">
      <ol>{path.map((item, index) => <li key={item.id === null ? 'root' : `node:${item.id}`}>
        {index > 0 && <ChevronRight aria-hidden="true" />}
        {index === path.length - 1
          ? <span className="formbraid-designer-path-current" aria-current="true" title={item.title}>{item.title}</span>
          : <Button variant="ghost" size="sm" title={item.title} onClick={() => designer.select(item.id)}><span>{item.title}</span></Button>}
      </li>)}</ol>
    </nav>
    <span className="formbraid-designer-note formbraid-designer-node-count" role="status">{designer.index.size} 个节点</span>
  </div>;
}
