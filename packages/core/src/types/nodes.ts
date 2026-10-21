import type { BindingPath, Extensions, JsonObject, JsonValue } from './data';
import type { Device, NodeLabel, NodeState } from './presentation';
import type {
  CalendarDate,
  CardProps,
  ChoiceGroupProps,
  Choices,
  ChoiceValue,
  DatePickerProps,
  DividerProps,
  GridColumnProps,
  GridProps,
  LengthValidation,
  NumberInputProps,
  NumberValidation,
  RepeaterProps,
  RequiredValidation,
  SelectProps,
  TextAreaProps,
  TextInputProps,
  TextProps,
  TextValidation,
  ToggleProps,
  ValidationRules,
} from './components';

// 节点公共属性与叶子字段

interface NodeBase {
  id: string;
  label?: NodeLabel;
  state?: NodeState;
  view?: {
    devices?: Device[];
  };
  extensions?: Extensions;
}

/** 将组件标识、初始值、专有属性和校验声明对应起来。 */
interface FieldBase<
  Component extends string,
  Value,
  Props,
  Validation = RequiredValidation,
> extends NodeBase {
  kind: 'field';
  component: Component;
  binding: {
    path: BindingPath;
  };
  initialValue?: Value;
  props?: Props;
  validation?: Validation;
}

export type TextInputNode = FieldBase<
  'text-input',
  string | null,
  TextInputProps,
  TextValidation
>;

export type TextAreaNode = FieldBase<
  'text-area',
  string | null,
  TextAreaProps,
  TextValidation
>;

export type NumberInputNode = FieldBase<
  'number-input',
  number | null,
  NumberInputProps,
  NumberValidation
>;

export interface RadioGroupNode
  extends FieldBase<'radio-group', ChoiceValue | null, ChoiceGroupProps> {
  choices?: Choices;
}

export interface CheckboxGroupNode
  extends FieldBase<
    'checkbox-group',
    ChoiceValue[],
    ChoiceGroupProps,
    LengthValidation
  > {
  choices?: Choices;
}

export interface SelectNode
  extends FieldBase<'select', ChoiceValue | null, SelectProps> {
  choices?: Choices;
}

export type ToggleNode = FieldBase<'toggle', boolean | null, ToggleProps>;

export type DatePickerNode = FieldBase<
  'date-picker',
  CalendarDate | null,
  DatePickerProps
>;

/** 冒号分隔的追加字段标识；具体命名规则由解析器检查。 */
export type CustomComponent = `${string}:${string}`;

export type CustomFieldNode = FieldBase<
  CustomComponent,
  JsonValue,
  JsonObject,
  ValidationRules
>;

export type BuiltinFieldNode =
  | TextInputNode
  | TextAreaNode
  | NumberInputNode
  | RadioGroupNode
  | CheckboxGroupNode
  | SelectNode
  | ToggleNode
  | DatePickerNode;

export type FieldNode = BuiltinFieldNode | CustomFieldNode;

// 布局、展示与子表单节点

interface LayoutBase<
  Component extends string,
  Props,
  ChildNode = SchemaNode,
> extends NodeBase {
  kind: 'layout';
  component: Component;
  props?: Props;
  children: ChildNode[];
}

export type GridNode = LayoutBase<'grid', GridProps, GridColumnNode>;

export type GridColumnNode = LayoutBase<'grid-column', GridColumnProps>;

export type CardNode = LayoutBase<'card', CardProps>;

interface DisplayBase<Component extends string, Props> extends NodeBase {
  kind: 'display';
  component: Component;
  props?: Props;
}

export type TextNode = DisplayBase<'text', TextProps>;

export type DividerNode = DisplayBase<'divider', DividerProps>;

/** 子表单绑定对象数组，并为子节点创建行作用域。 */
export interface RepeaterNode extends NodeBase {
  kind: 'collection';
  component: 'repeater';
  binding: {
    path: BindingPath;
  };
  initialValue?: JsonObject[];
  validation?: LengthValidation;
  props?: RepeaterProps;
  children: SchemaNode[];
}

// 节点联合类型与组件标识

export type SchemaNode =
  | FieldNode
  | GridNode
  | GridColumnNode
  | CardNode
  | TextNode
  | DividerNode
  | RepeaterNode;

export type NodeKind = SchemaNode['kind'];

export type BuiltinComponent =
  | BuiltinFieldNode['component']
  | 'grid'
  | 'grid-column'
  | 'card'
  | 'text'
  | 'divider'
  | 'repeater';
