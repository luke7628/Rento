export interface PropertyLogoProps {
  name: string
  size?: number
  className?: string
}

export function PropertyLogo({ name, size = 40, className = '' }: PropertyLogoProps) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
      className={`inline-flex items-center justify-center shrink-0 rounded-md bg-primary text-on-primary font-title select-none ${className}`.trim()}
    >
      {initials || '?'}
    </span>
  )
}
