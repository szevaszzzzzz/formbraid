import type { Schema } from '@formbraid/core';
import type { FieldDefinition } from '@formbraid/renderer';

export const basicSchema: Schema = {
  format: 'formbraid', schemaVersion: '1.0.0',
  settings: { label: { position: 'top' } },
  nodes: [
    { id: 'name', kind: 'field', component: 'text-input', binding: { path: ['profile', 'name'] }, label: { text: '姓名' }, validation: { required: true, minLength: 2 }, props: { placeholder: '请输入姓名' } },
    { id: 'age', kind: 'field', component: 'number-input', binding: { path: ['age'] }, label: { text: '年龄', help: '保留数字类型，0 也有意义。' }, validation: { min: 0, max: 120 } },
    { id: 'city', kind: 'field', component: 'select', binding: { path: ['city'] }, label: { text: '所在城市' }, choices: { items: [{ label: '上海', value: 'shanghai' }, { label: '杭州', value: 'hangzhou' }, { label: '成都', value: 'chengdu' }] } },
    { id: 'enabled', kind: 'field', component: 'toggle', binding: { path: ['enabled'] }, label: { text: '接收提醒' }, props: { text: '允许接收表单相关提醒' } },
  ],
};

export const fullSchema: Schema = {
  ...basicSchema,
  nodes: [
    ...basicSchema.nodes,
    { id: 'notes', kind: 'field', component: 'text-area', binding: { path: ['notes'] }, label: { text: '补充说明' }, props: { placeholder: '补充一些背景信息', rows: 3 }, validation: { maxLength: 200 } },
    { id: 'role', kind: 'field', component: 'radio-group', binding: { path: ['role'] }, label: { text: '使用身份' }, choices: { items: [{ label: '开发者', value: 1 }, { label: '设计师', value: '1' }, { label: '其他', value: false }] } },
    { id: 'interests', kind: 'field', component: 'checkbox-group', binding: { path: ['interests'] }, label: { text: '关注方向' }, choices: { items: [{ label: '表单填写', value: 'render' }, { label: '可视化设计', value: 'design' }, { label: '旧表单迁移', value: 'migration', disabled: true }] } },
    { id: 'date', kind: 'field', component: 'date-picker', binding: { path: ['date'] }, label: { text: '计划日期', help: '提交 YYYY-MM-DD，不进行 UTC 转换。' }, props: { min: '2026-01-01', max: '2030-12-31' } },
    { id: 'code', kind: 'field', component: 'demo:code', binding: { path: ['code'] }, label: { text: '项目编号', help: '实例注册的自定义字段，前缀属于展示属性。' }, validation: { maxLength: 8 } },
  ],
};

export const layoutSchema: Schema = {
  ...basicSchema,
  nodes: [
    { id: 'introduction', kind: 'display', component: 'text', props: { content: '分组中的字段仍使用原来的业务路径。缩窄容器后，栅格自动改为单列。' } },
    { id: 'profile-card', kind: 'layout', component: 'card', props: { title: '基本信息', description: '桌面端两列，移动端单列。' }, children: [
      { id: 'profile-grid', kind: 'layout', component: 'grid', children: [
        { id: 'profile-left', kind: 'layout', component: 'grid-column', props: { span: 12 }, children: basicSchema.nodes.slice(0, 2) },
        { id: 'profile-right', kind: 'layout', component: 'grid-column', props: { span: 12 }, children: basicSchema.nodes.slice(2) },
      ] },
    ] },
    { id: 'more-divider', kind: 'display', component: 'divider', props: { text: '补充信息' } },
    { id: 'more-grid', kind: 'layout', component: 'grid', children: [
      { id: 'more-left', kind: 'layout', component: 'grid-column', props: { span: 12 }, children: fullSchema.nodes.slice(4, 7) },
      { id: 'more-right', kind: 'layout', component: 'grid-column', props: { span: 12 }, children: [
        { id: 'plan-card', kind: 'layout', component: 'card', props: { title: '计划安排' }, children: fullSchema.nodes.slice(7) },
      ] },
    ] },
  ],
};

export const repeaterSchema: Schema = {
  ...basicSchema,
  nodes: [
    ...basicSchema.nodes,
    { id: 'items', kind: 'collection', component: 'repeater', binding: { path: ['items'] },
      label: { text: '商品明细', help: '最多 3 行，可上下移动；移动端按行展示卡片。' },
      props: { initialRowCount: 1, maxRows: 3, addLabel: '新增商品' }, validation: { required: true, minLength: 1 }, children: [
        { id: 'item-name', kind: 'field', component: 'text-input', binding: { path: ['product', 'name'] }, label: { text: '商品名称' }, validation: { required: true }, props: { placeholder: '例如 便签' } },
        { id: 'item-quantity', kind: 'field', component: 'number-input', binding: { path: ['quantity'] }, label: { text: '数量' }, initialValue: 1, validation: { required: true, min: 1 } },
        { id: 'item-unit', kind: 'field', component: 'select', binding: { path: ['unit'] }, label: { text: '单位' }, choices: { items: [{ label: '件', value: 'piece' }, { label: '盒', value: 'box' }] } },
        { id: 'item-code', kind: 'field', component: 'demo:code', binding: { path: ['code'] }, label: { text: '商品编号' }, props: { prefix: 'SKU-' }, validation: { maxLength: 8 } },
        { id: 'item-date', kind: 'field', component: 'date-picker', binding: { path: ['arrival'] }, label: { text: '到货日期' } },
      ] },
  ],
};

