'use client'

import { useMemo } from 'react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import type { TooltipContentProps, TooltipValueType } from 'recharts'
import type { Issue } from '@/types/database'

interface Props { issues: Issue[]; isDark: boolean }
type TooltipNameType = string | number

function getLast7Days() {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i)); d.setHours(0,0,0,0); return d
  })
}

function CustomTooltip({ active, payload, label, isDark }: TooltipContentProps<TooltipValueType, TooltipNameType> & { isDark: boolean }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: isDark ? 'rgba(5,6,5,0.95)' : 'rgba(255,255,255,0.98)',
      border: `1px solid ${isDark ? '#050605' : '#FFFFFF'}`,
      borderRadius: 10, padding: '10px 14px',
      boxShadow: isDark ? '0 8px 30px rgba(5,6,5,0.6)' : '0 8px 30px rgba(5,6,5,0.12)',
      backdropFilter: 'blur(10px)',
    }}>
      <p style={{ fontSize: 11, fontFamily: 'Inter', color: isDark ? '#050605' : '#050605', margin: 0, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</p>
      {payload.map((entry, i: number) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: i > 0 ? 4 : 0 }}>
          <div style={{ width: 8, height: 8, borderRadius: 999, background: entry.color, boxShadow: `0 0 6px ${entry.color}` }} />
          <span style={{ fontSize: 11, color: isDark ? '#050605' : '#050605' }}>{entry.name === 'Detectados' ? 'Detectados' : 'Resolvidos'}:</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: '#FFFFFF' }}>{entry.value}</span>
        </div>
      ))}
    </div>
  )
}

export default function WeeklyChart({ issues, isDark }: Props) {
  const data = useMemo(() => {
    const days = getLast7Days()
    return days.map(day => {
      const next = new Date(day); next.setDate(next.getDate() + 1)
      return {
        day: day.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric' }),
        Detectados: issues.filter(i => { const t = new Date(i.detected_at); return t >= day && t < next }).length,
        Resolvidos: issues.filter(i => { if (!i.resolved_at) return false; const t = new Date(i.resolved_at); return t >= day && t < next }).length,
      }
    })
  }, [issues])

  const textMuted = isDark ? '#050605' : '#050605'

  return (
    <div style={{
      borderRadius: 20, border: `1px solid ${isDark ? '#050605' : '#FFFFFF'}`,
      background: isDark ? 'rgba(5,6,5,0.6)' : '#FFFFFF',
      backdropFilter: 'blur(10px)', padding: 20,
      boxShadow: isDark ? 'none' : '0 1px 3px rgba(5,6,5,0.04)',
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
        <div>
          <p className="font-mono" style={{ fontSize: 11, color: isDark ? '#FFFFFF' : '#050605', textTransform: 'uppercase', letterSpacing: '0.15em', margin: 0, fontWeight: 700 }}>Evolução</p>
          <h3 className="font-display" style={{ fontSize: 'clamp(17px, 2vw, 22px)', margin: '4px 0 0', color: '#FFFFFF' }}>Detectados vs Resolvidos</h3>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-end' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: textMuted, fontSize: 10 }}>
            <span style={{ width: 8, height: 8, borderRadius: 999, background: 'var(--critical)', boxShadow: '0 0 8px var(--critical)', display: 'inline-block' }} />Detectado
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: textMuted, fontSize: 10 }}>
            <span style={{ width: 8, height: 8, borderRadius: 999, background: 'var(--low)', boxShadow: '0 0 8px var(--low)', display: 'inline-block' }} />Resolvido
          </span>
        </div>
      </div>
      <div style={{ height: 160, margin: '0 -8px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="g-detected" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fb7185" stopOpacity={0.5} />
                <stop offset="100%" stopColor="#fb7185" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="g-resolved" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#34d399" stopOpacity={0.5} />
                <stop offset="100%" stopColor="#34d399" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="day" tick={{ fill: isDark ? '#050605' : '#050605', fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis hide />
            <Tooltip content={(props) => <CustomTooltip {...props} isDark={isDark} />} cursor={{ stroke: 'var(--accent)', strokeWidth: 1, strokeDasharray: '3 3' }} />
            <Area type="monotone" dataKey="Detectados" stroke="#fb7185" strokeWidth={2.5} fill="url(#g-detected)" animationDuration={1200} animationEasing="ease-out" activeDot={{ r: 5, fill: '#fb7185', strokeWidth: 2 }} />
            <Area type="monotone" dataKey="Resolvidos"  stroke="#34d399" strokeWidth={2.5} fill="url(#g-resolved)" animationDuration={1400} animationEasing="ease-out" animationBegin={200} activeDot={{ r: 5, fill: '#34d399', strokeWidth: 2 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
