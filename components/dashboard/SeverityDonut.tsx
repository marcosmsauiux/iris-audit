'use client'

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import type { Issue } from '@/types/database'

interface Props { issues: Issue[]; isDark: boolean }

const SEV = [
  { key: 'critical', label: 'Crítico', color: '#fb7185' },
  { key: 'medium',   label: 'Médio',   color: '#fbbf24' },
  { key: 'low',      label: 'Leve',    color: '#34d399' },
] as const

export default function SeverityDonut({ issues, isDark }: Props) {
  const data = SEV.map(s => ({
    name: s.label,
    value: issues.filter(i => i.severity === s.key).length,
    color: s.color,
  }))
  const total = data.reduce((a, b) => a + b.value, 0)
  const textMuted = isDark ? '#050605' : '#050605'
  const textFaint = isDark ? '#050605' : '#050605'

  return (
    <div style={{
      borderRadius: 20, border: `1px solid ${isDark ? '#050605' : '#FFFFFF'}`,
      background: isDark ? 'rgba(5,6,5,0.6)' : '#FFFFFF',
      padding: 16, boxShadow: isDark ? 'none' : '0 1px 3px rgba(5,6,5,0.04)',
    }}>
      <p className="font-mono" style={{ fontSize: 11, color: isDark ? '#FFFFFF' : '#050605', textTransform: 'uppercase', letterSpacing: '0.15em', margin: 0, fontWeight: 700 }}>Distribuição</p>
      <h3 className="font-display" style={{ fontSize: 'clamp(15px, 1.6vw, 18px)', margin: '4px 0 10px', color: '#FFFFFF' }}>Severidade</h3>
      <div style={{ height: 108, position: 'relative' }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={total > 0 ? data : [{ name: 'Vazio', value: 1, color: isDark ? '#050605' : '#FFFFFF' }]}
              innerRadius={30} outerRadius={48} paddingAngle={3} dataKey="value" stroke="none"
              animationDuration={1200} animationEasing="ease-out" animationBegin={400}
            >
              {(total > 0 ? data : [{ color: isDark ? '#050605' : '#FFFFFF' }]).map((entry, i) => (
                <Cell key={i} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip contentStyle={{ background: isDark ? 'rgba(5,6,5,0.95)' : '#FFFFFF', border: `1px solid ${isDark ? '#050605' : '#FFFFFF'}`, borderRadius: 8, fontFamily: 'Inter', fontSize: 11 }} />
          </PieChart>
        </ResponsiveContainer>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
          <p className="font-display" style={{ fontSize: 22, lineHeight: 1, color: '#FFFFFF', margin: 0 }}>{total}</p>
          <p className="font-mono" style={{ fontSize: 8, color: textFaint, margin: '2px 0 0' }}>TOTAL</p>
        </div>
      </div>
      <div style={{ marginTop: 10 }}>
        {SEV.map(s => {
          const count = issues.filter(i => i.severity === s.key).length
          return (
            <div key={s.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11, marginBottom: 5 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 6, height: 6, borderRadius: 999, background: s.color, boxShadow: `0 0 6px ${s.color}`, display: 'inline-block' }} />
                <span style={{ color: textMuted }}>{s.label}</span>
              </span>
              <span className="font-mono" style={{ fontWeight: 700, color: '#FFFFFF' }}>{count}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
