'use client'

import { useState } from 'react'
import { Menu } from 'lucide-react'
import AppSidebar from './AppSidebar'
import TopbarSearch from './TopbarSearch'
import type { Profile, Site } from '@/types/database'

const MONO = 'Inter, sans-serif'
const ACCENT = 'var(--accent, #a78bfa)'

interface Props {
  profile: Profile | null
  sites: Site[]
  children: React.ReactNode
}

export default function AppShell({ profile, sites, children }: Props) {
  const [drawerOpen, setDrawerOpen] = useState(false)

  return (
    <div className="app-shell" style={{ background: 'var(--bg-base)' }}>
      {/* Scrim mobile */}
      <div className={`app-scrim ${drawerOpen ? 'show' : ''}`} onClick={() => setDrawerOpen(false)} />

      {/* Sidebar */}
      <AppSidebar
        profile={profile}
        sites={sites}
        open={drawerOpen}
        onNavigate={() => setDrawerOpen(false)}
      />

      {/* Main */}
      <div className="app-main" style={{ position: 'relative', zIndex: 1 }}>
        {/* Topbar */}
        <header className="pj-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
            <button className="app-hamburger pj-tap" onClick={() => setDrawerOpen(true)} aria-label="Abrir menu" style={{
              width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
              background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-muted)',
            }}>
              <Menu size={18} />
            </button>
            <TopbarSearch />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 11px', borderRadius: 10, background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <span style={{ width: 6, height: 6, borderRadius: 99, background: ACCENT }} />
              <span style={{ fontFamily: MONO, fontSize: 10, fontWeight: 600, color: ACCENT, letterSpacing: '0.1em' }}>LIVE</span>
            </div>
          </div>
        </header>

        {/* Page */}
        <main style={{ flex: 1 }}>{children}</main>

        <footer style={{ borderTop: '1px solid var(--border-subtle)', padding: '20px 0', textAlign: 'center' }}>
          <p style={{ color: 'var(--text-faint)', fontSize: 11, fontFamily: MONO, letterSpacing: '0.08em' }}>
            Desenvolvido por <span style={{ color: ACCENT }}>Marcos Junio</span>
          </p>
        </footer>
      </div>
    </div>
  )
}
