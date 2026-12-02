'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { X, Plus, Calendar, Check, Save, Send } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { PRIORITY_META } from '@/types/projetos'
import { shortDate, isOverdue, relativeTime } from '@/lib/projetos/format'
import type { Task, Subtask, TaskComment } from '@/types/projetos'

const MONO = 'Inter, sans-serif'

interface Props {
  task: Task
  projectId: string
  columnName: string
  isAdmin: boolean
  onClose: () => void
  onSubtasksChange: (taskId: string, subtasks: Subtask[]) => void
  onTaskChange: (task: Task) => void
}

/** Iniciais do responsável, ou um traço quando a tarefa não tem dono. */
function initials(name?: string | null): string {
  const parts = (name ?? '').trim().split(' ').filter(Boolean)
  if (!parts.length) return '—'
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

export default function TaskPanel({ task, projectId, columnName, isAdmin, onClose, onSubtasksChange, onTaskChange }: Props) {
  const supabase = useMemo(() => createClient(), [])
  const [subtasks, setSubtasks] = useState<Subtask[]>(task.subtasks ?? [])
  const [comments, setComments] = useState<TaskComment[]>([])
  const [title, setTitle] = useState(task.title)
  const [dueDate, setDueDate] = useState(task.due_date ?? '')
  const [newSub, setNewSub] = useState('')
  const [newComment, setNewComment] = useState('')
  const [savingTask, setSavingTask] = useState(false)
  const [taskError, setTaskError] = useState<string | null>(null)
  const prio = PRIORITY_META[task.priority]

  // Só busca os comentários. O estado editável já nasce das props, e o painel
  // é remontado por tarefa (key no pai), então não há o que sincronizar aqui:
  // sincronizar estado dentro do efeito dispara render em cascata.
  useEffect(() => {
    supabase.from('task_comments').select('*, author:profiles(id,name,role)').eq('task_id', task.id).order('created_at')
      .then(({ data }) => setComments((data ?? []) as TaskComment[]))
  }, [task.id, supabase])

  const sync = useCallback((next: Subtask[]) => { setSubtasks(next); onSubtasksChange(task.id, next) }, [task.id, onSubtasksChange])

  async function toggle(s: Subtask) {
    const next = subtasks.map(x => x.id === s.id ? { ...x, done: !x.done } : x)
    sync(next)
    await fetch(`/api/subtasks/${s.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ done: !s.done, project_id: projectId }) })
  }

  async function addSubtask() {
    if (!newSub.trim()) return
    const title = newSub.trim(); setNewSub('')
    const res = await fetch('/api/subtasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ task_id: task.id, title }) })
    if (res.ok) sync([...subtasks, await res.json()])
  }

  async function addComment() {
    if (!newComment.trim()) return
    const content = newComment.trim(); setNewComment('')
    const res = await fetch('/api/task-comments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ task_id: task.id, project_id: projectId, content }) })
    if (res.ok) { const c = await res.json(); setComments(prev => [...prev, c]) }
  }

  async function saveTask() {
    if (!isAdmin || savingTask) return
    const cleanTitle = title.trim()
    if (!cleanTitle) {
      setTaskError('O nome da tarefa nao pode ficar vazio.')
      return
    }

    setSavingTask(true)
    setTaskError(null)
    const res = await fetch(`/api/tasks/${task.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: cleanTitle, due_date: dueDate || null }),
    })
    const data = await res.json().catch(() => null)
    setSavingTask(false)

    if (!res.ok || !data) {
      setTaskError(data?.error ?? 'Nao foi possivel salvar a tarefa.')
      return
    }

    onTaskChange({
      ...task,
      ...data,
      subtasks,
      subtasksTotal: subtasks.length,
      subtasksDone: subtasks.filter(s => s.done).length,
    })
  }

  const doneCount = subtasks.filter(s => s.done).length

  return (
    <>
      <div style={{ position: 'fixed', inset: 0, zIndex: 79, background: 'rgba(5,6,5,0.6)' }} onClick={onClose} />
      <aside className="pj-panel">
        <div style={{ padding: '18px 22px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <span style={{ fontFamily: MONO, fontSize: 10, color: 'var(--text-muted)', background: 'var(--bg-input)', borderRadius: 5, padding: '2px 8px' }}>{columnName}</span>
              <span style={{ fontFamily: MONO, fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 5, color: prio.color, background: prio.tone, border: `1px solid ${prio.color}44` }}>{prio.label}</span>
            </div>
            {isAdmin ? (
              <input
                value={title}
                onChange={e => setTitle(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') void saveTask() }}
                aria-label="Nome da tarefa"
                className="pj-input"
                style={{ fontSize: 18, fontWeight: 800, padding: '8px 10px', borderRadius: 9 }}
              />
            ) : (
              <h2 style={{ fontSize: 19, fontWeight: 700, color: 'var(--text-base)', lineHeight: 1.3 }}>{task.title}</h2>
            )}
          </div>
          <button onClick={onClose} className="pj-tap" aria-label="Fechar" style={{ width: 32, height: 32, borderRadius: 9, background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><X size={16} /></button>
        </div>

        <div className="pj-panel-body" style={{ flex: 1, overflowY: 'auto', padding: 22 }}>
          {/* Meta */}
          <div style={{ display: 'flex', gap: 20, marginBottom: 22, flexWrap: 'wrap' }}>
            <div>
              <p style={{ fontFamily: MONO, fontSize: 9.5, color: 'var(--text-faint)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 5 }}>Prazo</p>
              {isAdmin ? (
                <input
                  type="date"
                  value={dueDate}
                  onChange={e => setDueDate(e.target.value)}
                  className="pj-input"
                  style={{ width: 160, fontSize: 13, padding: '8px 10px' }}
                />
              ) : (
                <p style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: isOverdue(task.due_date) ? 'var(--critical)' : 'var(--text-base)' }}>
                  <Calendar size={13} />{task.due_date ? shortDate(task.due_date) : 'Sem prazo'}
                </p>
              )}
            </div>
            <div>
              <p style={{ fontFamily: MONO, fontSize: 9.5, color: 'var(--text-faint)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 5 }}>Responsável</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <div style={{ width: 22, height: 22, borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent), var(--accent-strong))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 700, color: 'var(--accent-contrast)' }}>{initials(task.assignee?.name)}</div>
                <span style={{ fontSize: 13, color: 'var(--text-base)' }}>{task.assignee?.name ?? 'Sem responsável'}</span>
              </div>
            </div>
          </div>
          {isAdmin && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: -12, marginBottom: 24, flexWrap: 'wrap' }}>
              <button
                onClick={saveTask}
                disabled={savingTask}
                className="pj-tap"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 7,
                  padding: '9px 15px', borderRadius: 99,
                  background: 'var(--accent)',
                  border: '1.5px solid var(--pill-stroke-active)',
                  color: 'var(--accent-contrast)',
                  fontSize: 13, fontWeight: 800,
                  opacity: savingTask ? 0.72 : 1,
                }}
              >
                <Save size={14} /> {savingTask ? 'Salvando...' : 'Salvar tarefa'}
              </button>
              {taskError && <span style={{ fontSize: 12, color: 'var(--accent)' }}>{taskError}</span>}
            </div>
          )}

          {/* Subtarefas */}
          <div style={{ marginBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <p style={{ fontFamily: MONO, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Subtarefas</p>
              {subtasks.length > 0 && <span style={{ fontFamily: MONO, fontSize: 11, color: 'var(--text-faint)' }}>{doneCount}/{subtasks.length}</span>}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {subtasks.map(s => (
                <button key={s.id} onClick={() => isAdmin && toggle(s)} disabled={!isAdmin} className="pj-tap" style={{
                  display: 'flex', alignItems: 'center', gap: 11, padding: '9px 12px', borderRadius: 10, width: '100%', textAlign: 'left',
                  background: 'var(--bg-input)', border: '1px solid var(--border)', cursor: isAdmin ? 'pointer' : 'default',
                }}>
                  <span style={{ width: 18, height: 18, borderRadius: 6, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1.5px solid ${s.done ? 'var(--accent)' : 'var(--text-faint)'}`, background: s.done ? 'var(--accent)' : 'transparent', color: 'var(--accent-contrast)' }}>{s.done ? <Check size={12} /> : null}</span>
                  <span style={{ fontSize: 13, color: s.done ? 'var(--text-faint)' : 'var(--text-base)', textDecoration: s.done ? 'line-through' : 'none' }}>{s.title}</span>
                </button>
              ))}
              {subtasks.length === 0 && <p style={{ fontSize: 12.5, color: 'var(--text-faint)' }}>Nenhuma subtarefa.</p>}
            </div>
            {isAdmin && (
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <input className="pj-input" value={newSub} onChange={e => setNewSub(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addSubtask() }} placeholder="Adicionar subtarefa" style={{ fontSize: 13, padding: '9px 12px' }} />
                <button onClick={addSubtask} className="pj-tap" aria-label="Adicionar" style={{ width: 40, borderRadius: 99, background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--violet-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Plus size={16} /></button>
              </div>
            )}
          </div>

          {/* Comentários */}
          <div>
            <p style={{ fontFamily: MONO, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 12 }}>Comentários</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {comments.map(c => (
                <div key={c.id} style={{ padding: '10px 13px', borderRadius: 10, background: 'var(--bg-input)', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-base)' }}>{c.author?.name?.split(' ')[0] ?? 'Autor'}</span>
                    <span style={{ fontFamily: MONO, fontSize: 10, color: 'var(--text-faint)' }}>{relativeTime(c.created_at)}</span>
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{c.content}</p>
                </div>
              ))}
              {comments.length === 0 && <p style={{ fontSize: 12.5, color: 'var(--text-faint)' }}>Sem comentários.</p>}
            </div>
            {isAdmin && (
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <input className="pj-input" value={newComment} onChange={e => setNewComment(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addComment() }} placeholder="Escrever comentário" style={{ fontSize: 13, padding: '9px 12px' }} />
                <button onClick={addComment} className="pj-tap" aria-label="Enviar" style={{ width: 40, borderRadius: 99, background: 'var(--accent)', border: 'none', color: 'var(--accent-contrast)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Send size={15} /></button>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  )
}
