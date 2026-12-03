export interface ToggleProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label?: string
  disabled?: boolean
  className?: string
}

export function Toggle({
  checked,
  onChange,
  label,
  disabled = false,
  className = '',
}: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`inline-flex items-center gap-gutter-sm cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${className}`.trim()}
    >
      {label ? (
        <span
          className={`font-label text-label-sm ${
            checked ? 'text-primary' : 'text-light-on-surface-variant'
          }`}
        >
          {label}
        </span>
      ) : null}
      <span
        className={`w-9 h-5 rounded-full p-0.5 flex items-center transition-colors duration-state-change ${
          checked ? 'bg-primary' : 'bg-light-surface-container-high'
        }`}
      >
        <span
          className={`w-4 h-4 rounded-full transition-transform duration-state-change ${
            checked
              ? 'bg-on-primary translate-x-4'
              : 'bg-light-surface-container-lowest translate-x-0'
          }`}
        />
      </span>
    </button>
  )
}
