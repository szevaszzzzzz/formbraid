import type { Diagnostic } from '@formbraid/core';

export function rendererError(code: string, message: string, path: (string | number)[] = [], nodeId?: string): Diagnostic {
  return { code, severity: 'error', message, path, ...(nodeId === undefined ? {} : { nodeId }) };
}
