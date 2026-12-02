'use client'

import type { Site, Issue } from '@/types/database'

interface Props {
  sites: Site[]
  issues: Issue[]
  isDark: boolean
  hoveredBar: string | null
  setHoveredBar: (id: string | null) => void
}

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

export default function SiteComparison({ sites, issues, isDark, hoveredBar, setHoveredBar }: Props) {
  const textBase  = isDark ? '#FFFFFF' : '#050605'
  const barBg     = isDark ? '#050605' : '#FFFFFF'

  const siteData = sites.map(site => {
    const open = issues.filter(i => i.site_id === site.id && i.status !== 'done')
    return {
      site,
      critical: open.filter(i => i.severity === 'critical').length,
      medium:   open.filter(i => i.severity === 'medium').length,
      low:      open.filter(i => i.severity === 'low').length,
      total:    open.length,
    }
  })
  const maxTotal = Math.max(...siteData.map(s => s.total), 1)

  return (
    <div style={{
      borderRadius: 14, border: `1px solid ${isDark ? '#050605' : '#FFFFFF'}`,
      background: 'var(--bg-card)',
      padding: 20, boxShadow: isDark ? 'none' : '0 1px 3px rgba(5,6,5,0.04)',
    }}>
      <div style={{ marginBottom: 16 }}>
        <p className="font-mono" style={{ fontSize: 11, color: isDark ? '#FFFFFF' : '#050605', textTransform: 'uppercase', letterSpacing: '0.15em', margin: 0, fontWeight: 700 }}>Comparativo</p>
        <h3 className="font-display" style={{ fontSize: 'clamp(17px, 2vw, 22px)', margin: '4px 0 0', color: textBase }}>Erros por site</h3>
      </div>
      {siteData.map((item, i) => {
        const pct = (item.total / maxTotal) * 100
        const isHovered = hoveredBar === item.site.id
        return (
          <div
            key={item.site.id}
            onMouseEnter={() => setHoveredBar(item.site.id)}
            onMouseLeave={() => setHoveredBar(null)}
            style={{ marginBottom: 14, padding: '4px 0', cursor: 'pointer', transition: 'all 0.2s ease' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{
                  width: 8, height: 8, borderRadius: 999,
                  background: isHovered ? (item.site.color || 'var(--accent)') : 'var(--border)',
                  flexShrink: 0, transition: 'all 0.2s',
                }} />
                <span style={{ fontSize: 12, fontWeight: isHovered ? 600 : 500, color: isHovered ? (item.site.color || 'var(--accent)') : textBase, transition: 'all 0.2s' }}>
                  {item.site.name}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {item.critical > 0 && <Pip color="rose"    val={item.critical} />}
                {item.medium   > 0 && <Pip color="amber"   val={item.medium}   />}
                {item.low      > 0 && <Pip color="emerald" val={item.low}      />}
              </div>
            </div>
            <div style={{ height: 6, background: barBg, borderRadius: 999, overflow: 'hidden' }}>
              <div style={{
                height: '100%', width: `${pct}%`, borderRadius: 999,
                background: item.site.color || 'var(--accent)',
                boxShadow: isHovered ? '0 0 18px -8px var(--accent-glow)' : 'none',
                animation: `growBar 1.4s ease-out ${0.8 + i * 0.1}s both`,
                transformOrigin: 'left', transition: 'box-shadow 0.2s',
              }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}
