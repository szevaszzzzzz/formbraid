import { useState } from 'react';
import type { Schema } from '@formbraid/core';
import { FormDesigner } from '@formbraid/designer';
import { Button } from '@formbraid/renderer/ui';
import { acceptanceSchema, codeField } from './examples';

const blank: Schema = { format: 'formbraid', schemaVersion: '1.0.0', settings: { label: { position: 'top' } }, nodes: [] };
const fields = [codeField];

export function App() {
  const [schema, setSchema] = useState(acceptanceSchema);
  return <main className="formbraid formbraid-app" aria-label="FormBraid 表单设计器">
    <div className="demo-actions">
      <Button variant="outline" onClick={() => setSchema(blank)}>从空白开始</Button>
      <Button variant="outline" onClick={() => setSchema(acceptanceSchema)}>恢复综合示例</Button>
    </div>
    <FormDesigner schema={schema} fields={fields} onSchemaChange={setSchema} />
  </main>;
}
