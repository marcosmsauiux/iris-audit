'use client'

import { useEffect, useState } from 'react'
import { Flame, Check, Zap, AlertTriangle, ArrowUpRight, ArrowDownRight } from 'lucide-react'
import type { Issue } from '@/types/database'

interface Props {
  issues: Issue[]
  allOpen: Issue[]
  stale: Issue[]
  periodLabel: string
  isDark: boolean
}

function useCountUp(target: number, delay = 0): number {
  const [count, setCount] = useState(0)
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (target === 0) { setCount(0); return }
      const steps = 24; let step = 0
      const interval = setInterval(() => {
        step++
        setCount(Math.round((target / steps) * Math.min(step, steps)))
        if (step >= steps) clearInterval(interval)
      }, 700 / steps)
      return () => clearInterval(interval)
    }, delay)
    return () => clearTimeout(timeout)
  }, [target, delay])
  return count
}

interface QuickStatProps {
  label: string
  sublabel: string
  value: number
  delta: string
  deltaUp: boolean
  icon: React.ElementType
  color: 'rose' | 'emerald' | 'violet' | 'cyan'
  isDark: boolean
}

function QuickStat({ label, sublabel, value, delta, deltaUp, icon: Icon, color, isDark }: QuickStatProps) {
  const animated = useCountUp(value, 100)

  const neutralText = isDark ? '#FFFFFF' : '#050605'
  const colors = {
    rose:    { border: 'rgba(251,113,133,0.28)', bg: 'rgba(251,113,133,0.08)', text: 'var(--critical)', shadow: 'rgba(251,113,133,0.14)' },
    emerald: { border: 'var(--accent-border)', bg: 'var(--accent-soft)', text: 'var(--accent)', shadow: 'var(--accent-glow)' },
    violet:  { border: 'var(--border)', bg: 'var(--bg-card)', text: neutralText, shadow: 'rgba(5,6,5,0.08)' },
    cyan:    { border: 'var(--border)', bg: 'var(--bg-card)', text: neutralText, shadow: 'rgba(5,6,5,0.08)' },
  }
  const c = colors[color]

  return (
    <div style={{
      position: 'relative', overflow: 'hidden', borderRadius: 12,
      border: `1px solid ${c.border}`,
      background: c.bg,
      padding: 14,
      boxShadow: isDark ? 'none' : `0 1px 2px ${c.shadow}`,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <Icon size={15} color={c.text} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 2, fontSize: 10 }}>
          {deltaUp
            ? <ArrowUpRight size={10} color={c.text} />
            : <ArrowDownRight size={10} color={c.text} />
          }
          <span className="font-mono" style={{ fontWeight: 700, color: c.text }}>{delta}</span>
        </div>
      </div>
      <p className="font-display" style={{ fontSize: 'clamp(28px, 3vw, 40px)', lineHeight: 1, color: '#FFFFFF', margin: 0 }}>{animated}</p>
      <p className="font-mono" style={{ fontSize: 11, color: isDark ? '#FFFFFF' : '#050605', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '6px 0 0', fontWeight: 700 }}>{label}</p>
      {sublabel && <p style={{ fontSize: 10, color: c.text, margin: '2px 0 0', fontFamily: 'Inter', fontWeight: 600 }}>{sublabel}</p>}
    </div>
  )
}

export default function QuickStats({ issues, allOpen, stale, periodLabel, isDark }: Props) {
  const criticals  = issues.filter(i => i.severity === 'critical' && i.status !== 'done').length
  const resolved   = issues.filter(i => i.status === 'done').length
  const inProgress = allOpen.filter(i => i.status === 'in_progress').length

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
      <QuickStat label="Críticos"    sublabel={periodLabel}    value={criticals}      delta="+2"             deltaUp={true}             icon={Flame}         color="rose"    isDark={isDark} />
      <QuickStat label="Resolvidos"  sublabel={periodLabel}    value={resolved}       delta="+5"             deltaUp={false}            icon={Check}         color="emerald" isDark={isDark} />
      <QuickStat label="Em produção" sublabel="agora"          value={inProgress}     delta={String(inProgress)} deltaUp={inProgress > 0}  icon={Zap}           color="violet"  isDark={isDark} />
      <QuickStat label="Encalhados"  sublabel="fora do prazo"  value={stale.length}   delta={stale.length > 0 ? '!' : '0'} deltaUp={stale.length > 0} icon={AlertTriangle} color={stale.length > 0 ? 'rose' : 'emerald'} isDark={isDark} />
    </div>
  )
}
