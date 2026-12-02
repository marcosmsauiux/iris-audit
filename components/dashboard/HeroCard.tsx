'use client'

import { useMemo } from 'react'
import { AreaChart, Area, ResponsiveContainer } from 'recharts'
import { AlertCircle, ArrowUpRight } from 'lucide-react'
import type { Profile, Issue, Audit } from '@/types/database'

interface Props {
  profile: Profile | null
  openIssues: Issue[]
  staleIssues: Issue[]
  lastAudit: Audit | null
  period: string
  isDark: boolean
}

const ACCENT = 'var(--accent, #a78bfa)'

const weeklyMock = [
  { detected: 8 }, { detected: 5 }, { detected: 12 }, { detected: 6 },
  { detected: 9 }, { detected: 2 }, { detected: 1 },
]

function buildSparkline(issues: Issue[]) {
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date()
    day.setDate(day.getDate() - (6 - i))
    day.setHours(0, 0, 0, 0)
    const next = new Date(day)
    next.setDate(next.getDate() + 1)
    const detected = issues.filter(issue => {
      const time = new Date(issue.detected_at)
      return time >= day && time < next
    }).length
    return { detected: detected || weeklyMock[i].detected }
  })
}

export default function HeroCard({ openIssues, staleIssues, period, isDark }: Props) {
  const totalOpen = openIssues.length
  const stale = staleIssues.length
  const periodLabel = period === 'hoje' ? 'hoje' : period === 'semana' ? 'esta semana' : 'este mes'
  const sparkData = useMemo(() => buildSparkline(openIssues), [openIssues])

  return (
    <div style={{
      position: 'relative',
      overflow: 'hidden',
      borderRadius: 14,
      border: '1px solid var(--border)',
      background: 'var(--bg-card)',
      padding: 24,
      boxShadow: isDark ? 'none' : '0 1px 2px rgba(5,6,5,0.05), 0 16px 36px -28px rgba(5,6,5,0.22)',
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 12 }}>
        <div>
          <p className="font-mono" style={{ fontSize: 11, color: ACCENT, textTransform: 'uppercase', letterSpacing: '0.15em', margin: 0, fontWeight: 700 }}>
            Erros abertos
          </p>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '3px 0 0' }}>
            Periodo: <span style={{ color: ACCENT, fontWeight: 700 }}>{periodLabel}</span>
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '4px 10px', borderRadius: 999, background: 'var(--accent-soft)', border: '1px solid var(--accent-border)' }}>
          <ArrowUpRight size={12} color="var(--accent-strong)" />
          <span className="font-mono" style={{ fontSize: 11, fontWeight: 700, color: ACCENT }}>+24%</span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16, marginBottom: 16 }}>
        <p className="font-display" style={{ fontSize: 'clamp(64px, 7vw, 96px)', lineHeight: 1, color: 'var(--text-base)', margin: 0 }}>
          {totalOpen}
        </p>
        <div style={{ paddingBottom: 10 }}>
          <p style={{ fontSize: 'clamp(14px, 1.2vw, 17px)', color: 'var(--text-base)', margin: 0, fontWeight: 600, lineHeight: 1.3 }}>erros</p>
          <p style={{ fontSize: 'clamp(14px, 1.2vw, 17px)', color: 'var(--text-muted)', margin: 0, lineHeight: 1.3 }}>abertos</p>
        </div>
      </div>

      {stale > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', borderRadius: 10, background: 'rgba(251,113,133,0.10)', border: '1px solid rgba(251,113,133,0.28)', marginBottom: 14 }}>
          <AlertCircle size={14} color="var(--critical)" />
          <span style={{ fontSize: 12, color: 'var(--critical)', fontWeight: 500 }}>
            <span style={{ fontWeight: 700 }}>{stale} erro{stale > 1 ? 's' : ''}</span> sem movimento acima do prazo
          </span>
        </div>
      )}

      <div style={{ height: 44, margin: '0 -8px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={sparkData}>
            <defs>
              <linearGradient id="hero-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.55} />
                <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area type="monotone" dataKey="detected" stroke="var(--accent)" strokeWidth={2.5} fill="url(#hero-grad)" dot={false} animationDuration={1200} animationEasing="ease-out" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
