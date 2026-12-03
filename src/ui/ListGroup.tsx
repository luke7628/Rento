import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from './Icon'

export interface ListGroupProps {
  title?: string
  children: ReactNode
  className?: string
}

export function ListGroup({ title, children, className = '' }: ListGroupProps) {
  return (
    <section className={`flex flex-col gap-gutter-sm ${className}`.trim()}>
      {title ? (
        <h2 className="font-label text-label-md text-light-on-surface-variant px-gutter-xs">
          {title}
        </h2>
      ) : null}
      <ul className="bg-light-surface-container-lowest rounded-lg divide-y divide-light-outline-variant overflow-hidden">
        {children}
      </ul>
    </section>
  )
}

export interface ListRowProps {
  label: ReactNode
  description?: ReactNode
  value?: ReactNode
  chevron?: boolean
  onClick?: () => void
  to?: string
  leftIcon?: string
  tone?: 'default' | 'primary' | 'destructive'
  className?: string
}

const TONE_LABEL_CLASSES: Record<NonNullable<ListRowProps['tone']>, string> = {
  default: 'font-body text-body-md text-light-on-surface',
  primary: 'font-label text-label-lg text-primary',
  destructive: 'font-label text-label-lg text-error',
}

export function ListRow({
  label,
  description,
  value,
  chevron = false,
  onClick,
  to,
  leftIcon,
  tone = 'default',
  className = '',
}: ListRowProps) {
  const isInteractive = Boolean(to || onClick)
  const baseClass = `w-full px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md text-left ${
    isInteractive
      ? 'hover:bg-light-surface-container-low transition-colors duration-state-change cursor-pointer'
      : ''
  } ${className}`.trim()

  const content = (
    <>
      <div className="flex items-center gap-gutter-sm min-w-0">
        {leftIcon ? (
          <Icon
            name={leftIcon}
            className={`text-title-md shrink-0 ${
              tone === 'destructive' ? 'text-error' : 'text-primary'
            }`}
          />
        ) : null}
        <div className="flex flex-col min-w-0">
          <span className={`${TONE_LABEL_CLASSES[tone]} truncate`}>{label}</span>
          {description ? (
            <span className="font-body text-body-sm text-light-on-surface-variant truncate">
              {description}
            </span>
          ) : null}
        </div>
      </div>
      {value !== undefined || chevron ? (
        <div className="flex items-center gap-gutter-xs shrink-0">
          {value !== undefined ? (
            <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
              {value}
            </span>
          ) : null}
          {chevron ? (
            <Icon
              name="chevron_right"
              className="text-light-on-surface-variant text-title-lg"
            />
          ) : null}
        </div>
      ) : null}
    </>
  )

  if (to) {
    return (
      <li>
        <Link to={to} className={baseClass}>
          {content}
        </Link>
      </li>
    )
  }

  if (onClick) {
    return (
      <li>
        <button type="button" onClick={onClick} className={baseClass}>
          {content}
        </button>
      </li>
    )
  }

  return <li className={baseClass}>{content}</li>
}
