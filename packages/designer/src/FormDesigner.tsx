import { Button, UiRoot } from '@formbraid/renderer/ui';
import type { FormDesignerProps } from './types/designer';
import { useDesigner } from './state/use-designer';
import { nodeTitle } from './state/catalog';
import { DesignerFrame } from './components/designer-frame';
import { FieldPalette } from './components/field-palette';
import { DesignerCanvas } from './components/designer-canvas';
import { NodeInspector } from './components/node-inspector';
import { Diagnostics } from './components/diagnostics';

/** 受控结构与属性编辑；填写值由独立 FormRenderer 实例管理。 */
export function FormDesigner(props: FormDesignerProps) {
  const designer = useDesigner(props);
  if (!designer.schema || designer.configurationErrors.length) return <UiRoot className={props.className} style={props.style}><Diagnostics errors={designer.configurationErrors} /></UiRoot>;
  return <DesignerFrame className={`formbraid-designer-editor ${props.className ?? ''}`} style={props.style}
    toolbar={<><Button variant="outline" onClick={() => designer.select(null)}>选择表单根级</Button><span className="formbraid-designer-note" role="status">
      {designer.selected ? `已选择：${nodeTitle(designer.selected.node, designer.catalog)}` : '已选择：表单根级'} · {designer.index.size} 个节点
    </span></>}
    palette={<FieldPalette designer={designer} />}
    inspector={<><NodeInspector key={designer.selected?.node.id ?? 'root'} designer={designer} /><Diagnostics errors={designer.errors} /></>}>
    <DesignerCanvas designer={designer} />
  </DesignerFrame>;
}
