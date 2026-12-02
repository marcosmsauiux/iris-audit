'use client'

import { useState, useMemo } from 'react'
import { periodStart } from '@/lib/projetos/format'
import type { Period, ProjectWithProgress } from '@/types/projetos'

const INK = 'var(--text-base)'
const MUTED = 'var(--text-muted)'
const FAINT = 'var(--text-faint)'
const CARD = 'var(--bg-card)'
const BORDER = 'var(--border)'
const VIOLET = 'var(--accent)'
const SHADOW = '0 1px 2px rgba(0,0,0,0.3), 0 10px 26px -16px rgba(0,0,0,0.5)'

const PERIODS: { id: Period; label: string }[] = [
  { id: 'day', label: 'Hoje' },
  { id: 'week', label: 'Semana' },
  { id: 'month', label: 'Mês' },
]

interface Props {
  projects: ProjectWithProgress[]
  completedTasks: string[]
  subtaskDoneEvents: string[]
}

export default function ProgressPeriodHeader({ projects, completedTasks, subtaskDoneEvents }: Props) {
  const [period, setPeriod] = useState<Period>('week')

  const stats = useMemo(() => {
    const start = periodStart(period).getTime()
    const inPeriod = (iso: string) => new Date(iso).getTime() >= start
    const tasksDone = completedTasks.filter(inPeriod).length
    const subsDone = subtaskDoneEvents.filter(inPeriod).length
    const active = projects.filter(p => p.status === 'em_execucao' || p.status === 'planejamento')
    const advanced = active.filter(p => inPeriod(p.last_activity_at)).length
    const stalled = active.length - advanced
    return { tasksDone, subsDone, advanced, stalled }
  }, [period, projects, completedTasks, subtaskDoneEvents])

  const cards = [
    { label: 'Tarefas concluídas', value: stats.tasksDone, color: 'var(--low)' },
    { label: 'Subtarefas feitas', value: stats.subsDone, color: 'var(--low)' },
    { label: 'Projetos avançaram', value: stats.advanced, color: 'var(--accent)' },
    { label: 'Projetos parados', value: stats.stalled, color: 'var(--medium)' },
  ]

  return (
    <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 22, boxShadow: SHADOW, padding: 20, marginBottom: 22 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <p style={{ fontSize: 13, fontWeight: 700, color: INK, letterSpacing: '-0.01em' }}>
          Progresso <span style={{ color: FAINT, fontWeight: 500 }}>· {PERIODS.find(p => p.id === period)!.label}</span>
        </p>
        <div style={{ display: 'inline-flex', gap: 3, padding: 3, borderRadius: 99, background: 'var(--bg-input)' }}>
          {PERIODS.map(p => (
            <button key={p.id} onClick={() => setPeriod(p.id)} className="pj-tap" style={{
              padding: '6px 16px', borderRadius: 99, border: 'none', fontSize: 12.5, fontWeight: 600,
              background: period === p.id ? 'var(--accent-soft)' : 'transparent',
              color: period === p.id ? VIOLET : MUTED,
              boxShadow: 'none',
            }}>{p.label}</button>
          ))}
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 12 }}>
        {cards.map(c => (
          <div key={c.label} style={{ padding: '14px 16px', borderRadius: 16, background: 'var(--bg-input)', border: `1px solid ${BORDER}` }}>
            <p style={{ fontSize: 32, fontWeight: 800, lineHeight: 1, color: c.color, letterSpacing: '-0.03em' }}>{c.value}</p>
            <p style={{ fontSize: 12, color: MUTED, marginTop: 7, fontWeight: 500 }}>{c.label}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
