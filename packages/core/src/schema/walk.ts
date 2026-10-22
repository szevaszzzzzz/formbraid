import type { SchemaNode } from '../types/nodes';
import type { Schema, WalkContext } from '../types/schema';

/** Depth-first, in document order. Call with a successfully parsed Schema. */
export function walkSchema(schema: Schema, visit: (node: SchemaNode, context: WalkContext) => void): void {
  const stack: { node: SchemaNode; context: WalkContext }[] = [];
  function push(nodes: SchemaNode[], parent: SchemaNode | null, path: WalkContext['path'], scopeId: string | null) {
    for (let index = nodes.length - 1; index >= 0; index--) {
      stack.push({ node: nodes[index]!, context: { path: [...path, index], parent, scopeId } });
    }
  }
  push(schema.nodes, null, ['nodes'], null);
  while (stack.length) {
    const { node, context } = stack.pop()!;
    visit(node, context);
    if ('children' in node) {
      push(node.children, node, [...context.path, 'children'], node.kind === 'collection' ? node.id : context.scopeId);
    }
  }
}
