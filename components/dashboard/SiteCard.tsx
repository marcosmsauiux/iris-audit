'use client'

import Link from 'next/link'
import { Check, ChevronRight } from 'lucide-react'
import type { Site, Issue, Audit } from '@/types/database'

function Pip({ color, val }: { color: 'rose' | 'amber' | 'emerald'; val: number }) {
  const c = {
    rose:    { bg: 'var(--bg-input)', text: 'var(--text-base)' },
    amber:   { bg: 'var(--bg-input)', text: 'var(--text-muted)' },
    emerald: { bg: 'rgba(52,211,153,0.10)', text: 'var(--low)' },
  }
  return (
    <span className="font-mono" style={{
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      minWidth: 22, height: 20, padding: '0 6px', borderRadius: 4,
      fontSize: 10, fontWeight: 700, background: c[color].bg, color: c[color].text,
    }}>{val}</span>
  )
}

interface Props {
  site: Site
  issues: Issue[]
  lastAudit: Audit | null
  isAdmin: boolean
  index: number
  isDark: boolean
}

export default function SiteCard({ site, issues, index, isDark }: Props) {
  const open     = issues.filter(i => i.status !== 'done')
  const critical = open.filter(i => i.severity === 'critical').length
  const medium   = open.filter(i => i.severity === 'medium').length
  const low      = open.filter(i => i.severity === 'low').length
  const total    = open.length

  return (
    <Link href={`/sites/${site.id}`} className="hover-card fade-up" style={{
      display: 'block', position: 'relative', overflow: 'hidden', borderRadius: 12,
      border: `1px solid ${isDark ? '#050605' : '#FFFFFF'}`,
      background: isDark ? 'rgba(5,6,5,0.6)' : '#FFFFFF',
      padding: 16, marginBottom: 10, color: '#FFFFFF',
      animationDelay: `${0.35 + index * 0.04}s`,
      boxShadow: isDark ? 'none' : '0 1px 2px rgba(5,6,5,0.035)',
      textDecoration: 'none',
    } as React.CSSProperties}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 10,
          background: 'var(--bg-input)', color: total === 0 ? 'var(--low)' : '#FFFFFF',
          border: `1px solid ${isDark ? '#050605' : '#FFFFFF'}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontWeight: 700, fontSize: 13, flexShrink: 0, fontFamily: 'Inter',
        }}>{site.short}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h4 style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.2, margin: 0, color: isDark ? '#FFFFFF' : '#050605', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{site.name}</h4>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
            {critical > 0 && <Pip color="rose"    val={critical} />}
            {medium   > 0 && <Pip color="amber"   val={medium}   />}
            {low      > 0 && <Pip color="emerald" val={low}      />}
            {total === 0 && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10, color: 'var(--low)', fontFamily: 'Inter', fontWeight: 600 }}><Check size={11} /> ok</span>}
          </div>
        </div>
        <ChevronRight size={18} color={isDark ? '#050605' : '#050605'} />
      </div>
    </Link>
  )
}