export const rulesSchema: Schema = {
  ...basicSchema,
  nodes: [
    { id: 'rules-intro', kind: 'display', component: 'text', props: { content: '选择“其他城市”后填写说明；开启提醒后要求邮箱；开启编号锁定后编号只读。隐藏字段保留填写值。' } },
    ...basicSchema.nodes.map(node => node.kind === 'field' && node.component === 'select' && node.id === 'city' ? {
      ...node,
      choices: { items: [{ label: '上海', value: 'shanghai' }, { label: '杭州', value: 'hangzhou' }, { label: '其他城市', value: 'other' }] },
    } : node),
    { id: 'rule-details', kind: 'layout', component: 'card', props: { title: '联动字段' }, children: [
      { id: 'city-reason', kind: 'field', component: 'text-area', binding: { path: ['contact', 'reason'] }, label: { text: '城市说明', help: '切换城市隐藏后，已填写内容仍然保留。' }, props: { rows: 2 } },
      { id: 'contact-email', kind: 'field', component: 'text-input', binding: { path: ['contact', 'email'] }, label: { text: '提醒邮箱' }, validation: { format: 'email' } },
      { id: 'lock-code', kind: 'field', component: 'toggle', binding: { path: ['lockCode'] }, label: { text: '锁定编号' } },
      { id: 'linked-code', kind: 'field', component: 'demo:code', binding: { path: ['code'] }, label: { text: '项目编号' } },
    ] },
  ],
  rules: [
    { id: 'city-details', when: { fieldId: 'city', operator: 'equals', value: 'other' }, targets: ['city-reason'], then: { visible: true, required: true }, else: { visible: false, required: false } },
    { id: 'email-required', when: { fieldId: 'enabled', operator: 'equals', value: true }, targets: ['contact-email'], then: { required: true }, else: { required: false } },
    { id: 'code-readonly', when: { fieldId: 'lock-code', operator: 'equals', value: true }, targets: ['linked-code'], then: { readOnly: true } },
  ],
};

// 同一份结构用于设计、JSON 存取、预览与实际填写；业务服务由宿主负责。
export const acceptanceSchema: Schema = {
  ...rulesSchema,
  extensions: { 'demo:workflow': { title: '首版验收', revision: 1, preserved: [0, false, '', null] } },
  nodes: [
    { id: 'workflow-intro', kind: 'display', component: 'text', props: { content: '申请信息与商品明细：选择其他城市可填写说明，接收提醒时邮箱必填，锁定编号后保留编号并只读。' } },
    { id: 'application', kind: 'layout', component: 'card', props: { title: '申请信息' }, children: [
      { id: 'application-grid', kind: 'layout', component: 'grid', children: [
        { id: 'application-left', kind: 'layout', component: 'grid-column', props: { span: 12 }, children: rulesSchema.nodes.slice(1, 3) },
        { id: 'application-right', kind: 'layout', component: 'grid-column', props: { span: 12 }, children: rulesSchema.nodes.slice(3, 5) },
      ] },
      ...fullSchema.nodes.slice(4, 8),
    ] },
    ...rulesSchema.nodes.slice(5),
    { id: 'items-divider', kind: 'display', component: 'divider', props: { text: '明细' } },
    ...repeaterSchema.nodes.slice(4),
  ],
};

export const acceptanceValues = {
  profile: { name: '林知' }, age: 0, city: 'other', enabled: true,
  notes: '', role: false, interests: ['render', 'design'], date: '2026-10-26',
  contact: { reason: '当前城市不在列表中', email: 'lin@example.com' }, lockCode: false, code: '0001',
  items: [
    { product: { name: '便签' }, quantity: 2, unit: 'box', code: 'A001', arrival: '2026-10-27' },
    { product: { name: '签字笔' }, quantity: 5, unit: 'piece', code: 'B002', arrival: null },
  ],
};

export const codeField: FieldDefinition = {
  component: 'demo:code', label: '项目编号', defaultValue: '', defaultProps: { prefix: 'FB-' },
  validate: value => typeof value === 'string' ? undefined : '项目编号必须是文本。',
  properties: [{ key: 'prefix', label: '编号前缀', control: 'text' }],
  render: field => <div className="demo-code-field">
    <span aria-hidden="true">{String(field.props.prefix)}</span>
    <input className="formbraid-input" data-form-size={field.size} id={field.id} ref={field.inputRef} value={String(field.value)} onChange={event => field.onChange(event.target.value)}
      onBlur={field.onBlur} readOnly={field.readOnly} disabled={field.disabled} aria-labelledby={field.labelledBy}
      aria-describedby={field.describedBy} aria-invalid={!!field.error} aria-required={field.required} maxLength={8} placeholder="例如 0001" />
  </div>,
};
