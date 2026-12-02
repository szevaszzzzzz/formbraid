import type { Diagnostic } from '@myformbraid/core';

export function rendererError(code: string, message: string, path: (string | number)[] = [], nodeId?: string): Diagnostic {
  return { code, severity: 'error', message, path, ...(nodeId === undefined ? {} : { nodeId }) };
}
