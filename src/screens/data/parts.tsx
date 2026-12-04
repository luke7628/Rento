import type { ComponentProps, ReactNode } from 'react';
import type { TileState } from '../../domain';
import { Chip, type ChipTone } from '../../ui';

export function Table({ head, children, foot }: { head: ReactNode[]; children: ReactNode; foot?: ReactNode }) {
  return (
    <div className="bg-light-surface-container-lowest rounded-lg overflow-x-auto">
      <table className="w-full border-collapse font-body text-body-sm">
        <thead>
          <tr className="border-b border-light-outline-variant text-left">
            {head.map((h, i) => (
              <th key={i} className="px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-surface-variant whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-light-outline-variant">{children}</tbody>
        {foot ? <tfoot className="border-t border-light-outline-variant">{foot}</tfoot> : null}
      </table>
    </div>
  );
}

export function Td({ children, className = '', colSpan }: { children?: ReactNode; className?: string; colSpan?: number }) {
  return (
    <td colSpan={colSpan} className={`px-gutter-md py-gutter-sm text-light-on-surface align-middle ${className}`.trim()}>
      {children}
    </td>
  );
}

const box =
  'bg-light-surface-container rounded-sm px-gutter-sm py-1.5 font-body text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant/60 outline-none focus:ring-2 focus:ring-primary/20';

export function TextBox(props: ComponentProps<'input'>) {
  return <input {...props} className={`${box} ${props.className ?? ''}`} />;
}

export function SelectBox(props: ComponentProps<'select'>) {
  return <select {...props} className={`${box} cursor-pointer ${props.className ?? ''}`} />;
}

export function EditCell({ value, placeholder, onSave, className = '' }: { value: string; placeholder?: string; onSave: (v: string) => void; className?: string }) {
  return (
    <input
      key={value}
      defaultValue={value}
      placeholder={placeholder}
      onBlur={(e) => {
        const v = e.currentTarget.value.trim();
        if (v !== value) onSave(v);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
        if (e.key === 'Escape') {
          e.currentTarget.value = value;
          e.currentTarget.blur();
        }
      }}
      className={`w-full min-w-24 bg-transparent rounded-sm px-1 -mx-1 py-0.5 outline-none hover:bg-light-surface-container focus:bg-light-surface-container placeholder:text-light-on-surface-variant/50 ${className}`.trim()}
    />
  );
}

const STATE: Record<TileState, [ChipTone, string]> = {
  vacant: ['gray', 'Vacant'],
  incoming: ['blue', 'Incoming'],
  paid: ['green', 'Paid'],
  due: ['gray', 'Due'],
  partial: ['amber', 'Partial'],
  overdue: ['red', 'Overdue'],
};

export function StateChip({ state }: { state: TileState | 'former' }) {
  if (state === 'former') return <Chip tone="gray">Moved out</Chip>;
  const [tone, label] = STATE[state];
  return <Chip tone={tone}>{label}</Chip>;
}

export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-gutter-sm">{children}</div>;
}
