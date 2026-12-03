import type { CSSProperties } from 'react'

export interface IconProps {
  name: string
  filled?: boolean
  size?: number
  className?: string
}

export function Icon({ name, filled = false, size, className = '' }: IconProps) {
  const style: CSSProperties = {
    fontVariationSettings: filled ? "'FILL' 1" : "'FILL' 0",
    ...(size !== undefined ? { fontSize: `${size}px` } : {}),
  }

  return (
    <span
      className={`material-symbols-outlined ${className}`.trim()}
      style={style}
      aria-hidden="true"
    >
      {name}
    </span>
  )
}
