import type { ChoiceValue } from '@myformbraid/core';
import type { FocusEvent } from 'react';
import type { FieldRenderProps } from '../types/field';
import { Button } from '../ui/button';
import { Checkbox, RadioGroup, RadioItem, Switch } from '../ui/choice';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

function leaveGroup(event: FocusEvent<HTMLElement>, field: FieldRenderProps) {
  if (!event.currentTarget.contains(event.relatedTarget)) field.onBlur();
}

export function RadioField(field: FieldRenderProps) {
  const firstEnabled = field.choices.findIndex(item => !item.disabled);
  return (
    <RadioGroup value={field.value as ChoiceValue | null} onValueChange={value => field.onChange(value)}
      disabled={field.disabled} readOnly={field.readOnly} onBlur={event => leaveGroup(event, field)}
      aria-required={field.required} aria-invalid={!!field.error} aria-labelledby={field.labelledBy} aria-describedby={field.describedBy}
      className="formbraid-choices" data-form-size={field.size} data-orientation={field.props.orientation ?? 'horizontal'}>
      {field.choices.length === 0 && <span className="formbraid-muted">暂无可选项</span>}
      {field.choices.map((item, index) => (
        <label className="formbraid-choice" key={`${typeof item.value}:${item.value}`}>
          <RadioItem value={item.value} data-form-size={field.size} disabled={item.disabled} aria-invalid={!!field.error} ref={index === firstEnabled ? field.inputRef : undefined} />
          <span>{item.label}</span>
        </label>
      ))}
    </RadioGroup>
  );
}

export function CheckboxField(field: FieldRenderProps) {
  const selected = field.value as ChoiceValue[];
  const firstEnabled = field.choices.findIndex(item => !item.disabled);
  return (
    <div role="group" className="formbraid-choices" data-form-size={field.size} data-orientation={field.props.orientation ?? 'horizontal'}
      aria-labelledby={field.labelledBy} aria-describedby={field.describedBy} aria-invalid={!!field.error}
      onBlur={event => leaveGroup(event, field)}>
      {field.choices.length === 0 && <span className="formbraid-muted">暂无可选项</span>}
      {field.choices.map((item, index) => (
        <label className="formbraid-choice" key={`${typeof item.value}:${item.value}`}>
          <Checkbox checked={selected.some(value => Object.is(value, item.value))} data-form-size={field.size} disabled={field.disabled || item.disabled} aria-invalid={!!field.error}
            readOnly={field.readOnly} ref={index === firstEnabled ? field.inputRef : undefined}
            onCheckedChange={checked => field.onChange(checked
              ? [...selected, item.value]
              : selected.filter(value => !Object.is(value, item.value)))} />
          <span>{item.label}</span>
        </label>
      ))}
    </div>
  );
}

export function SelectField(field: FieldRenderProps) {
  const value = field.value as ChoiceValue | null;
  return (
    <div className="formbraid-control-row" data-form-size={field.size}>
      <Select<ChoiceValue> items={field.choices} value={value} onValueChange={field.onChange}
        disabled={field.disabled} readOnly={field.readOnly}>
        <SelectTrigger id={field.id} ref={field.inputRef} size={field.size === 'sm' ? 'sm' : 'default'} data-form-size={field.size} onBlur={field.onBlur}
          aria-labelledby={field.labelledBy} aria-describedby={field.describedBy} aria-required={field.required} aria-invalid={!!field.error}>
          <SelectValue placeholder={typeof field.props.placeholder === 'string' ? field.props.placeholder : '请选择'}>
            {selected => selected === null
              ? (typeof field.props.placeholder === 'string' ? field.props.placeholder : '请选择')
              : field.choices.find(item => Object.is(item.value, selected))?.label ?? String(selected)}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {field.choices.map(item => <SelectItem key={`${typeof item.value}:${item.value}`} value={item.value} disabled={item.disabled}>{item.label}</SelectItem>)}
          {field.choices.length === 0 && <div className="formbraid-empty-options">暂无可选项</div>}
        </SelectContent>
      </Select>
      {field.props.clearable !== false && value !== null && <Button variant="ghost" size={field.size === 'lg' ? 'lg' : 'sm'} disabled={field.disabled || field.readOnly}
        aria-label="清空选择" aria-describedby={field.labelledBy} onClick={() => { field.onChange(null); field.onBlur(); }}>清空</Button>}
    </div>
  );
}

export function ToggleField(field: FieldRenderProps) {
  return (
    <div className="formbraid-control-row" data-form-size={field.size}>
      <Switch id={field.id} ref={field.inputRef} size={field.size === 'sm' ? 'sm' : 'default'} data-form-size={field.size} checked={field.value === true} onCheckedChange={field.onChange}
        onBlur={field.onBlur} disabled={field.disabled} readOnly={field.readOnly}
        aria-labelledby={field.labelledBy} aria-describedby={field.describedBy} aria-invalid={!!field.error} />
      {typeof field.props.text === 'string' && <span>{field.props.text}</span>}
    </div>
  );
}
