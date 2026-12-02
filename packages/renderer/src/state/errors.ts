import type { DataPath, Diagnostic } from '@myformbraid/core';
import type { RendererField, RendererRepeater } from '../types/instance';

function containsPath(parent: DataPath, path: DataPath): boolean {
  return parent.length <= path.length && parent.every((part, index) => part === path[index]);
}

export function fieldError(error: Diagnostic, field: RendererField): boolean {
  return error.nodeId === field.node.id && containsPath(field.path, error.path);
}

export function repeaterError(error: Diagnostic, repeater: RendererRepeater): boolean {
  return error.nodeId === repeater.node.id && containsPath(repeater.node.binding.path, error.path);
}
