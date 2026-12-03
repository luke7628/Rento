export interface SegmentedOption<T extends string> {
  value: T
  label: string
}

export interface SegmentedProps<T extends string> {
  options: SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
  ariaLabel?: string
  className?: string
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className = '',
}: SegmentedProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      className={`grid p-gutter-xs rounded-md bg-light-surface-container-high ${className}`.trim()}
    >
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.value)}
            className={`py-gutter-xs px-gutter-md rounded-sm font-label text-label-md transition-colors duration-state-change cursor-pointer ${
              selected
                ? 'bg-light-surface-container-lowest text-light-on-surface'
                : 'text-light-on-surface-variant'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
