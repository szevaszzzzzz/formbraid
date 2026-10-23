/** 保留 Base UI 按组件状态计算 className 的能力。 */
export function className<State>(base: string, extra: string | ((state: State) => string | undefined) | undefined) {
  return typeof extra === 'function' ? (state: State) => `${base} ${extra(state) ?? ''}` : `${base} ${extra ?? ''}`;
}
