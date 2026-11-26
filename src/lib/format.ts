import { addDays, format, parseISO } from 'date-fns'

/** PHP number_format($n, $decimals) */
export function nf(n: number, decimals = 2): string {
  const v = Math.abs(n) < 0.5 * Math.pow(10, -decimals) ? 0 : n
  return v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}

export const euro = (n: number) => '€' + nf(n)
export const signedEuro = (v: number) => (v < 0 ? '-' : '') + '€' + nf(Math.abs(v))
export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100
export const round1 = (n: number) => Math.round((n + Number.EPSILON) * 10) / 10

/** 'YYYY-MM-DD' -> local Date at midnight */
export const d = (s: string) => parseISO(s)
export const iso = (date: Date) => format(date, 'yyyy-MM-dd')
export const today = () => {
  const t = new Date()
  return new Date(t.getFullYear(), t.getMonth(), t.getDate())
}
export const todayIso = () => iso(today())
export const shiftDays = (s: string, n: number) => iso(addDays(d(s), n))

export const plural = (word: string, n: number) => (n === 1 ? word : word + 's')

export function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0))
    .join('')
}

/** Flux's avatar initials (first letters of the first two words, upper-cased) */
export function avatarInitials(name: string): string {
  const parts = name.trim().split(' ').filter(Boolean)
  if (parts.length > 1) return (parts[0][0] + parts[1][0]).toUpperCase()
  if (parts.length === 1) return parts[0][0].toUpperCase() + (parts[0][1] ?? '').toLowerCase()
  return ''
}
