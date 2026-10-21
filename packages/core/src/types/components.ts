// 静态选项与校验声明

/** null 表示空选择，不作为选项值。 */
export type ChoiceValue = string | number | boolean;

export interface ChoiceItem {
  label: string;
  value: ChoiceValue;
  disabled?: boolean;
}

export interface Choices {
  items: ChoiceItem[];
}

export interface RequiredValidation {
  required?: boolean;
}

export interface LengthValidation extends RequiredValidation {
  minLength?: number;
  maxLength?: number;
}

export interface TextValidation extends LengthValidation {
  format?: 'email' | 'url';
}

export interface NumberValidation extends RequiredValidation {
  min?: number;
  max?: number;
}

/** 追加字段可使用的通用校验声明，实际校验由值处理阶段执行。 */
export interface ValidationRules extends TextValidation, NumberValidation {}

// 基础字段属性

export interface TextInputProps {
  placeholder?: string;
}

export interface TextAreaProps extends TextInputProps {
  rows?: number;
}

export interface NumberInputProps extends TextInputProps {
  step?: number;
}

export interface ChoiceGroupProps {
  orientation?: 'horizontal' | 'vertical';
}

export interface SelectProps extends TextInputProps {
  clearable?: boolean;
}

export interface ToggleProps {
  text?: string;
}

/** YYYY-MM-DD 日历日期；格式及日期有效性由运行时检查。 */
export type CalendarDate = string;

export interface DatePickerProps extends TextInputProps {
  min?: CalendarDate;
  max?: CalendarDate;
}

// 布局、展示与子表单属性

export interface GridProps {
  gap?: number;
}

export interface GridColumnProps {
  span?: number;
}

export interface CardProps {
  title?: string;
  description?: string;
}

export interface TextProps {
  content?: string;
}

export interface DividerProps {
  text?: string;
}

export interface RepeaterProps {
  initialRowCount?: number;
  maxRows?: number;
  addLabel?: string;
}
