import { useId, useRef, useState } from 'react';
import { exportSchema } from '@myformbraid/core';
import type { Diagnostic } from '@myformbraid/core';
import { Button, Input, Textarea } from '@myformbraid/renderer/ui';
import type { DesignerController } from '../state/use-designer';
import { designerError } from '../state/schema';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import { Diagnostics } from './diagnostics';

function SaveJson({ designer }: { designer: DesignerController }) {
  const [saved] = useState(() => exportSchema(designer.schema, { customFields: designer.fields.map(field => field.component) }));
  const [errors, setErrors] = useState<Diagnostic[]>([]);
  const [status, setStatus] = useState('');
  const textarea = useRef<HTMLTextAreaElement>(null);
  async function copy() {
    if (saved.json === null) return;
    setErrors([]);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(saved.json);
        setStatus('已复制 JSON 到剪贴板。');
        return;
      }
      throw new Error();
    } catch {
      const element = textarea.current;
      if (element) {
        element.focus();
        element.select();
      }
      setStatus('');
      setErrors([designerError('当前环境无法直接写入剪贴板，请手动复制已选中的 JSON。')]);
    }
  }
  function download() {
    if (saved.json === null) return;
    setStatus('');
    let url: string | undefined;
    try {
      url = URL.createObjectURL(new Blob([saved.json], { type: 'application/json;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url; link.download = 'formbraid-schema.json';
      document.body.append(link);
      try { link.click(); } finally { link.remove(); }
      setErrors([]);
    } catch { setErrors([designerError('无法下载文件，请复制下方 JSON 保存。')]); }
    finally { if (url) { const released = url; setTimeout(() => URL.revokeObjectURL(released), 1000); } }
  }
  return <>
    <DialogHeader><DialogTitle>保存 JSON</DialogTitle><DialogDescription>保存打开窗口时的原生 Schema，包含默认值和扩展数据；当前填写值单独保存。</DialogDescription></DialogHeader>
    <div className="formbraid-designer-dialog-body">
      <Textarea ref={textarea} aria-label="原生 Schema JSON" readOnly value={saved.json ?? ''} rows={14} spellCheck={false} />
      {status && <p className="formbraid-designer-note" role="status">{status}</p>}
      <Diagnostics errors={[...saved.diagnostics, ...errors]} />
    </div>
    <DialogFooter>
      <Button variant="outline" disabled={saved.json === null} onClick={() => { void copy(); }}>复制 JSON</Button>
      <Button disabled={saved.json === null} onClick={download}>下载 JSON</Button>
    </DialogFooter>
  </>;
}

function LoadJson({ designer }: { designer: DesignerController }) {
  const id = useId();
  const [text, setText] = useState('');
  const [errors, setErrors] = useState<Diagnostic[]>([]);
  const [request, setRequest] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const readVersion = useRef(0);
  function draft(value: string) { setText(value); setErrors([]); setRequest(null); }
  async function readFile(file: File | undefined) {
    const version = ++readVersion.current;
    setErrors([]); setRequest(null); setReading(false);
    if (!file) return;
    setReading(true);
    try {
      const value = await file.text();
      if (version === readVersion.current) draft(value);
    } catch { if (version === readVersion.current) setErrors([designerError('无法读取文件，请重新选择或粘贴 JSON 文本。')]); }
    finally { if (version === readVersion.current) setReading(false); }
  }
  return <>
    <DialogHeader><DialogTitle>加载 JSON</DialogTitle><DialogDescription>粘贴或选择原生 Schema JSON。应用后替换当前表单，可撤销；未生效的属性草稿会丢弃。</DialogDescription></DialogHeader>
    <div className="formbraid-designer-dialog-body">
      <label className="formbraid-designer-property" htmlFor={`${id}-file`}>选择 JSON 文件
        <Input id={`${id}-file`} type="file" accept=".json,application/json" onChange={event => { void readFile(event.target.files?.[0]); }} />
      </label>
      <Textarea aria-label="待加载的 Schema JSON" value={text} rows={14} spellCheck={false} aria-invalid={errors.length > 0}
        onChange={event => { ++readVersion.current; setReading(false); draft(event.target.value); }} />
      <Diagnostics errors={errors} />
      <p className="formbraid-designer-note" role="status">{reading ? '正在读取文件…' : request === null ? '检查通过后才会发送表单修改。'
        : JSON.stringify(designer.schema) === request ? '已加载。' : '已发送加载请求，等待宿主回传。'}</p>
    </div>
    <DialogFooter><Button disabled={reading || !text.trim()} onClick={() => {
      const result = designer.loadJson(text);
      setErrors(result.errors); setRequest(result.json);
    }}>应用 JSON</Button></DialogFooter>
  </>;
}

export function SchemaDialogs({ designer }: { designer: DesignerController }) {
  const [saveOpen, setSaveOpen] = useState(false);
  const [loadOpen, setLoadOpen] = useState(false);
  return <>
    <Dialog open={loadOpen} onOpenChange={setLoadOpen}>
      <DialogTrigger render={<Button variant="outline" />}>加载 JSON</DialogTrigger>
      <DialogContent className="formbraid-designer-workflow-dialog formbraid-designer-schema-dialog">{loadOpen && <LoadJson designer={designer} />}</DialogContent>
    </Dialog>
    <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
      <DialogTrigger render={<Button variant="outline" />}>保存 JSON</DialogTrigger>
      <DialogContent className="formbraid-designer-workflow-dialog formbraid-designer-schema-dialog">{saveOpen && <SaveJson designer={designer} />}</DialogContent>
    </Dialog>
  </>;
}
