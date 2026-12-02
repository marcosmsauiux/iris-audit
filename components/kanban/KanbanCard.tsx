'use client'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { AlertTriangle, Circle } from 'lucide-react'
import { useState } from 'react'
import type { Issue, Site } from '@/types/database'

interface Props {
  issue: Issue
  site: Site | null
  isAdmin: boolean
  onClick: () => void
}

function isStale(issue: Issue, now: number): boolean {
  const daysElapsed = Math.floor((now - new Date(issue.detected_at).getTime()) / 86400000)
  if (issue.severity === 'critical') return daysElapsed > 2
  if (issue.severity === 'medium')   return daysElapsed > 7
  return daysElapsed > 14
}

const SEV_COLOR: Record<string, string> = { critical: '#fb7185', medium: '#fbbf24', low: '#34d399' }
const SEV_LABEL: Record<string, string> = { critical: 'Crítico', medium: 'Médio', low: 'Leve' }

export default function KanbanCard({ issue, site, isAdmin, onClick }: Props) {
  const [now] = useState(() => Date.now())
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: issue.id,
    disabled: !isAdmin,
  })

  const stale    = issue.status !== 'done' && isStale(issue, now)
  const sevColor = SEV_COLOR[issue.severity ?? 'low'] ?? '#050605'
  const detected = new Date(issue.detected_at)
  const daysOpen = Math.floor((now - detected.getTime()) / 86400000)

  function onEnter(e: React.MouseEvent<HTMLDivElement>) {
    const el = e.currentTarget
    el.style.transform = 'translateY(-3px) scale(1.005)'
    el.style.boxShadow = `0 6px 28px -6px ${sevColor}55, 0 2px 12px rgba(5,6,5,0.25)`
    el.style.borderColor = `${sevColor}55`
  }

  function onLeave(e: React.MouseEvent<HTMLDivElement>) {
    const el = e.currentTarget
    el.style.transform = 'translateY(0) scale(1)'
    el.style.boxShadow = 'none'
    el.style.borderColor = stale ? 'rgba(251,113,133,0.3)' : 'var(--border)'
  }

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
    >
      <div
        onClick={onClick}
        {...(isAdmin ? listeners : {})}
        onMouseEnter={onEnter}
        onMouseLeave={onLeave}
        style={{
          borderRadius: 12,
          padding: '10px 12px',
          background: 'var(--bg-card)',
          border: stale ? '1px solid rgba(251,113,133,0.3)' : '1px solid var(--border)',
          borderLeft: `3px solid ${sevColor}`,
          cursor: 'pointer',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          backdropFilter: 'blur(12px)',
          opacity: isDragging ? 0.45 : 1,
          transition: 'transform 0.22s cubic-bezier(0.16,1,0.3,1), box-shadow 0.22s ease, border-color 0.15s, opacity 0.15s',
          willChange: 'transform',
        }}
      >
        {/* Tags */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {site && (
            <span className="text-xs px-2.5 py-0.5 rounded-full"
              style={{ color: site.color, background: `${site.color}15`, border: `1px solid ${site.color}30`, fontWeight: 600 }}>
              {site.name}
            </span>
          )}
          <span className="text-xs font-mono px-1.5 py-0.5 rounded"
            style={{ color: sevColor, background: `${sevColor}15`, border: `1px solid ${sevColor}30` }}>
            <span className="inline-flex items-center gap-1">
              <Circle size={7} fill={sevColor} strokeWidth={0} />
              {SEV_LABEL[issue.severity ?? 'low']}
            </span>
          </span>
          {stale && (
            <span
              className="text-xs font-mono px-1.5 py-0.5 rounded animate-badge"
              style={{ color: 'var(--critical)', background: 'rgba(251,113,133,0.1)', border: '1px solid rgba(251,113,133,0.3)' }}
            >
              <span className="inline-flex items-center gap-1">
                <AlertTriangle size={12} />
                {daysOpen}d encalhado
              </span>
            </span>
          )}
        </div>

        <p className="text-sm font-semibold leading-snug" style={{ color: 'var(--text-base)' }}>{issue.title}</p>

        {issue.page_url && (
          <p className="text-xs font-mono truncate" style={{ color: 'var(--text-faint)' }} title={issue.page_url}>
            {issue.page_url.replace('https://', '')}
          </p>
        )}

        <div className="flex items-center justify-between">
          <span className="text-xs font-mono" style={{ color: 'var(--text-faint)' }}>
            {detected.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
          </span>
          <span className="text-xs font-mono" style={{ color: daysOpen > 7 ? 'var(--critical)' : 'var(--text-faint)' }}>
            {daysOpen}d aberto
          </span>
        </div>
      </div>
    </div>
  )
}
