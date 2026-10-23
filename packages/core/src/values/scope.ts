import type { BindingPath, DataPath } from '../types/data';
import type { FieldNode, RepeaterNode, SchemaNode } from '../types/nodes';
import type { Device } from '../types/presentation';

export interface ValueBinding {
  node: FieldNode | RepeaterNode;
  path: BindingPath;
  devices: Record<Device, boolean>;
  parentDevices: Record<Device, boolean>;
  rows?: ValueScope;
}

export interface ValueBranch {
  children: Map<string, ValueBranch>;
  firstNodeId: string;
  binding?: ValueBinding;
}

export interface ValueScope {
  bindings: ValueBinding[];
  children: Map<string, ValueBranch>;
}

/** 布局不创建数据层级；子表单行建立独立的绑定索引。 */
export function compileValueScope(
  nodes: SchemaNode[],
  inherited: Record<Device, boolean> = { desktop: true, mobile: true },
): ValueScope {
  const scope: ValueScope = { bindings: [], children: new Map() };

  function append(items: SchemaNode[], parent: Record<Device, boolean>) {
    for (const node of items) {
      const visible = node.state?.visible !== false;
      const devices = {
        desktop: parent.desktop && visible && (node.view?.devices?.includes('desktop') ?? true),
        mobile: parent.mobile && visible && (node.view?.devices?.includes('mobile') ?? true),
      };
      if (node.kind === 'layout') {
        append(node.children, devices);
        continue;
      }
      if (node.kind !== 'field' && node.kind !== 'collection') continue;
      const binding: ValueBinding = {
        node,
        path: node.binding.path,
        devices,
        parentDevices: parent,
        ...(node.kind === 'collection' ? { rows: compileValueScope(node.children, devices) } : {}),
      };
      scope.bindings.push(binding);
      let children = scope.children;
      for (const [index, key] of binding.path.entries()) {
        let branch = children.get(key);
        if (!branch) {
          branch = { children: new Map(), firstNodeId: node.id };
          children.set(key, branch);
        }
        if (index === binding.path.length - 1) branch.binding = binding;
        children = branch.children;
      }
    }
  }

  append(nodes, inherited);
  return scope;
}

/** 将业务值中的 JSON 错误映射到字段或子表单，不读取原始输入。 */
export function findValueNodeId(scope: ValueScope, path: DataPath): string | undefined {
  let children = scope.children;
  let id: string | undefined;
  for (let index = 0; index < path.length; index++) {
    const key = path[index];
    if (typeof key !== 'string') return id;
    const branch = children.get(key);
    if (!branch) return id;
    id = branch.firstNodeId;
    const binding = branch.binding;
    if (!binding) {
      children = branch.children;
    } else if (binding.rows && typeof path[index + 1] === 'number') {
      index++;
      children = binding.rows.children;
      id = binding.node.id;
    } else return binding.node.id;
  }
  return id;
}
