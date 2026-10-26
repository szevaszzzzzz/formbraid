import { NumberField } from '@base-ui/react/number-field';
import type { FieldRenderProps } from '../types/field';
import { Input, Textarea } from '../ui/input';

export function TextInput(field: FieldRenderProps) {
  return <Input id={field.id} ref={field.inputRef} data-form-size={field.size} value={field.value === null ? '' : String(field.value)}
    onChange={event => field.onChange(event.target.value)} onBlur={field.onBlur}
    disabled={field.disabled} readOnly={field.readOnly} aria-required={field.required}
    aria-invalid={!!field.error} aria-labelledby={field.labelledBy} aria-describedby={field.describedBy}
    placeholder={typeof field.props.placeholder === 'string' ? field.props.placeholder : ''} />;
}

export function TextArea(field: FieldRenderProps) {
  return <Textarea id={field.id} ref={field.inputRef} data-form-size={field.size} value={field.value === null ? '' : String(field.value)}
    onChange={event => field.onChange(event.target.value)} onBlur={field.onBlur}
    disabled={field.disabled} readOnly={field.readOnly} aria-required={field.required}
    aria-invalid={!!field.error} aria-labelledby={field.labelledBy} aria-describedby={field.describedBy}
    rows={typeof field.props.rows === 'number' ? field.props.rows : 3}
    placeholder={typeof field.props.placeholder === 'string' ? field.props.placeholder : ''} />;
}

export function NumberInput(field: FieldRenderProps) {
  return (
    <NumberField.Root id={field.id} value={field.value as number | null} onValueChange={value => field.onChange(value)}
      disabled={field.disabled} readOnly={field.readOnly} step={typeof field.props.step === 'number' ? field.props.step : 'any'}
      locale="en-US" format={{ useGrouping: false, maximumFractionDigits: 20 }}>
      <NumberField.Input ref={field.inputRef} data-form-size={field.size} className="formbraid-input" onBlur={field.onBlur}
        aria-required={field.required} aria-invalid={!!field.error} aria-labelledby={field.labelledBy} aria-describedby={field.describedBy}
        placeholder={typeof field.props.placeholder === 'string' ? field.props.placeholder : ''} />
    </NumberField.Root>
  );
}
