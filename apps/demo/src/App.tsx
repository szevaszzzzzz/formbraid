import { useState } from 'react';
import { FormDesigner } from '@myformbraid/designer';
import { acceptanceSchema, codeField } from './examples';

const fields = [codeField];

export function App() {
  const [schema, setSchema] = useState(acceptanceSchema);
  return <main className="formbraid formbraid-app" aria-label="FormBraid 表单设计器">
    <FormDesigner schema={schema} fields={fields} onSchemaChange={setSchema} />
  </main>;
}
