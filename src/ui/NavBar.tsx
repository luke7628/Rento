import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from './Icon'

export interface NavBarProps {
  backLabel?: string
  backTo?: string
  onBack?: () => void
  title: string
  subtitle?: string
  right?: ReactNode
  className?: string
}

export function NavBar({
  backLabel,
  backTo,
  onBack,
  title,
  subtitle,
  right,
  className = '',
}: NavBarProps) {
  const navigate = useNavigate()

  const backContent = backLabel ? (
    <>
      <Icon name="chevron_left" className="text-title-lg" />
      <span>{backLabel}</span>
    </>
  ) : null

  const backClass =
    'inline-flex items-center gap-gutter-xs text-primary font-label text-label-lg py-gutter-xs justify-self-start cursor-pointer'

  return (
    <header
      className={`sticky top-0 z-20 min-h-12 bg-light-surface-container-lowest/85 backdrop-blur-md border-b border-light-outline-variant px-page-margin grid grid-cols-3 items-center ${className}`.trim()}
    >
      <div className="flex justify-start min-w-0">
        {backLabel && backTo ? (
          <Link to={backTo} className={backClass}>
            {backContent}
          </Link>
        ) : backLabel ? (
          <button
            type="button"
            onClick={onBack ?? (() => navigate(-1))}
            className={backClass}
          >
            {backContent}
          </button>
        ) : null}
      </div>

      <div className="flex flex-col items-center min-w-0">
        <h1 className="font-title text-title-md text-light-on-surface leading-tight text-center truncate max-w-full">
          {title}
        </h1>
        {subtitle ? (
          <p className="font-label text-label-sm text-light-on-surface-variant text-center truncate max-w-full">
            {subtitle}
          </p>
        ) : null}
      </div>

      <div className="flex justify-end min-w-0">{right}</div>
    </header>
  )
}
