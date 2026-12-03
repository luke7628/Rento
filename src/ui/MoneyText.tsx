import { formatMoney } from './money'

export interface MoneyTextProps {
  amount: number
  className?: string
}

export function MoneyText({ amount, className = '' }: MoneyTextProps) {
  return <span className={`tabular-nums ${className}`.trim()}>{formatMoney(amount)}</span>
}
