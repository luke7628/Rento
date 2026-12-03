export function formatMoney(amount: number): string {
  const rounded = Math.round(amount)
  const formatted = Math.abs(rounded).toLocaleString('en-AU')
  return rounded < 0 ? `-$${formatted}` : `$${formatted}`
}
