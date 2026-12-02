'use client'

import { AlertTriangle, Clock, ScanSearch, PauseCircle } from 'lucide-react'

export type AttentionTone = 'critical' | 'medium' | 'low' | 'accent'
export interface AttentionItem {
  icon: 'alert' | 'clock' | 'scan' | 'pause'
  label: string
  tone: AttentionTone
}

const TONE: Record<AttentionTone, string> = {
  critical: 'var(--critical)',
  medium:   'var(--medium)',
  low:      'var(--low)',
  accent:   'var(--accent)',
}

const ICONS = { alert: AlertTriangle, clock: Clock, scan: ScanSearch, pause: PauseCircle }

export default function AttentionBand({ items }: { items: AttentionItem[] }) {
  if (items.length === 0) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10, padding: '14px 18px',
        borderRadius: 14, border: '1px solid var(--border)', background: 'var(--bg-card)',
      }}>
        <span style={{ width: 7, height: 7, borderRadius: 999, background: 'var(--low)' }} />
        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
          Nada precisando de atenção agora. Tudo em dia.
        </p>
      </div>
    )
  }

  return (
    <div style={{
      display: 'flex', gap: 10, overflowX: 'auto', padding: '2px 0',
      scrollbarWidth: 'none',
    }}>
      {items.map((it, i) => {
        const Icon = ICONS[it.icon]
        const color = TONE[it.tone]
        return (
          <div key={i} style={{
            display: 'flex', alignItems: 'center', gap: 9, flexShrink: 0,
            padding: '11px 15px', borderRadius: 12,
            border: `1px solid ${color}`, background: `color-mix(in srgb, ${color} 10%, transparent)`,
          }}>
            <Icon size={15} style={{ color, flexShrink: 0 }} strokeWidth={2.2} />
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-base)', whiteSpace: 'nowrap' }}>
              {it.label}
            </span>
          </div>
        )
      })}
    </div>
  )
}
