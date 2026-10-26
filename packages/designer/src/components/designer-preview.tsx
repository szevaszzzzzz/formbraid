import { useRef, useState } from 'react';
import type { ValueValidationResult } from '@formbraid/core';
import { FormRenderer } from '@formbraid/renderer';
import type { FormRendererHandle } from '@formbraid/renderer';
import { Button, RadioGroup, RadioItem } from '@formbraid/renderer/ui';
import type { DesignerController } from '../state/use-designer';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';

function PreviewForm({ designer }: { designer: DesignerController }) {
  const [schema] = useState(() => designer.schema);
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [readOnly, setReadOnly] = useState(false);
  const [result, setResult] = useState<ValueValidationResult | null>(null);
  const renderer = useRef<FormRendererHandle>(null);
  return <>
    <DialogHeader><DialogTitle>表单预览</DialogTitle><DialogDescription>按打开窗口时的 Schema 填写与校验。关闭后丢弃预览填写值，重新打开时恢复默认值。</DialogDescription></DialogHeader>
    <div className="formbraid-designer-actions">
      <RadioGroup className="formbraid-designer-radio-options" aria-label="预览终端" value={device} onValueChange={value => { if (value === 'desktop' || value === 'mobile') { setDevice(value); setResult(null); } }}>
        <label className="formbraid-designer-choice"><RadioItem value="desktop" />PC</label>
        <label className="formbraid-designer-choice"><RadioItem value="mobile" />H5</label>
      </RadioGroup>
      <Button variant="outline" aria-pressed={readOnly} onClick={() => setReadOnly(value => !value)}>{readOnly ? '切换为填写' : '切换为只读'}</Button>
    </div>
    <div className="formbraid-designer-preview-form" data-device={device}>
      <FormRenderer ref={renderer} schema={schema} fields={designer.fields} device={device} mode={readOnly ? 'readOnly' : 'edit'} onValuesChange={() => setResult(null)} />
    </div>
    <div className="formbraid-designer-actions" onMouseDown={event => event.preventDefault()}>
      <Button onClick={async () => { const checked = await renderer.current?.validate(); if (checked) setResult(checked); }}>校验并取值</Button>
      <Button variant="outline" onClick={() => { renderer.current?.reset(); setResult(null); }}>重置预览</Button>
    </div>
    {result && <><p className="formbraid-designer-note" role="status">{result.valid ? '校验通过。' : '校验未通过，请检查字段。'}</p>
      <pre className="formbraid-designer-preview-result" tabIndex={0} aria-label="预览校验结果">{JSON.stringify(result, null, 2)}</pre></>}
  </>;
}

export function DesignerPreview({ designer }: { designer: DesignerController }) {
  const [open, setOpen] = useState(false);
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger render={<Button variant="outline" />}>预览</DialogTrigger>
    <DialogContent className="formbraid-designer-workflow-dialog formbraid-designer-preview-dialog">{open && <PreviewForm designer={designer} />}</DialogContent>
  </Dialog>;
}
