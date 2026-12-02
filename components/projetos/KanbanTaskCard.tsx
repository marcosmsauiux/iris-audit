'use client'

import { useDraggable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { Calendar, CheckSquare } from 'lucide-react'
import { PRIORITY_META } from '@/types/projetos'
import { shortDate, isOverdue } from '@/lib/projetos/format'
import type { Task } from '@/types/projetos'

const MONO = 'Inter, sans-serif'

interface Props { task: Task; isAdmin: boolean; onClick: () => void }

export default function KanbanTaskCard({ task, isAdmin, onClick }: Props) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: task.id, disabled: !isAdmin })
  const prio = PRIORITY_META[task.priority]
  const total = task.subtasksTotal ?? task.subtasks?.length ?? 0
  const done = task.subtasksDone ?? task.subtasks?.filter(s => s.done).length ?? 0
  const overdue = isOverdue(task.due_date)

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.4 : 1,
    borderLeft: `3px solid ${prio.color}`,
    touchAction: isAdmin ? 'none' : 'auto',
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...(isAdmin ? listeners : {})}
      {...attributes}
      onClick={onClick}
      className="pj-glass"
      role="button"
      tabIndex={0}
      onKeyDown={e => { if (e.key === 'Enter') onClick() }}
    >
      <div style={{ padding: 13, cursor: isAdmin ? 'grab' : 'pointer' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 8 }}>
          <p style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-base)', lineHeight: 1.35 }}>{task.title}</p>
          <span style={{ fontFamily: MONO, fontSize: 9, fontWeight: 600, padding: '2px 7px', borderRadius: 4, color: prio.color, background: prio.tone, border: `1px solid ${prio.color}44`, flexShrink: 0, whiteSpace: 'nowrap' }}>{prio.label}</span>
        </div>

        {total > 0 && (
          <div style={{ marginBottom: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5 }}>
              <CheckSquare size={11} style={{ color: 'var(--text-faint)' }} />
              <span style={{ fontFamily: MONO, fontSize: 10, color: 'var(--text-faint)' }}>{done}/{total}</span>
              <div style={{ flex: 1, height: 3, borderRadius: 99, background: 'var(--bg-input)', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${total ? (done / total) * 100 : 0}%`, background: 'var(--violet-primary)' }} />
              </div>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {task.due_date ? (
            <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontFamily: MONO, fontSize: 10, color: overdue ? 'var(--critical)' : 'var(--text-faint)' }}>
              <Calendar size={11} /> {shortDate(task.due_date)}
            </span>
          ) : <span />}
          <div style={{ width: 22, height: 22, borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent), var(--accent-strong))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 700, color: 'var(--accent-contrast)' }}>MJ</div>
        </div>
      </div>
    </div>
  )
}
