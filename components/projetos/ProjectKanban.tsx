'use client'

import { useState } from 'react'
import { DndContext, closestCorners, DragEndEvent, useDroppable, useSensor, useSensors, PointerSensor } from '@dnd-kit/core'
import { Plus } from 'lucide-react'
import KanbanTaskCard from './KanbanTaskCard'
import type { ProjectColumn, Task } from '@/types/projetos'

const MONO = 'Inter, sans-serif'

interface Props {
  columns: ProjectColumn[]
  tasks: Task[]
  isAdmin: boolean
  onMove: (taskId: string, columnId: string) => void
  onAddTask: (columnId: string, title: string) => void
  onCardClick: (task: Task) => void
}

export default function ProjectKanban({ columns, tasks, isAdmin, onMove, onAddTask, onCardClick }: Props) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  function handleDragEnd(e: DragEndEvent) {
    if (!isAdmin) return
    const { active, over } = e
    if (!over) return
    const columnId = String(over.id)
    const task = tasks.find(t => t.id === active.id)
    if (task && task.column_id !== columnId) onMove(String(active.id), columnId)
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={handleDragEnd}>
      <div className="pj-kanban">
        {columns.map(col => (
          <Column
            key={col.id}
            column={col}
            tasks={tasks.filter(t => t.column_id === col.id)}
            isAdmin={isAdmin}
            onAddTask={onAddTask}
            onCardClick={onCardClick}
          />
        ))}
      </div>
    </DndContext>
  )
}

function Column({ column, tasks, isAdmin, onAddTask, onCardClick }: {
  column: ProjectColumn; tasks: Task[]; isAdmin: boolean
  onAddTask: (columnId: string, title: string) => void; onCardClick: (task: Task) => void
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id })
  const [adding, setAdding] = useState(false)
  const [title, setTitle] = useState('')

  function submit() {
    if (title.trim()) { onAddTask(column.id, title.trim()); setTitle('') }
    setAdding(false)
  }

  return (
    <div className="pj-kanban-col">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 4px 10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontFamily: MONO, fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>{column.name}</span>
          <span style={{ fontFamily: MONO, fontSize: 10, color: 'var(--text-faint)', background: 'var(--bg-input)', borderRadius: 6, padding: '1px 7px' }}>{tasks.length}</span>
        </div>
      </div>

      <div ref={setNodeRef} style={{
        display: 'flex', flexDirection: 'column', gap: 10, padding: 8, borderRadius: 14,
        minHeight: 120, background: isOver ? 'rgba(167,139,250,0.06)' : 'transparent',
        border: `1px dashed ${isOver ? 'rgba(167,139,250,0.4)' : 'transparent'}`, transition: 'background 0.15s',
      }}>
        {tasks.map(t => <KanbanTaskCard key={t.id} task={t} isAdmin={isAdmin} onClick={() => onCardClick(t)} />)}

        {isAdmin && (adding ? (
          <div className="pj-glass" style={{ padding: 8 }}>
            <input autoFocus className="pj-input" value={title} placeholder="Título da tarefa"
              onChange={e => setTitle(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') submit(); if (e.key === 'Escape') setAdding(false) }}
              onBlur={submit} style={{ fontSize: 13, padding: '8px 10px' }} />
          </div>
        ) : (
          <button onClick={() => setAdding(true)} className="pj-tap" style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '9px', borderRadius: 99,
            background: 'transparent', border: '1px dashed var(--border)', color: 'var(--text-faint)', fontSize: 12, fontWeight: 600, width: '100%',
          }}>
            <Plus size={13} /> Tarefa
          </button>
        ))}
      </div>
    </div>
  )
}
