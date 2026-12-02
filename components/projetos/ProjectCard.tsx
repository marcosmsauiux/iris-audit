'use client'

import Link from 'next/link'
import { useState } from 'react'
import { relativeTime } from '@/lib/projetos/format'
import { PRIORITY_META, STATUS_META } from '@/types/projetos'
import type { ProjectWithProgress, Workspace } from '@/types/projetos'

// Paleta dark (tokens do design system)
const INK = 'var(--text-base)'
const MUTED = 'var(--text-muted)'
const FAINT = 'var(--text-faint)'
const CARD = 'var(--bg-card)'
const BORDER = 'var(--border)'
const VIOLET = 'var(--accent)'
const SHADOW = '0 1px 2px rgba(0,0,0,0.3), 0 10px 26px -16px rgba(0,0,0,0.5)'
const SHADOW_HOVER = '0 2px 6px rgba(0,0,0,0.35), 0 20px 44px -18px rgba(167,139,250,0.30)'

export default function ProjectCard({ project, workspace, index }: { project: ProjectWithProgress; workspace?: Workspace; index: number }) {
  const prio = PRIORITY_META[project.priority]
  const status = STATUS_META[project.status]
  const ws = workspace
  const ownerInitials = (project.owner?.name ?? 'MJ').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
  const [hover, setHover] = useState(false)

  return (
    <Link
      href={`/projetos/${project.id}`}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className="animate-slide-up"
      style={{
        display: 'block', padding: 22, textDecoration: 'none',
        background: CARD, border: `1px solid ${BORDER}`, borderRadius: 22,
        boxShadow: hover ? SHADOW_HOVER : SHADOW,
        transform: hover ? 'translateY(-3px)' : 'none',
        transition: 'transform .2s cubic-bezier(.19,1,.22,1), box-shadow .2s',
        animationDelay: `${index * 0.04}s`,
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          {ws && <span style={{ width: 8, height: 8, borderRadius: '50%', background: ws.color, flexShrink: 0 }} />}
          <span style={{ fontSize: 11, fontWeight: 600, color: MUTED, letterSpacing: '0.02em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ws?.name ?? '—'}</span>
        </div>
        <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 11px', borderRadius: 99, color: prio.color, background: prio.tone, flexShrink: 0 }}>{prio.label}</span>
      </div>

      <h3 style={{ fontSize: 18, fontWeight: 800, color: INK, margin: '0 0 6px', lineHeight: 1.25, letterSpacing: '-0.02em' }}>{project.title}</h3>
      {project.subtitle && <p style={{ fontSize: 13, color: MUTED, margin: '0 0 18px', lineHeight: 1.5 }}>{project.subtitle}</p>}

      {project.tags.length > 0 && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 18 }}>
          {project.tags.map(t => (
            <span key={t} style={{ fontSize: 11, fontWeight: 600, padding: '4px 10px', borderRadius: 99, color: MUTED, background: 'var(--bg-input)' }}>{t}</span>
          ))}
        </div>
      )}

      {/* Progress */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 7 }}>
          <span style={{ fontSize: 12, color: FAINT }}>{project.subtasksDone}/{project.subtasksTotal || project.tasksTotal} {project.subtasksTotal ? 'subtarefas' : 'tarefas'}</span>
          <span style={{ fontSize: 12, fontWeight: 700, color: VIOLET }}>{project.progress}%</span>
        </div>
        <div style={{ height: 7, borderRadius: 99, background: 'var(--bg-input)', overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${project.progress}%`, borderRadius: 99, background: `linear-gradient(90deg, var(--accent), var(--accent-strong))` }} />
        </div>
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 15, borderTop: `1px solid ${BORDER}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 26, height: 26, borderRadius: '50%', background: `linear-gradient(135deg, var(--accent), var(--accent-strong))`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: 'var(--accent-contrast)' }}>{ownerInitials}</div>
          <span style={{ fontSize: 12, color: FAINT }}>{relativeTime(project.last_activity_at)}</span>
        </div>
        <span style={{ fontSize: 12, fontWeight: 600, color: status.color }}>{status.label}</span>
      </div>
    </Link>
  )
}
