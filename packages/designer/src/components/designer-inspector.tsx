import type { DesignerController } from '../state/use-designer';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { FormInspector } from './form-inspector';
import { NodeInspector } from './node-inspector';
import { Diagnostics } from './diagnostics';

export function DesignerInspector({ designer }: { designer: DesignerController }) {
  return <Tabs className="formbraid-designer-inspector" defaultValue={designer.selected ? 'component' : 'form'}>
    <TabsList aria-label="属性类型"><TabsTrigger value="component" disabled={!designer.selected}>组件属性</TabsTrigger><TabsTrigger value="form">表单属性</TabsTrigger></TabsList>
    <TabsContent value="component"><NodeInspector key={designer.inspectorEpoch} designer={designer} /><Diagnostics errors={designer.errors} /></TabsContent>
    <TabsContent value="form"><FormInspector key={designer.inspectorEpoch} designer={designer} /><Diagnostics errors={designer.errors} /></TabsContent>
  </Tabs>;
}
