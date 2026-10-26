import { format, parseISO } from 'date-fns';
import type { FieldRenderProps } from '../types/field';
import { DatePicker } from '../ui/date-picker';

export default function DateField(field: FieldRenderProps) {
  const value = field.value as string | null;

  // 先执行弹层 / 清空的 click，避免原字段失焦插入错误文案后把按钮推离鼠标。
  return (
    <DatePicker
      size={field.size}
      id={field.id}
      ref={field.inputRef}
      value={value === null ? undefined : parseISO(value)}
      min={typeof field.props.min === 'string' ? parseISO(field.props.min) : undefined}
      max={typeof field.props.max === 'string' ? parseISO(field.props.max) : undefined}
      placeholder={typeof field.props.placeholder === 'string' ? field.props.placeholder : undefined}
      disabled={field.disabled || field.readOnly}
      onMouseDown={event => { if (event.button === 0) event.preventDefault(); }}
      onValueChange={date => {
        field.onChange(date ? format(date, 'yyyy-MM-dd') : null);
        field.onBlur();
      }}
      onBlur={field.onBlur}
      aria-labelledby={field.labelledBy}
      aria-describedby={field.describedBy}
      aria-invalid={!!field.error}
      aria-required={field.required}
    />
  );
}
