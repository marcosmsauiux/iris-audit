'use client'

import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import KanbanCard from './KanbanCard'
import type { Issue, IssueStatus, Site } from '@/types/database'
import type { ElementType } from 'react'

interface Props {
  column: { id: IssueStatus; label: string; icon: ElementType }
  issues: Issue[]
  sites: Site[]
  isAdmin: boolean
  onCardClick: (issue: Issue) => void
}

export default function KanbanColumn({ column, issues, sites, isAdmin, onCardClick }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id })
  const Icon = column.icon

  return (
    <div
      ref={setNodeRef}
      className="rounded-2xl flex flex-col min-h-[200px] md:min-h-[500px]"
      style={{
        background: isOver ? 'var(--accent-soft)' : 'var(--bg-card)',
        border: `1px solid ${isOver ? 'var(--accent-border)' : 'var(--border)'}`,
        transition: 'all 0.15s ease',
      }}
    >
      {/* Header */}
      <div className="p-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
        <div className="flex items-center gap-2">
          <Icon size={16} style={{ color: 'var(--text-muted)' }} />
          <span className="text-sm font-semibold" style={{ color: 'var(--text-base)' }}>{column.label}</span>
        </div>
        <span className="text-xs font-mono px-2 py-0.5 rounded-full"
          style={{ background: 'rgba(5,6,5,0.6)', color: 'var(--text-faint)', border: '1px solid var(--border-subtle)' }}>
          {issues.length}
        </span>
      </div>

      {/* Cards */}
      <div className="p-3 flex flex-col gap-2 flex-1">
        <SortableContext items={issues.map(i => i.id)} strategy={verticalListSortingStrategy}>
          {issues.map(issue => {
            const site = sites.find(s => s.id === issue.site_id)
            return (
              <KanbanCard
                key={issue.id}
                issue={issue}
                site={site ?? null}
                isAdmin={isAdmin}
                onClick={() => onCardClick(issue)}
              />
            )
          })}
        </SortableContext>
        {issues.length === 0 && (
          <div className="flex-1 flex items-center justify-center rounded-xl text-sm"
            style={{ color: 'var(--text-faint)', border: '1px dashed var(--border-subtle)', minHeight: 80 }}>
            Vazio
          </div>
        )}
      </div>
    </div>
  )
}
