import { Button } from '@formbraid/renderer/ui';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/tabs';
import type { DesignerController } from '../state/use-designer';
import { nodeTitle } from '../state/catalog';
import { insertionError } from '../state/schema';

export function FieldPalette({ designer }: { designer: DesignerController }) {
  const groups = [...new Set(designer.catalog.map(item => item.group))];
  const labels = { 基础字段: '基础', 布局与展示: '布局', 子表单: '子表单', 扩展字段: '扩展' };
  return <div className="formbraid-designer-stack">
    <p className="formbraid-designer-note" role="status">添加到：{designer.target ? nodeTitle(designer.target.node, designer.catalog) : '表单根级'}</p>
    {designer.target?.node.component === 'grid' && <p className="formbraid-designer-note">栅格只接收栅格列；选择列后可添加字段。</p>}
    <Tabs defaultValue="基础字段">
      <TabsList aria-label="可添加组件分类">{groups.map(group => <TabsTrigger key={group} value={group} aria-label={group}>{labels[group]}</TabsTrigger>)}</TabsList>
      {groups.map(group => <TabsContent key={group} value={group}><div className="formbraid-designer-stack">
        {designer.catalog.filter(item => item.group === group).map(item => {
          const reason = insertionError(designer.target, item.component);
          return <Button key={item.component} variant="outline" disabled={reason !== undefined} title={reason}
            onClick={() => designer.add(item.component)}>添加{item.label}</Button>;
        })}
      </div></TabsContent>)}
    </Tabs>
  </div>;
}
