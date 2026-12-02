'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import IrisLogo from './IrisLogo'
import { createClient } from '@/lib/supabase/client'
import { can } from '@/lib/permissions'
import type { Profile, Site } from '@/types/database'
import {
  BriefcaseBusiness, CheckSquare, LayoutDashboard, KanbanSquare, Globe, Users, Layers,
  ChevronDown, LogOut, Settings,
} from 'lucide-react'

const MONO = 'Inter, sans-serif'
const ACCENT = 'var(--accent, #a78bfa)'

interface Props {
  profile: Profile | null
  sites: Site[]
  open?: boolean
  onNavigate?: () => void
}

interface SubItem { label: string; href: string; color?: string; description?: string }
interface NavItem {
  key: string
  label: string
  href?: string
  icon: React.ElementType | string
  glyph?: string
  badge?: string
  disabled?: boolean
  submenu?: SubItem[]
}
interface Group { label: string; items: NavItem[] }

export default function AppSidebar({ profile, sites, open = false, onNavigate }: Props) {
  const pathname = usePathname()
  const router   = useRouter()
  const supabase = createClient()
  const isAdmin  = profile?.role === 'admin'

  const [openKey, setOpenKey] = useState<string | null>(null)

  const accent   = ACCENT
  const initials = (profile?.name ?? 'U').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()

  async function logout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  // Visibilidade por permissão. Admin vê tudo; demais só o que o admin liberou.
  const rawGroups: Group[] = [
    {
      label: 'Auditoria',
      items: [
        can(profile, 'dashboard') && { key: 'inicio', label: 'Início', href: '/dashboard', icon: LayoutDashboard },
        can(profile, 'sites') && {
          key: 'sites', label: 'Sites', icon: Globe,
          submenu: [
            ...(isAdmin ? [{ label: 'Gerenciar sites', href: '/admin/sites', description: 'Cadastrar e editar' }] : []),
            ...sites.map(s => ({ label: s.name, href: `/sites/${s.id}`, color: s.color, description: s.name })),
          ],
        },
        can(profile, 'kanban') && { key: 'kanban', label: 'Erros abertos', href: '/kanban', icon: KanbanSquare },
      ].filter(Boolean) as NavItem[],
    },
    {
      label: 'Trabalho',
      items: [
        can(profile, 'projetos') && { key: 'projetos', label: 'Projetos', href: '/projetos', icon: BriefcaseBusiness },
        can(profile, 'tarefas') && { key: 'tarefas', label: 'Minhas tarefas', href: '/tarefas', icon: CheckSquare },
        isAdmin && { key: 'workspaces', label: 'Workspaces', href: '/admin/workspaces', icon: Layers },
      ].filter(Boolean) as NavItem[],
    },
    {
      label: 'Sistema',
      items: [
        isAdmin && { key: 'users', label: 'Usuários', href: '/admin/users', icon: Users },
        { key: 'config', label: 'Configurações', href: '/config/notificacoes', icon: Settings },
      ].filter(Boolean) as NavItem[],
    },
  ]
  const groups = rawGroups.filter(g => g.items.length > 0)

  function isActive(item: NavItem) {
    if (item.href) return pathname === item.href || pathname.startsWith(item.href + '/')
    return item.submenu?.some(s => pathname === s.href || pathname.startsWith(s.href + '/')) ?? false
  }

  function renderIcon(item: NavItem, active: boolean) {
    if (item.icon === 'glyph') {
      return <span style={{ width: 18, textAlign: 'center', fontSize: 15, color: active ? accent : 'var(--text-muted)', fontFamily: MONO, flexShrink: 0 }}>{item.glyph}</span>
    }
    const Icon = item.icon as React.ElementType
    return <Icon size={16} strokeWidth={active ? 2.4 : 2} style={{ flexShrink: 0, color: active ? accent : 'var(--text-muted)' }} />
  }

  function Row({ item }: { item: NavItem }) {
    const active  = isActive(item)
    const hasMenu = !!item.submenu?.length
    const isOpen  = openKey === item.key

    const base: React.CSSProperties = {
      display: 'flex', alignItems: 'center', gap: 11,
      padding: '10px 14px', borderRadius: 11, width: '100%', textAlign: 'left',
      background: active ? 'var(--accent-soft)' : 'transparent',
      color: active ? 'var(--text-base)' : 'var(--text-muted)',
      fontSize: 13, fontWeight: active ? 600 : 500,
      border: 'none', textDecoration: 'none', cursor: item.disabled ? 'not-allowed' : 'pointer',
      opacity: item.disabled ? 0.45 : 1, position: 'relative',
    }

    const inner = (
      <>
        {renderIcon(item, active)}
        <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.label}</span>
        {item.badge && (
          <span style={{ fontSize: 8.5, fontFamily: MONO, color: 'var(--text-faint)', border: '1px solid var(--border)', borderRadius: 5, padding: '2px 5px', letterSpacing: '0.05em' }}>{item.badge}</span>
        )}
        {active && !hasMenu && <span style={{ width: 3, height: 14, borderRadius: 99, background: accent, flexShrink: 0 }} />}
        {hasMenu && <ChevronDown size={13} strokeWidth={2.4} style={{ flexShrink: 0, opacity: 0.5, transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.18s' }} />}
      </>
    )

    if (item.disabled) return <button type="button" disabled style={base}>{inner}</button>

    if (hasMenu) {
      return (
        <>
          <button type="button" style={base} onClick={() => setOpenKey(isOpen ? null : item.key)}>{inner}</button>
          {isOpen && (
            <div style={{ margin: '2px 0 4px 12px', paddingLeft: 10, borderLeft: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 1 }}>
              {item.submenu!.map((sub, i) => {
                const subActive = pathname === sub.href || pathname.startsWith(sub.href + '/')
                return (
                  <Link key={`${sub.href}-${i}`} href={sub.href} onClick={onNavigate} style={{
                    display: 'flex', alignItems: 'center', gap: 9, padding: '8px 12px', borderRadius: 9,
                    background: subActive ? 'var(--accent-soft)' : 'transparent',
                    color: subActive ? 'var(--text-base)' : 'var(--text-muted)',
                    textDecoration: 'none', fontSize: 12.5,
                  }}>
                    {sub.color && <span style={{ width: 7, height: 7, borderRadius: '50%', background: subActive ? accent : 'var(--border)', flexShrink: 0 }} />}
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sub.label}</span>
                  </Link>
                )
              })}
            </div>
          )}
        </>
      )
    }

    return <Link href={item.href!} onClick={onNavigate} style={base}>{inner}</Link>
  }

  return (
    <aside className={`app-sidebar ${open ? 'open' : ''}`}>
      {/* Logo */}
      <Link href="/dashboard" onClick={onNavigate} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '18px 18px 16px', borderBottom: '1px solid var(--border)', textDecoration: 'none' }}>
        <IrisLogo size={30} blink="idle" />
        <div>
          <p style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-base)', lineHeight: 1 }}>Iris</p>
          <p style={{ fontFamily: MONO, fontSize: 9, color: 'var(--text-faint)', letterSpacing: '0.12em', marginTop: 3 }}>AUDITORIA VISUAL</p>
        </div>
      </Link>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '14px 10px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {groups.map(g => (
          <div key={g.label} style={{ marginBottom: 14 }}>
            <p style={{ padding: '0 14px 6px', fontSize: 9.5, fontWeight: 700, color: 'var(--text-faint)', fontFamily: MONO, letterSpacing: '0.14em', textTransform: 'uppercase' }}>{g.label}</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {g.items.map(item => <Row key={item.key} item={item} />)}
            </div>
          </div>
        ))}
      </nav>

      {/* User + actions */}
      <div style={{ padding: '12px 10px', borderTop: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 12, background: 'var(--bg-input)', marginBottom: 8 }}>
          <div style={{ width: 32, height: 32, borderRadius: 10, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--accent-soft)', color: accent, fontSize: 12, fontWeight: 700, border: '1px solid var(--accent-border)' }}>{initials}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-base)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{profile?.name ?? 'Usuário'}</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 1 }}>
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: accent }} />
              <p style={{ fontSize: 9, color: 'var(--text-muted)', fontFamily: MONO, letterSpacing: '0.06em' }}>{profile?.role?.toUpperCase() ?? '—'}</p>
            </div>
          </div>
        </div>
        <button onClick={logout} className="pj-tap" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, width: '100%', padding: '8px 12px', borderRadius: 10, background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-muted)', fontSize: 12 }}>
          <LogOut size={14} /> Sair
        </button>
      </div>
    </aside>
  )
}
