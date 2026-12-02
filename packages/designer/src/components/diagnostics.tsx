import type { Diagnostic } from '@myformbraid/core';

export function Diagnostics({ errors }: { errors: readonly Diagnostic[] }) {
  if (!errors.length) return null;
  return <div className="formbraid-designer-errors" role="alert"><p>配置未生效，请检查：</p>
    <ul>{errors.map((error, index) => <li key={index}>{error.message}<small>{JSON.stringify(error.path)}</small></li>)}</ul>
  </div>;
}
