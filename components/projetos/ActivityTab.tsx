'use client'

import { relativeTime } from '@/lib/projetos/format'
import type { ProjectActivity, ActivityType } from '@/types/projetos'
import { ArrowRight, Check, Circle, MessageCircle, Sparkle, SquarePlus } from 'lucide-react'
import type { ElementType } from 'react'

const MONO = 'Inter, sans-serif'

const META: Record<ActivityType, { icon: ElementType; color: string; text: (p: Record<string, unknown>) => string }> = {
  project_created: { icon: Sparkle, color: 'var(--accent)', text: () => 'iniciou o projeto' },
  task_created:    { icon: SquarePlus, color: 'var(--text-muted)', text: p => `criou a tarefa "${p.title ?? ''}"` },
  task_moved:      { icon: ArrowRight, color: 'var(--text-muted)', text: p => `moveu "${p.task ?? 'tarefa'}"${p.to ? ` para ${p.to}` : ''}` },
  subtask_done:    { icon: Check, color: 'var(--low)', text: p => `concluiu "${p.title ?? 'subtarefa'}"` },
  comment_added:   { icon: MessageCircle, color: 'var(--text-muted)', text: () => 'comentou numa tarefa' },
  status_changed:  { icon: Circle, color: 'var(--text-muted)', text: p => `mudou o status para ${p.to ?? ''}` },
}

export default function ActivityTab({ activity }: { activity: ProjectActivity[] }) {
  if (!activity.length) {
    return (
      <div className="pj-glass" style={{ padding: '48px 24px', textAlign: 'center' }}>
        <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>Nenhuma atividade ainda.</p>
      </div>
    )
  }

  return (
    <div className="pj-glass" style={{ padding: '10px 4px' }}>
      {activity.map((a, i) => {
        const m = META[a.type] ?? META.status_changed
        const Icon = m.icon
        const actor = a.actor?.name?.split(' ')[0] ?? 'Alguém'

        return (
          <div key={a.id} style={{ display: 'flex', gap: 14, padding: '12px 18px', position: 'relative' }}>
            {i < activity.length - 1 && <div style={{ position: 'absolute', left: 31, top: 34, bottom: -12, width: 1, background: 'var(--border)' }} />}
            <div style={{ width: 28, height: 28, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-input)', border: '1px solid var(--border)', color: m.color }}>
              <Icon size={14} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: 13, color: 'var(--text-base)', lineHeight: 1.4 }}>
                <strong style={{ fontWeight: 700 }}>{actor}</strong> <span style={{ color: 'var(--text-muted)' }}>{m.text(a.payload)}</span>
              </p>
              <p style={{ fontFamily: MONO, fontSize: 10, color: 'var(--text-faint)', marginTop: 2 }}>{relativeTime(a.created_at)}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
