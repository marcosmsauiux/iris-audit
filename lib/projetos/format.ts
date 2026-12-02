import type { Period } from '@/types/projetos'

/** "2h atrás", "ontem", "3 dias atrás", "1 semana" */
export function relativeTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const then = new Date(iso).getTime()
  const now = Date.now()
  const diff = Math.max(0, now - then)
  const min = Math.floor(diff / 60000)
  const hour = Math.floor(diff / 3600000)
  const day = Math.floor(diff / 86400000)

  if (min < 1) return 'agora'
  if (min < 60) return `${min}min atrás`
  if (hour < 24) return `${hour}h atrás`
  if (day === 1) return 'ontem'
  if (day < 7) return `${day} dias atrás`
  const weeks = Math.floor(day / 7)
  if (weeks < 5) return weeks === 1 ? '1 semana' : `${weeks} semanas`
  const months = Math.floor(day / 30)
  return months <= 1 ? '1 mês' : `${months} meses`
}

/** Início do período (day/week/month) a partir de agora. */
export function periodStart(period: Period, ref = new Date()): Date {
  const d = new Date(ref)
  d.setHours(0, 0, 0, 0)
  if (period === 'week') {
    // semana começa na segunda
    const dow = (d.getDay() + 6) % 7
    d.setDate(d.getDate() - dow)
  } else if (period === 'month') {
    d.setDate(1)
  }
  return d
}

export const PERIOD_LABEL: Record<Period, string> = {
  day: 'Hoje',
  week: 'Esta semana',
  month: 'Este mês',
}

/** dd mmm (ex "05 jul") */
export function shortDate(iso: string | null | undefined): string {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
}

export function isOverdue(due: string | null | undefined): boolean {
  if (!due) return false
  const d = new Date(due)
  d.setHours(23, 59, 59, 999)
  return d.getTime() < Date.now()
}
