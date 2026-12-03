import type { ButtonHTMLAttributes, ReactNode } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'plain' | 'destructive'

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:opacity-90',
  secondary:
    'bg-light-surface-container text-light-on-surface hover:bg-light-surface-container-high',
  plain: 'bg-transparent text-primary hover:bg-primary-container',
  destructive: 'bg-transparent text-error hover:bg-error-container',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  fullWidth?: boolean
  children: ReactNode
}

export function Button({
  variant = 'primary',
  fullWidth = false,
  type = 'button',
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-gutter-xs rounded-md px-gutter-lg py-gutter-md font-label text-label-lg transition-colors duration-state-change cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${VARIANT_CLASSES[variant]} ${fullWidth ? 'w-full' : ''} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  )
}
