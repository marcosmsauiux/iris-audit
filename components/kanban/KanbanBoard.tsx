'use client'

import { DndContext, closestCenter, DragEndEvent, useSensor, useSensors, PointerSensor } from '@dnd-kit/core'
import { CheckCircle, ClipboardList, Zap } from 'lucide-react'
import KanbanColumn from './KanbanColumn'
import type { Issue, IssueStatus, Site } from '@/types/database'
import type { ElementType } from 'react'

interface Props {
  issues: Issue[]
  sites: Site[]
  isAdmin: boolean
  onMove: (issueId: string, status: IssueStatus) => void
  onCardClick: (issue: Issue) => void
}

const COLUMNS: { id: IssueStatus; label: string; icon: ElementType }[] = [
  { id: 'todo',        label: 'A fazer',     icon: ClipboardList },
  { id: 'in_progress', label: 'Em produção', icon: Zap },
  { id: 'done',        label: 'Finalizado',  icon: CheckCircle },
]

export default function KanbanBoard({ issues, sites, isAdmin, onMove, onCardClick }: Props) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }))

  function handleDragEnd(event: DragEndEvent) {
    if (!isAdmin) return
    const { active, over } = event
    if (!over || active.id === over.id) return
    const newStatus = over.id as IssueStatus
    if (COLUMNS.find(c => c.id === newStatus)) {
      onMove(active.id as string, newStatus)
    }
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {COLUMNS.map(col => (
          <KanbanColumn
            key={col.id}
            column={col}
            issues={issues.filter(i => i.status === col.id)}
            sites={sites}
            isAdmin={isAdmin}
            onCardClick={onCardClick}
          />
        ))}
      </div>
    </DndContext>
  )
}
