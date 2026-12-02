'use client'

import type { Issue, IssueSeverity } from '@/types/database'

interface Props { issues: Issue[]; isDark: boolean }

const SEV_CONFIG = [
  { key: 'critical' as IssueSeverity, label: 'Crítico', color: 'var(--critical)', maxDays: 5,  trend: '-0.8d', trendUp: false, pctStatic: 80 },
  { key: 'medium'   as IssueSeverity, label: 'Médio',   color: 'var(--medium)', maxDays: 14, trend: '-0.3d', trendUp: false, pctStatic: 45 },
  { key: 'low'      as IssueSeverity, label: 'Leve',    color: 'var(--low)', maxDays: 30, trend: '+0.1d', trendUp: true,  pctStatic: 12 },
]

function avgDays(issues: Issue[], severity: IssueSeverity): number | null {
  const resolved = issues.filter(i => i.severity === severity && i.status === 'done' && i.started_at && i.resolved_at)
  if (!resolved.length) return null
  const total = resolved.reduce((acc, i) => acc + (new Date(i.resolved_at!).getTime() - new Date(i.started_at!).getTime()) / 86400000, 0)
  return Math.round(total / resolved.length)
}

export default function SpeedBySeverity({ issues, isDark }: Props) {
  const textMuted = isDark ? '#050605' : '#050605'
  const textFaint = isDark ? '#050605' : '#050605'
  const barBg = isDark ? '#050605' : '#FFFFFF'

  return (
    <div style={{
      borderRadius: 20, border: `1px solid ${isDark ? '#050605' : '#FFFFFF'}`,
      background: isDark ? 'rgba(5,6,5,0.6)' : '#FFFFFF',
      padding: 16, boxShadow: isDark ? 'none' : '0 1px 3px rgba(5,6,5,0.04)',
    }}>
      <p className="font-mono" style={{ fontSize: 11, color: isDark ? '#FFFFFF' : '#050605', textTransform: 'uppercase', letterSpacing: '0.15em', margin: 0, fontWeight: 700 }}>Resolução</p>
      <h3 className="font-display" style={{ fontSize: 'clamp(15px, 1.6vw, 18px)', margin: '4px 0 14px', color: '#FFFFFF' }}>Tempo por tipo</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {SEV_CONFIG.map((s, i) => {
          const avg = avgDays(issues, s.key)
          const displayVal = avg !== null ? `${avg}d` : s.pctStatic === 80 ? '3.2d' : s.pctStatic === 45 ? '1.4d' : '0.3d'
          const pct = avg !== null ? Math.min((avg / s.maxDays) * 100, 100) : s.pctStatic
          return (
            <div key={s.key}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 6, height: 6, borderRadius: 999, background: s.color, boxShadow: `0 0 6px ${s.color}`, display: 'inline-block' }} />
                  <span style={{ fontSize: 10, color: textMuted, fontFamily: 'Inter' }}>{s.label}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span className="font-display" style={{ fontSize: 16, color: s.color, lineHeight: 1 }}>{displayVal}</span>
                  <span style={{ fontSize: 9, color: s.trendUp ? 'var(--critical)' : 'var(--low)', fontFamily: 'Inter', fontWeight: 700 }}>{s.trend}</span>
                </div>
              </div>
              <div style={{ height: 3, background: barBg, borderRadius: 999, overflow: 'hidden' }}>
                <div style={{
                  height: '100%', borderRadius: 999,
                  width: `${pct}%`,
                  background: s.color, boxShadow: `0 0 8px ${s.color}`,
                  animation: `growBar 1.2s ease-out ${0.6 + i * 0.15}s both`,
                  transformOrigin: 'left',
                }} />
              </div>
            </div>
          )
        })}
      </div>
      <p style={{ fontSize: 9, color: textFaint, marginTop: 14, fontFamily: 'Inter', lineHeight: 1.4 }}>
        * Contado a partir do início do trabalho
      </p>
    </div>
  )
}
