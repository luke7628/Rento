import type { ReactNode } from 'react'

export interface LargeTitleProps {
  title: string
  right?: ReactNode
  className?: string
}

export function LargeTitle({ title, right, className = '' }: LargeTitleProps) {
  return (
    <header
      className={`px-page-margin pt-gutter-xl pb-gutter-xs flex items-center justify-between gap-gutter-md ${className}`.trim()}
    >
      <h1 className="font-display text-display-lg-mobile text-light-on-surface">
        {title}
      </h1>
      {right ? <div className="shrink-0">{right}</div> : null}
    </header>
  )
}
