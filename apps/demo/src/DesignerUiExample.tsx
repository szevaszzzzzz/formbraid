import { useId, useRef, useState } from 'react';
import type { Schema } from '@formbraid/core';
import { FormRenderer } from '@formbraid/renderer';
import type { FormRendererHandle } from '@formbraid/renderer';
import { Button, Checkbox, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Switch, Textarea } from '@formbraid/renderer/ui';
import { DesignerFrame, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
  Tabs, TabsContent, TabsList, TabsTrigger, Tooltip, TooltipContent, TooltipTrigger } from '@formbraid/designer';
import { basicSchema, fullSchema } from './examples';

const previews: Record<'text' | 'select' | 'card', Schema> = {
  text: { ...basicSchema, nodes: basicSchema.nodes.slice(0, 1) },
  select: { ...basicSchema, nodes: basicSchema.nodes.slice(2, 3) },
  card: { ...basicSchema, nodes: [{ id: 'preview-card', kind: 'layout', component: 'card',
    props: { title: '分组', description: '布局容器复用渲染器。' }, children: basicSchema.nodes.slice(0, 2) }] },
};
const dialogSchema: Schema = { ...fullSchema, nodes: fullSchema.nodes.filter(node => node.component !== 'demo:code') };
const alignments = [{ value: 'top', label: '上方' }, { value: 'left', label: '左侧' }];

/** 组件与布局验证页；此处的状态用于演示控件，不修改 Schema。 */
export default function DesignerUiExample() {
  const id = useId();
  const api = useRef<FormRendererHandle>(null);
  const previewTitle = useRef<HTMLHeadingElement>(null);
  const [preview, setPreview] = useState<keyof typeof previews>('text');
  const [title, setTitle] = useState('联系信息');
  const [description, setDescription] = useState('基础控件状态示例');
  const [required, setRequired] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [alignment, setAlignment] = useState('top');
  const [message, setMessage] = useState('可填写、校验表单，并测试下拉与日期弹层。');

  return <DesignerFrame labels={{ palette: '组件分类', canvas: '组件预览', inspector: '基础控件' }}
    toolbar={<>
      <div><h2>设计器基础 UI</h2><p className="demo-ui-note">此页演示通用组件与三栏布局。字段添加和属性编辑见“表单设计”，撤销重做待实现。</p></div>
      <div className="demo-ui-actions">
        <Tooltip><TooltipTrigger render={<Button variant="ghost" />}>使用说明</TooltipTrigger>
          <TooltipContent>左侧切换预览；右侧控件独立演示，不修改表单。</TooltipContent>
        </Tooltip>
        <Dialog onOpenChange={open => { if (open) setMessage('可填写、校验表单，并测试下拉与日期弹层。'); }}>
          <DialogTrigger render={<Button variant="outline" />}>预览表单</DialogTrigger>
          {/* 长表单先聚焦标题；滚动查看控件时不提前触发首字段的失焦校验。 */}
          <DialogContent className="demo-ui-preview-dialog" initialFocus={previewTitle}>
            <DialogHeader><DialogTitle ref={previewTitle} tabIndex={-1}>表单预览</DialogTitle><DialogDescription>复用 FormRenderer 填写基础字段。</DialogDescription></DialogHeader>
            <FormRenderer ref={api} schema={dialogSchema} />
            <p className="demo-ui-note" role="status">{message}</p>
            <DialogFooter showCloseButton closeLabel="完成预览">
              <Button onMouseDown={event => event.preventDefault()}
                onClick={async () => { const result = await api.current?.validate(); if (result) setMessage(result.valid ? '校验通过。' : '请检查表单中的错误。'); }}>校验表单</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </>}
    palette={<Tabs defaultValue="fields">
      <TabsList aria-label="组件分类"><TabsTrigger value="fields">字段</TabsTrigger><TabsTrigger value="layout">布局</TabsTrigger></TabsList>
      <TabsContent value="fields"><div className="demo-ui-stack">
        <Button variant="outline" aria-pressed={preview === 'text'} onClick={() => setPreview('text')}>查看文本框</Button>
        <Button variant="outline" aria-pressed={preview === 'select'} onClick={() => setPreview('select')}>查看下拉框</Button>
      </div></TabsContent>
      <TabsContent value="layout"><Button variant="outline" aria-pressed={preview === 'card'} onClick={() => setPreview('card')}>查看分组</Button></TabsContent>
    </Tabs>}
    inspector={<Tabs defaultValue="input">
      <TabsList variant="line" aria-label="基础控件分类"><TabsTrigger value="input">输入</TabsTrigger><TabsTrigger value="choice">选择</TabsTrigger></TabsList>
      <TabsContent value="input"><div className="demo-ui-stack">
        <label className="demo-ui-stack" htmlFor={`${id}-title`}>标题<Input id={`${id}-title`} value={title} onChange={event => setTitle(event.target.value)} /></label>
        <label className="demo-ui-stack" htmlFor={`${id}-description`}>描述<Textarea id={`${id}-description`} value={description} onChange={event => setDescription(event.target.value)} /></label>
        <output aria-label="输入控件状态">{title} · {description}</output>
      </div></TabsContent>
      <TabsContent value="choice"><div className="demo-ui-stack">
        <label className="demo-ui-choice"><Checkbox checked={required} onCheckedChange={setRequired} />必填</label>
        <label className="demo-ui-choice"><Switch checked={enabled} onCheckedChange={setEnabled} />启用</label>
        <label htmlFor={`${id}-alignment`}>标签位置</label>
        <Select items={alignments} value={alignment} onValueChange={value => { if (value !== null) setAlignment(value); }}>
          <SelectTrigger id={`${id}-alignment`}><SelectValue /></SelectTrigger>
          <SelectContent>{alignments.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent>
        </Select>
        <output aria-label="选择控件状态">{required ? '必填' : '选填'} · {enabled ? '启用' : '停用'} · {alignment === 'top' ? '上方' : '左侧'}</output>
      </div></TabsContent>
    </Tabs>}>
    <FormRenderer key={preview} schema={previews[preview]} />
  </DesignerFrame>;
}
