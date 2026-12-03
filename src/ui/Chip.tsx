import type { ReactNode } from 'react'

export type ChipTone = 'green' | 'amber' | 'red' | 'blue' | 'gray'

const TONE_CLASSES: Record<ChipTone, string> = {
  green: 'bg-status-green-bg text-status-green-text',
  amber: 'bg-status-amber-bg text-status-amber-text',
  red: 'bg-status-red-bg text-status-red-text',
  blue: 'bg-status-blue-bg text-status-blue-text',
  gray: 'bg-status-gray-bg text-status-gray-text',
}

export interface ChipProps {
  tone: ChipTone
  children: ReactNode
  className?: string
}

export function Chip({ tone, children, className = '' }: ChipProps) {
  return (
    <span
      className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm shrink-0 ${TONE_CLASSES[tone]} ${className}`.trim()}
    >
      {children}
    </span>
  )
}
