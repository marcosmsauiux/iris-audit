'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AlertTriangle, ArrowLeft, Check, ListPlus, Loader2, Save, Trash2 } from 'lucide-react'
import ProjectKanban from './ProjectKanban'
import BriefingTab from './BriefingTab'
import ActivityTab from './ActivityTab'
import ReportsTab from './ReportsTab'
import TaskPanel from './TaskPanel'
import BulkImportModal from './BulkImportModal'
import { createClient } from '@/lib/supabase/client'
import { computeProgress } from '@/lib/projetos/progress'
import { STATUS_META, PRIORITY_META } from '@/types/projetos'
import type { Project, ProjectColumn, Task, Subtask, ProjectActivity } from '@/types/projetos'
import type { Profile } from '@/types/database'

const MONO = 'Inter, sans-serif'
type Tab = 'kanban' | 'briefing' | 'relatorios' | 'atividade'

interface Props {
  profile: Profile | null
  project: Project
  columns: ProjectColumn[]
  initialTasks: Task[]
  activity: ProjectActivity[]
  progress: { progress: number; tasksTotal: number; tasksDone: number; subtasksTotal: number; subtasksDone: number }
}

export default function ProjectDetailClient({ profile, project, columns, initialTasks, activity }: Props) {
  const router = useRouter()
  const isAdmin = profile?.role === 'admin'
  const [projectView, setProjectView] = useState<Project>(project)
  const [tasks, setTasks] = useState<Task[]>(initialTasks)
  const [tab, setTab] = useState<Tab>('kanban')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [headerForm, setHeaderForm] = useState({ title: project.title, subtitle: project.subtitle ?? '' })
  const [savingHeader, setSavingHeader] = useState(false)
  const [savedHeader, setSavedHeader] = useState(false)
  const [headerError, setHeaderError] = useState<string | null>(null)
  const [showBulk, setShowBulk] = useState(false)
  const [showDelete, setShowDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const supabase = createClient()

  const finalColumn = columns.length ? columns.reduce((a, b) => (b.sort_order > a.sort_order ? b : a)) : null

  async function refetchTasks() {
    const { data: tks } = await supabase.from('tasks').select('*').eq('project_id', projectView.id).order('sort_order')
    const ids = (tks ?? []).map(t => t.id)
    const { data: subs } = await supabase.from('subtasks')
      .select('*').in('task_id', ids.length ? ids : ['00000000-0000-0000-0000-000000000000']).order('sort_order')
    setTasks((tks ?? []).map((t: Task) => {
      const s = (subs ?? []).filter((x: Subtask) => x.task_id === t.id)
      return { ...t, subtasks: s, subtasksTotal: s.length, subtasksDone: s.filter(y => y.done).length }
    }))
  }
  const agg = useMemo(() => computeProgress(tasks, columns), [tasks, columns])
  const timeEstimate = useMemo(() => computeTimeEstimate(tasks), [tasks])
  const status = STATUS_META[projectView.status]
  const prio = PRIORITY_META[projectView.priority]
  const selectedTask = tasks.find(t => t.id === selectedId) ?? null
  const selectedColName = selectedTask ? (columns.find(c => c.id === selectedTask.column_id)?.name ?? '') : ''

  async function moveTask(taskId: string, columnId: string) {
    const task = tasks.find(t => t.id === taskId)
    if (!task) return
    const fromCol = columns.find(c => c.id === task.column_id)?.name ?? null
    const toCol = columns.find(c => c.id === columnId)?.name ?? null
    const isFinal = finalColumn?.id === columnId

    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, column_id: columnId, completed_at: isFinal ? new Date().toISOString() : null } : t))

    await fetch(`/api/tasks/${taskId}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ column_id: columnId, is_final: isFinal, project_id: projectView.id, from_column: fromCol, to_column: toCol }),
    })
  }

  async function addTask(columnId: string, title: string) {
    const res = await fetch('/api/tasks', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project_id: projectView.id, column_id: columnId, title }),
    })
    if (res.ok) {
      const t = await res.json()
      setTasks(prev => [...prev, { ...t, subtasks: [], subtasksTotal: 0, subtasksDone: 0 }])
    }
  }

  function handleSubtasksChange(taskId: string, subtasks: Subtask[]) {
    setTasks(prev => prev.map(t => t.id === taskId
      ? { ...t, subtasks, subtasksTotal: subtasks.length, subtasksDone: subtasks.filter(s => s.done).length }
      : t))
  }

  function handleTaskChange(nextTask: Task) {
    setTasks(prev => prev.map(t => t.id === nextTask.id ? { ...t, ...nextTask } : t))
  }

  async function saveHeader() {
    if (!isAdmin || savingHeader) return
    const title = headerForm.title.trim()
    if (!title) {
      setHeaderError('O titulo do projeto nao pode ficar vazio.')
      return
    }
    setSavingHeader(true)
    setSavedHeader(false)
    setHeaderError(null)
    const res = await fetch(`/api/projetos/${projectView.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, subtitle: headerForm.subtitle.trim() || null }),
    })
    const data = await res.json().catch(() => null)
    setSavingHeader(false)
    if (!res.ok || !data) {
      setHeaderError(data?.error ?? 'Nao foi possivel salvar o titulo.')
      return
    }
    setProjectView(prev => ({ ...prev, ...data }))
    setHeaderForm({ title: data.title, subtitle: data.subtitle ?? '' })
    setSavedHeader(true)
  }

  async function deleteProject() {
    if (!isAdmin || deleting) return
    setDeleting(true)
    setDeleteError(null)

    try {
      const res = await fetch(`/api/projetos/${projectView.id}`, { method: 'DELETE' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error ?? 'Nao foi possivel excluir o projeto.')
      router.push('/projetos')
      router.refresh()
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Nao foi possivel excluir o projeto.')
      setDeleting(false)
    }
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'kanban', label: 'Kanban' },
    { id: 'briefing', label: 'Briefing' },
    { id: 'relatorios', label: 'Relatorios' },
    { id: 'atividade', label: 'Atividade' },
  ]

  return (
    <div className="iris-container max-w-[1440px] mx-auto animate-slide-up">
      {/* Voltar */}
      <Link href="/projetos" style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12.5, color: 'var(--text-muted)', textDecoration: 'none', marginBottom: 18 }}>
        <ArrowLeft size={15} /> Projetos
      </Link>

      {/* Header */}
      <div className="pj-glass" style={{ padding: 24, marginBottom: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
              {projectView.workspace && <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: MONO, fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase' }}><span style={{ width: 6, height: 6, borderRadius: '50%', background: projectView.workspace.color, boxShadow: `0 0 8px ${projectView.workspace.color}` }} />{projectView.workspace.name}</span>}
              <span style={{ fontFamily: MONO, fontSize: 10, fontWeight: 600, padding: '2px 9px', borderRadius: 5, color: status.color, background: `${status.color}1a`, border: `1px solid ${status.color}44` }}>{status.label}</span>
              <span style={{ fontFamily: MONO, fontSize: 10, fontWeight: 600, padding: '2px 9px', borderRadius: 5, color: prio.color, background: prio.tone, border: `1px solid ${prio.color}44` }}>{prio.label}</span>
              {!isAdmin && <span style={{ fontFamily: MONO, fontSize: 10, color: 'var(--cyan-primary)' }}>● SOMENTE LEITURA</span>}
            </div>
            {isAdmin ? (
              <div style={{ display: 'grid', gap: 8, maxWidth: 860 }}>
                <input
                  value={headerForm.title}
                  onChange={e => { setHeaderForm(prev => ({ ...prev, title: e.target.value })); setSavedHeader(false) }}
                  onKeyDown={e => { if (e.key === 'Enter') void saveHeader() }}
                  className="pj-input"
                  aria-label="Titulo do projeto"
                  style={{ fontSize: 'clamp(22px, 4vw, 32px)', fontWeight: 850, lineHeight: 1.05, padding: '10px 12px' }}
                />
                <input
                  value={headerForm.subtitle}
                  onChange={e => { setHeaderForm(prev => ({ ...prev, subtitle: e.target.value })); setSavedHeader(false) }}
                  onKeyDown={e => { if (e.key === 'Enter') void saveHeader() }}
                  className="pj-input"
                  aria-label="Subtitulo do projeto"
                  placeholder="Subtitulo"
                  style={{ fontSize: 14, padding: '9px 12px' }}
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={saveHeader}
                    disabled={savingHeader}
                    className="pj-tap"
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 7,
                      padding: '8px 13px', borderRadius: 99,
                      background: 'var(--accent)',
                      border: '1.5px solid var(--pill-stroke-active)',
                      color: 'var(--accent-contrast)',
                      fontSize: 12.5, fontWeight: 800,
                      opacity: savingHeader ? 0.72 : 1,
                    }}
                  >
                    <Save size={14} /> {savingHeader ? 'Salvando...' : 'Salvar titulo'}
                  </button>
                  {savedHeader && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--accent)' }}>Salvo <Check size={12} /></span>}
                  {headerError && <span style={{ fontSize: 12, color: 'var(--accent)' }}>{headerError}</span>}
                </div>
              </div>
            ) : (
              <>
                <h1 style={{ fontSize: 'clamp(24px, 4vw, 34px)', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.05, color: 'var(--text-base)' }}>{projectView.title}</h1>
                {projectView.subtitle && <p style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 8 }}>{projectView.subtitle}</p>}
              </>
            )}
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowDelete(true)}
              title="Excluir projeto"
              aria-label="Excluir projeto"
              className="pj-tap"
              style={{
                width: 40, height: 40, borderRadius: 99,
                background: 'rgba(251,113,133,0.08)',
                border: '1.5px solid rgba(251,113,133,0.45)',
                color: 'var(--critical)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Trash2 size={17} />
            </button>
          )}
        </div>

        {/* Progresso grande */}
        <div style={{ marginTop: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
            <div className="project-metrics-grid">
              <Metric value={`${agg.progress}%`} label="completo" big />
              <Metric value={`${agg.subtasksDone}/${agg.subtasksTotal}`} label="subtarefas" />
              <Metric value={`${agg.tasksDone}/${agg.tasksTotal}`} label="tarefas finalizadas" />
              <EstimateMetric value={projectView.time_estimate} estimate={timeEstimate} />
            </div>
          </div>
          <div style={{ height: 8, borderRadius: 99, background: 'var(--bg-input)', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${agg.progress}%`, borderRadius: 99, background: 'linear-gradient(90deg, var(--accent), var(--accent-strong))', boxShadow: '0 0 16px rgba(167,139,250,0.6)', transition: 'width 0.4s' }} />
          </div>
        </div>
      </div>

      {/* Tabs — aba ativa com gradiente da direita pra esquerda */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 22 }}>
        {tabs.map(t => {
          const active = tab === t.id
          return (
            <button key={t.id} onClick={() => setTab(t.id)} className="pj-tap" style={{
              padding: '9px 20px', borderRadius: 99, border: 'none', fontSize: 13, fontWeight: active ? 700 : 600, cursor: 'pointer',
              color: active ? 'var(--accent-contrast)' : 'var(--text-muted)',
              background: active ? 'linear-gradient(to left, var(--accent), var(--accent-strong) 55%, var(--accent))' : 'transparent',
              boxShadow: active ? '0 8px 20px -6px rgba(167,139,250,0.55)' : 'none',
              transition: 'color .18s, box-shadow .18s',
            }}>{t.label}</button>
          )
        })}
      </div>

      {/* Conteúdo */}
      {tab === 'kanban' && (
        <>
          {isAdmin && columns.length > 0 && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
              <button onClick={() => setShowBulk(true)} className="pj-tap" style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 15px', borderRadius: 99, background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-base)', fontSize: 12.5, fontWeight: 600 }}>
                <ListPlus size={15} style={{ color: 'var(--violet-primary)' }} /> Importar lista
              </button>
            </div>
          )}
          <ProjectKanban columns={columns} tasks={tasks} isAdmin={isAdmin} onMove={moveTask} onAddTask={addTask} onCardClick={t => setSelectedId(t.id)} />
        </>
      )}
      {tab === 'briefing' && <BriefingTab project={projectView} isAdmin={isAdmin} />}
      {tab === 'relatorios' && <ReportsTab project={projectView} columns={columns} tasks={tasks} activity={activity} progress={agg} />}
      {tab === 'atividade' && <ActivityTab activity={activity} />}

      {selectedTask && (
        <TaskPanel
          // Remonta ao trocar de tarefa, para o estado editável nascer das props
          // em vez de ser sincronizado dentro de um efeito.
          key={selectedTask.id}
          task={selectedTask}
          projectId={projectView.id}
          columnName={selectedColName}
          isAdmin={isAdmin}
          onClose={() => setSelectedId(null)}
          onSubtasksChange={handleSubtasksChange}
          onTaskChange={handleTaskChange}
        />
      )}

      {showBulk && columns.length > 0 && (
        <BulkImportModal
          projectId={projectView.id}
          columnId={columns[0].id}
          onClose={() => setShowBulk(false)}
          onImported={refetchTasks}
        />
      )}

      {showDelete && (
        <div className="pj-modal-scrim" onClick={() => !deleting && setShowDelete(false)}>
          <div className="pj-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 460 }}>
            <div style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{
                width: 42, height: 42, borderRadius: 12,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'rgba(251,113,133,0.1)',
                border: '1px solid rgba(251,113,133,0.35)',
                color: 'var(--critical)',
              }}>
                <AlertTriangle size={20} />
              </div>

              <div>
                <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-base)', marginBottom: 8 }}>Excluir projeto?</h2>
                <p style={{ fontSize: 13.5, lineHeight: 1.6, color: 'var(--text-muted)' }}>
                  Isso vai apagar <strong style={{ color: 'var(--text-base)' }}>{projectView.title}</strong> e todos os dados vinculados:
                  colunas, tarefas, subtarefas, comentários e histórico de atividade.
                </p>
              </div>

              {deleteError && (
                <p style={{ fontFamily: MONO, fontSize: 12, color: 'var(--accent)' }}>{deleteError}</p>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
                <button
                  type="button"
                  onClick={() => setShowDelete(false)}
                  disabled={deleting}
                  className="pj-tap"
                  style={{
                    padding: '10px 16px', borderRadius: 99,
                    background: 'transparent',
                    border: '1.5px solid var(--pill-stroke)',
                    color: 'var(--text-muted)',
                    fontSize: 13, fontWeight: 700,
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={deleteProject}
                  disabled={deleting}
                  className="pj-tap"
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 7,
                    padding: '10px 16px', borderRadius: 99,
                    background: 'var(--critical)',
                    border: '1.5px solid rgba(251,113,133,0.5)',
                    color: 'var(--accent-contrast)',
                    fontSize: 13, fontWeight: 800,
                    opacity: deleting ? 0.72 : 1,
                  }}
                >
                  {deleting ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                  {deleting ? 'Excluindo...' : 'Excluir definitivamente'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Metric({ value, label, big }: { value: string; label: string; big?: boolean }) {
  return (
    <div className="project-metric-card">
      <p className="project-metric-value" style={{ color: big ? 'var(--accent)' : 'var(--text-base)' }}>{value}</p>
      <p className="project-metric-label">{label}</p>
    </div>
  )
}

interface TimeEstimate {
  totalMin: number
  totalMax: number
  remainingMin: number
  remainingMax: number
  hasTaskEstimates: boolean
}

function parseTaskEstimate(title: string) {
  const match = title.match(/\((\d+)\s*-\s*(\d+)\s*h\)/i) ?? title.match(/(\d+)\s*-\s*(\d+)\s*h/i)
  if (!match) return null
  const min = Number(match[1])
  const max = Number(match[2])
  if (!Number.isFinite(min) || !Number.isFinite(max)) return null
  return { min, max }
}

function computeTimeEstimate(tasks: Task[]): TimeEstimate {
  return tasks.reduce<TimeEstimate>((acc, task) => {
    const estimate = parseTaskEstimate(task.title)
    if (!estimate) return acc

    const total = task.subtasksTotal ?? task.subtasks?.length ?? 0
    const done = task.subtasksDone ?? task.subtasks?.filter(s => s.done).length ?? 0
    const remainingRatio = task.completed_at
      ? 0
      : total > 0
        ? Math.max(0, total - done) / total
        : 1

    acc.totalMin += estimate.min
    acc.totalMax += estimate.max
    acc.remainingMin += estimate.min * remainingRatio
    acc.remainingMax += estimate.max * remainingRatio
    acc.hasTaskEstimates = true
    return acc
  }, { totalMin: 0, totalMax: 0, remainingMin: 0, remainingMax: 0, hasTaskEstimates: false })
}

function formatHourRange(min: number, max: number) {
  const roundedMin = Math.ceil(min)
  const roundedMax = Math.ceil(max)
  if (roundedMin === roundedMax) return `${roundedMin}h`
  return `${roundedMin}-${roundedMax}h`
}

function EstimateMetric({ value, estimate }: { value: string | null; estimate: TimeEstimate }) {
  const summary = estimate.hasTaskEstimates
    ? `${formatHourRange(estimate.remainingMin, estimate.remainingMax)} restantes`
    : value?.match(/(\d+\s*-\s*\d+\s*horas|\d+\s*dias|90 dias|[0-9]+\s*-\s*[0-9]+\s*semanas)/i)?.[0] ?? value ?? 'Sem estimativa'
  const detail = estimate.hasTaskEstimates
    ? `Estimativa total: ${formatHourRange(estimate.totalMin, estimate.totalMax)}. O restante diminui conforme subtarefas e tarefas forem concluídas.`
    : value ?? undefined

  return (
    <div className="project-metric-card">
      <p
        className="project-metric-value"
        title={detail}
        style={{
          color: 'var(--text-base)',
        }}
      >
        {summary}
      </p>
      <p className="project-metric-label">estimativa</p>
    </div>
  )
}
