// Calendar/popover composition adapted from shadcn/ui Base UI (MIT). See ../../THIRD_PARTY_NOTICES.
import { useEffect, useRef, useState } from 'react';
import type { ComponentProps } from 'react';
import { Popover } from '@base-ui/react/popover';
import { DayPicker, getDefaultClassNames } from '@daypicker/react';
import type { DayButton } from '@daypicker/react';
import { zhCN } from '@daypicker/react/locale';
import { CalendarIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { format } from 'date-fns';
import { Button, buttonVariants } from './button';
import { usePortalContainer } from './portal-container';

export interface DatePickerProps extends Omit<ComponentProps<'button'>, 'children' | 'value' | 'defaultValue' | 'onChange'> {
  size?: 'sm' | 'default' | 'lg';
  value: Date | undefined;
  onValueChange(value: Date | undefined): void;
  min?: Date | undefined;
  max?: Date | undefined;
  placeholder?: string | undefined;
}

const calendarClasses = {
  ...Object.fromEntries(Object.keys(getDefaultClassNames()).map(key => [key, `formbraid-calendar-${key}`])),
  day: 'formbraid-calendar-day formbraid:group/day',
  button_previous: `${buttonVariants({ variant: 'ghost' })} formbraid-calendar-button_previous`,
  button_next: `${buttonVariants({ variant: 'ghost' })} formbraid-calendar-button_next`,
};

function CalendarDayButton({ className = '', day, modifiers, ...props }: ComponentProps<typeof DayButton>) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (modifiers.focused) ref.current?.focus(); }, [modifiers.focused]);

  return <Button
    ref={ref}
    variant="ghost"
    size="icon"
    data-selected-single={modifiers.selected && !modifiers.range_start && !modifiers.range_end && !modifiers.range_middle}
    className={`formbraid-calendar-day_button ${className}`}
    {...props}
  />;
}

const calendarComponents: NonNullable<ComponentProps<typeof DayPicker>['components']> = {
  DayButton: CalendarDayButton,
  Chevron: ({ orientation, className = '', ...props }) => {
    const Icon = orientation === 'left' ? ChevronLeftIcon : orientation === 'right' ? ChevronRightIcon : ChevronDownIcon;
    return <Icon className={`formbraid-calendar-chevron ${className}`} {...props} />;
  },
};

export function DatePicker({
  value,
  onValueChange,
  min,
  max,
  placeholder = '请选择日期',
  disabled,
  size = 'default',
  className = '',
  onMouseDown,
  ...triggerProps
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const container = usePortalContainer();
  const disabledDays = [...(min ? [{ before: min }] : []), ...(max ? [{ after: max }] : [])];

  function selectDate(date: Date | undefined) {
    onValueChange(date);
    setOpen(false);
  }

  return (
    <div className="formbraid-control-row" data-form-size={size}>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger
          {...triggerProps}
          onMouseDown={onMouseDown}
          type="button"
          disabled={disabled}
          data-form-size={size}
          className={`${buttonVariants({ variant: 'outline', size })} formbraid-date-trigger ${className}`}
        >
          <span data-placeholder={value === undefined || undefined}>
            {value === undefined ? placeholder : format(value, 'yyyy-MM-dd')}
          </span>
          <CalendarIcon />
        </Popover.Trigger>
        {container && <Popover.Portal container={container}>
          <Popover.Positioner sideOffset={4} align="start" className="formbraid-positioner">
            <Popover.Popup data-slot="popover-content" className="formbraid-popover-content formbraid-calendar-popup" aria-label="选择日期">
              <DayPicker
                mode="single"
                locale={zhCN}
                selected={value}
                {...(value ? { defaultMonth: value } : {})}
                showOutsideDays
                classNames={calendarClasses}
                components={calendarComponents}
                disabled={disabledDays}
                {...(min ? { startMonth: min } : {})}
                {...(max ? { endMonth: max } : {})}
                onSelect={selectDate}
              />
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>}
      </Popover.Root>
      {value !== undefined && <Button
        variant="ghost"
        size={size === 'lg' ? 'lg' : 'sm'}
        disabled={disabled}
        aria-label="清空日期"
        aria-describedby={triggerProps['aria-labelledby']}
        onMouseDown={onMouseDown}
        onClick={() => selectDate(undefined)}
      >清空</Button>}
    </div>
  );
}
