import type { InputHTMLAttributes, ReactNode } from 'react';

export function Page({ children }: { children: ReactNode }) {
  return <main className="flex-1 flex flex-col gap-section px-page-margin pt-gutter-md pb-gutter-xl">{children}</main>;
}

export function Card({ children, className = '', onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  const cls = `bg-light-surface-container-lowest rounded-lg p-gutter-lg text-left ${className}`.trim();
  return onClick ? (
    <button type="button" onClick={onClick} className={`${cls} w-full cursor-pointer active:opacity-80`}>
      {children}
    </button>
  ) : (
    <div className={cls}>{children}</div>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between px-gutter-xs">
      <h2 className="font-title text-title-md text-light-on-surface">{children}</h2>
      {right}
    </div>
  );
}

export function FieldGroup({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-gutter-xs">
      {title ? <h3 className="font-label text-label-md text-light-on-surface-variant px-gutter-xs">{title}</h3> : null}
      <div className="bg-light-surface-container-lowest rounded-lg divide-y divide-light-outline-variant overflow-hidden border border-light-outline-variant/60">
        {children}
      </div>
    </section>
  );
}

export function Field({ label, children, hint }: { label: ReactNode; children: ReactNode; hint?: ReactNode }) {
  return (
    <label className="flex items-center justify-between gap-gutter-md px-gutter-lg min-h-12 py-gutter-sm">
      <span className="font-body text-body-md text-light-on-surface shrink-0">
        {label}
        {hint ? <span className="block font-body text-body-sm text-light-on-surface-variant">{hint}</span> : null}
      </span>
      <span className="flex items-center justify-end gap-gutter-xs min-w-0 flex-1 text-right font-body text-body-md text-light-on-surface-variant tabular-nums">
        {children}
      </span>
    </label>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full min-w-0 bg-transparent text-right font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant/60 outline-none ${props.className ?? ''}`}
    />
  );
}

export function MoneyInput({ value, onChange, autoFocus }: { value: number; onChange: (v: number) => void; autoFocus?: boolean }) {
  return (
    <span className="flex items-center justify-end gap-0.5 w-28">
      <span>$</span>
      <Input
        inputMode="numeric"
        value={value ? String(value) : ''}
        placeholder="0"
        autoFocus={autoFocus}
        onChange={(e) => onChange(Number(e.target.value.replace(/[^0-9]/g, '')) || 0)}
      />
    </span>
  );
}

export function DateInput({ value, onChange, min }: { value: string; onChange: (v: string) => void; min?: string }) {
  return (
    <input
      type="date"
      value={value}
      min={min}
      onChange={(e) => e.target.value && onChange(e.target.value)}
      className="bg-light-surface-container rounded-sm px-gutter-sm py-1 font-label text-label-md text-light-on-surface outline-none"
    />
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant">{children}</p>;
}
