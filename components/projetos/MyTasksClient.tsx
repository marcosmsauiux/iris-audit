'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Calendar, CheckSquare } from 'lucide-react'
import { PRIORITY_META, type Priority } from '@/types/projetos'
import { shortDate, isOverdue } from '@/lib/projetos/format'

const MONO = 'Inter, sans-serif'

export interface MyTask {
  id: string
  title: string
  priority: Priority
  due_date: string | null
  completed_at: string | null
  projectId: string
  projectTitle: string
  columnName: string
  subtasksTotal: number
  subtasksDone: number
}

export default function MyTasksClient({ tasks }: { tasks: MyTask[] }) {
  const router = useRouter()
  const [showDone, setShowDone] = useState(false)
  const [projFilter, setProjFilter] = useState<string>('all')

  const active = tasks.filter(t => !t.completed_at)
  const done = tasks.filter(t => t.completed_at)
  const overdue = active.filter(t => isOverdue(t.due_date))

  // projetos distintos (para o filtro), com contagem de ativas
  const projects = Array.from(new Map(tasks.map(t => [t.projectId, t.projectTitle])).entries())
    .map(([id, title]) => ({ id, title, count: active.filter(t => t.projectId === id).length }))

  const base = showDone ? done : active
  const list = projFilter === 'all' ? base : base.filter(t => t.projectId === projFilter)

  return (
    <div className="iris-container max-w-[1000px] mx-auto animate-slide-up">
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, fontFamily: MONO, fontSize: 11, color: 'var(--text-faint)' }}>
          <span>Trabalho</span><span>/</span><span style={{ color: 'var(--text-base)', fontWeight: 600 }}>Minhas tarefas</span>
        </div>
        <h1 style={{ fontSize: 'clamp(28px, 5vw, 40px)', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1, color: 'var(--text-base)' }}>
          Minhas <span style={{ color: 'var(--violet-primary)' }}>tarefas.</span>
        </h1>
        <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 10 }}>
          {active.length} ativa{active.length !== 1 ? 's' : ''} em todos os projetos
          {overdue.length > 0 && <span style={{ color: 'var(--critical)' }}> · {overdue.length} atrasada{overdue.length !== 1 ? 's' : ''}</span>}
        </p>
      </div>

      {/* Toggle ativas / concluídas */}
      <div style={{ display: 'inline-flex', gap: 3, padding: 3, borderRadius: 99, background: 'var(--bg-input)', border: '1px solid var(--border)', marginBottom: 18 }}>
        {[['ativas', false], ['concluídas', true]].map(([label, val]) => (
          <button key={String(val)} onClick={() => setShowDone(val as boolean)} className="pj-tap" style={{
            padding: '7px 18px', borderRadius: 99, border: 'none', fontSize: 12.5, fontWeight: 600,
            background: showDone === val ? 'var(--accent-soft)' : 'transparent',
            color: showDone === val ? 'var(--accent)' : 'var(--text-muted)',
            boxShadow: 'none',
          }}>{label as string} <span style={{ opacity: 0.7 }}>{val ? done.length : active.length}</span></button>
        ))}
      </div>

      {/* Filtro por projeto */}
      {projects.length > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
          <button onClick={() => setProjFilter('all')} className="pj-tap" style={{
            padding: '6px 13px', borderRadius: 99, fontSize: 12, fontWeight: 600, cursor: 'pointer',
            background: projFilter === 'all' ? 'var(--accent-soft)' : 'transparent',
            border: `1px solid ${projFilter === 'all' ? 'var(--accent-border)' : 'var(--border)'}`,
            color: projFilter === 'all' ? 'var(--violet-light)' : 'var(--text-muted)',
          }}>Todos</button>
          {projects.map(p => (
            <button key={p.id} onClick={() => setProjFilter(p.id)} className="pj-tap" style={{
              display: 'flex', alignItems: 'center', gap: 7, padding: '6px 13px', borderRadius: 99, fontSize: 12, fontWeight: 600, cursor: 'pointer', maxWidth: 220,
              background: projFilter === p.id ? 'var(--accent-soft)' : 'transparent',
              border: `1px solid ${projFilter === p.id ? 'var(--accent-border)' : 'var(--border)'}`,
              color: projFilter === p.id ? 'var(--violet-light)' : 'var(--text-muted)',
            }}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.title}</span>
              <span style={{ fontFamily: MONO, fontSize: 10, opacity: 0.7 }}>{p.count}</span>
            </button>
          ))}
        </div>
      )}

      {/* Lista */}
      {list.length === 0 ? (
        <div className="pj-glass" style={{ padding: '48px 24px', textAlign: 'center' }}>
          <CheckSquare size={30} style={{ color: 'var(--text-faint)', margin: '0 auto 12px' }} />
          <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>{showDone ? 'Nenhuma tarefa concluída ainda.' : 'Nenhuma tarefa ativa atribuída a você.'}</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {list.map(t => {
            const prio = PRIORITY_META[t.priority]
            const over = !t.completed_at && isOverdue(t.due_date)
            return (
              <button key={t.id} onClick={() => router.push(`/projetos/${t.projectId}`)} className="pj-glass pj-tap" style={{
                display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px', width: '100%', textAlign: 'left',
                borderLeft: `3px solid ${prio.color}`, cursor: 'pointer',
              }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-base)', marginBottom: 4, textDecoration: t.completed_at ? 'line-through' : 'none', opacity: t.completed_at ? 0.6 : 1 }}>{t.title}</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <span style={{ fontFamily: MONO, fontSize: 10.5, color: 'var(--text-muted)' }}>{t.projectTitle}</span>
                    {t.columnName && <span style={{ fontFamily: MONO, fontSize: 10, color: 'var(--text-faint)', background: 'var(--bg-input)', borderRadius: 5, padding: '1px 7px' }}>{t.columnName}</span>}
                    {t.subtasksTotal > 0 && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontFamily: MONO, fontSize: 10, color: 'var(--text-faint)' }}>
                        <CheckSquare size={11} /> {t.subtasksDone}/{t.subtasksTotal}
                      </span>
                    )}
                  </div>
                </div>
                <span style={{ fontFamily: MONO, fontSize: 9.5, fontWeight: 600, padding: '2px 8px', borderRadius: 5, color: prio.color, background: prio.tone, border: `1px solid ${prio.color}44`, flexShrink: 0 }}>{prio.label}</span>
                {t.due_date && (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontFamily: MONO, fontSize: 11, color: over ? 'var(--critical)' : 'var(--text-faint)', flexShrink: 0 }}>
                    <Calendar size={12} /> {shortDate(t.due_date)}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
