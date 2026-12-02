'use client'

import Link from 'next/link'
import { BriefcaseBusiness, ArrowRight } from 'lucide-react'

export interface MiniProject {
  id: string
  title: string
  status: string
  priority: string
  workspace_id: string | null
  last_activity_at: string | null
}
export interface MiniTask {
  id: string
  project_id: string | null
  due_date: string | null
  completed_at: string | null
}
export interface MiniWorkspace { id: string; name: string; color: string }

const STATUS_LABEL: Record<string, string> = {
  planejamento: 'Planejamento',
  em_execucao: 'Em execução',
  pausado: 'Pausado',
  concluido: 'Concluído',
}
const STATUS_TONE: Record<string, string> = {
  planejamento: 'var(--text-faint)',
  em_execucao: 'var(--accent)',
  pausado: 'var(--medium)',
  concluido: 'var(--low)',
}

function daysUntil(date: string) {
  return Math.floor((new Date(date).getTime() - Date.now()) / 86400000)
}

export default function TrabalhoBlock({
  projects, tasks, workspaces,
}: { projects: MiniProject[]; tasks: MiniTask[]; workspaces: MiniWorkspace[] }) {
  const wsById = new Map(workspaces.map(w => [w.id, w]))

  const active = projects.filter(p => p.status !== 'concluido')
  const emExecucao = projects.filter(p => p.status === 'em_execucao').length

  const openTasks = tasks.filter(t => !t.completed_at)
  const dueSoon = openTasks.filter(t => t.due_date && daysUntil(t.due_date) >= 0 && daysUntil(t.due_date) <= 7).length
  const overdue = openTasks.filter(t => t.due_date && daysUntil(t.due_date) < 0).length

  function progressOf(projectId: string) {
    const pTasks = tasks.filter(t => t.project_id === projectId)
    if (pTasks.length === 0) return 0
    return Math.round((pTasks.filter(t => t.completed_at).length / pTasks.length) * 100)
  }

  const metrics = [
    { value: emExecucao, label: 'em execução', tone: 'var(--accent)' },
    { value: dueSoon, label: 'tarefas na semana', tone: 'var(--medium)' },
    { value: overdue, label: 'tarefas atrasadas', tone: overdue > 0 ? 'var(--critical)' : 'var(--text-muted)' },
  ]

  return (
    <div style={{
      border: '1px solid var(--border)', borderRadius: 18, background: 'var(--bg-card)',
      padding: 20,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <BriefcaseBusiness size={17} style={{ color: 'var(--accent)' }} />
          <h3 className="font-display" style={{ margin: 0, fontSize: 18, color: 'var(--text-base)' }}>Trabalho</h3>
        </div>
        <Link href="/projetos" style={{
          display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600,
          color: 'var(--accent)', textDecoration: 'none',
        }}>
          Ver projetos <ArrowRight size={13} />
        </Link>
      </div>

      {/* Métricas */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 18 }}>
        {metrics.map((m, i) => (
          <div key={i} style={{
            padding: '12px 14px', borderRadius: 12, background: 'var(--bg-input)', border: '1px solid var(--border)',
          }}>
            <p style={{ margin: 0, fontSize: 24, fontWeight: 800, lineHeight: 1, color: m.tone }}>{m.value}</p>
            <p style={{ margin: '7px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>{m.label}</p>
          </div>
        ))}
      </div>

      {/* Projetos ativos */}
      {active.length === 0 ? (
        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-faint)' }}>Nenhum projeto ativo.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {active.slice(0, 5).map(p => {
            const ws = p.workspace_id ? wsById.get(p.workspace_id) : null
            const prog = progressOf(p.id)
            return (
              <Link key={p.id} href={`/projetos/${p.id}`} style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 11,
                border: '1px solid var(--border)', textDecoration: 'none', background: 'var(--bg-input)',
              }}>
                <span style={{ width: 8, height: 8, borderRadius: 999, background: ws?.color ?? 'var(--text-faint)', flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--text-base)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.title}</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 5 }}>
                    <span style={{ fontSize: 10.5, fontWeight: 600, color: STATUS_TONE[p.status] ?? 'var(--text-muted)' }}>
                      {STATUS_LABEL[p.status] ?? p.status}
                    </span>
                    <div style={{ flex: 1, height: 3, borderRadius: 99, background: 'var(--border)', overflow: 'hidden', maxWidth: 120 }}>
                      <div style={{ width: `${prog}%`, height: '100%', background: 'var(--accent)' }} />
                    </div>
                    <span style={{ fontSize: 10.5, color: 'var(--text-faint)', fontFamily: 'Inter' }}>{prog}%</span>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
