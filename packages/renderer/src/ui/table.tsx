// Adapted from shadcn/ui Base UI Table (MIT). See ../../THIRD_PARTY_NOTICES.
import type { ComponentProps } from 'react';

export function Table({ className = '', ...props }: ComponentProps<'table'>) {
  return <div data-slot="table-container" className="formbraid-table-container">
    <table data-slot="table" className={`formbraid-table ${className}`} {...props} />
  </div>;
}
export function TableHeader({ className = '', ...props }: ComponentProps<'thead'>) {
  return <thead data-slot="table-header" className={`formbraid-table-header ${className}`} {...props} />;
}
export function TableBody({ className = '', ...props }: ComponentProps<'tbody'>) {
  return <tbody data-slot="table-body" className={`formbraid-table-body ${className}`} {...props} />;
}
export function TableRow({ className = '', ...props }: ComponentProps<'tr'>) {
  return <tr data-slot="table-row" className={`formbraid-table-row ${className}`} {...props} />;
}
export function TableHead({ className = '', ...props }: ComponentProps<'th'>) {
  return <th data-slot="table-head" className={`formbraid-table-head ${className}`} {...props} />;
}
export function TableCell({ className = '', ...props }: ComponentProps<'td'>) {
  return <td data-slot="table-cell" className={`formbraid-table-cell ${className}`} {...props} />;
}
