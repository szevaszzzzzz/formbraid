import { Button } from '@formbraid/renderer/ui';
import type { DesignerController } from '../state/use-designer';
import { nodeTitle } from '../state/catalog';
import type { PaletteItem } from '../state/catalog';
import { insertionError } from '../state/schema';
import { ComponentIcon } from './component-icon';
import { usePaletteItem } from '../drag/use-drag';

export function FieldPalette({ designer }: { designer: DesignerController }) {
  const groups = [...new Set(designer.catalog.map(item => item.group))];
  return <div className="formbraid-designer-stack">
    <p className="formbraid-designer-note">拖拽到画布，或点击添加。</p>
    <p className="formbraid-designer-note" role="status">点击添加到：{designer.target ? nodeTitle(designer.target.node, designer.catalog) : '表单根级'}</p>
    {groups.map(group => <section key={group} className="formbraid-designer-stack" aria-label={group}>
      <h3 className="formbraid-designer-palette-heading">{group}</h3>
      <div className="formbraid-designer-palette-grid">
        {designer.catalog.filter(item => item.group === group).map(item => <PaletteButton key={item.component} designer={designer} item={item} />)}
      </div>
    </section>)}
  </div>;
}

function PaletteButton({ designer, item }: { designer: DesignerController; item: PaletteItem }) {
  const drag = usePaletteItem(item);
  const reason = insertionError(designer.target, item.component);
  return <Button ref={drag.setNodeRef} variant="outline"
    className="formbraid-designer-palette-item" {...drag.attributes} {...drag.listeners}
    aria-label={`添加${item.label}`} data-palette-component={item.component} data-dragging={drag.isDragging}
    title={reason ? `${reason}可拖拽到画布中的其他可用位置。` : `拖拽到画布，或点击添加${item.label}。`}
    onClick={() => designer.add(item.component)}>
    <ComponentIcon component={item.component} /><span>{item.label}</span>
  </Button>;
}
