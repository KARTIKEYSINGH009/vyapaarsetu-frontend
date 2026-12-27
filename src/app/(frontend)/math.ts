export type Item = { paise: number; quantity: number; product: string }
export const money = (n: number) =>
  '₹' + (n / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })
export const offer = (row: Item) => Math.round((row.paise * 139) / 150)
export const saving = (row: Item) => (row.paise - offer(row)) * row.quantity
