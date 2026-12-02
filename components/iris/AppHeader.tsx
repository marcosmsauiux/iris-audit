'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState, useEffect } from 'react'
import IrisLogo from './IrisLogo'
import { useTheme } from './ThemeProvider'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import type { Profile } from '@/types/database'
import {
  LayoutDashboard, Columns3, Globe, Users,
  LogOut, Menu, X, ChevronRight,
} from 'lucide-react'

interface AppHeaderProps { profile: Profile | null }

const navLinks = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/kanban',    label: 'Kanban',    icon: Columns3        },
]
const adminLinks = [
  { href: '/admin/sites', label: 'Sites',    icon: Globe },
  { href: '/admin/users', label: 'Usuários', icon: Users },
]

export default function AppHeader({ profile }: AppHeaderProps) {
  const pathname          = usePathname()
  const router            = useRouter()
  const supabase          = createClient()
  const { theme }         = useTheme()
  const [open, setOpen]   = useState(false)
  const dark              = theme === 'dark'

  const isAdmin        = profile?.role === 'admin'
  const accentColor    = '#a78bfa'
  const links          = isAdmin ? [...navLinks, ...adminLinks] : navLinks

  useEffect(() => {
    queueMicrotask(() => setOpen(false))
  }, [pathname])

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <>
      <header
        className="fixed top-0 left-0 right-0 z-40 h-14 flex items-center px-4 sm:px-6 gap-4"
        style={{
          background: dark
            ? 'rgba(5,6,5,0.88)'
            : 'rgba(255,255,255,0.92)',
          borderBottom: '1px solid var(--border)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
        }}
      >
        {/* Logo */}
        <Link href="/dashboard" className="flex items-center gap-2 shrink-0">
          <IrisLogo size={26} blink="idle" />
          <span
            className="font-serif font-semibold text-lg leading-none"
            style={{ color: 'var(--text-base)' }}
          >
            Iris
          </span>
        </Link>

        {/* Divider */}
        <div className="hidden md:block h-5 w-px shrink-0" style={{ background: 'var(--border)' }} />

        {/* Nav desktop */}
        <nav className="hidden md:flex items-center gap-1 flex-1">
          {links.map(link => {
            const Icon   = link.icon
            const active = pathname === link.href || pathname.startsWith(link.href + '/')
            return (
              <Link
                key={link.href}
                href={link.href}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200"
                style={{
                  background: active
                    ? 'var(--accent-soft)'
                    : 'transparent',
                  color: active
                    ? accentColor
                    : 'var(--text-muted)',
                  boxShadow: active
                    ? '0 0 0 1px var(--accent-border)'
                    : 'none',
                }}
              >
                <Icon size={13} strokeWidth={active ? 2.5 : 2} />
                {link.label}
              </Link>
            )
          })}
        </nav>

        <div className="flex-1 md:hidden" />

        {/* Right controls */}
        <div className="flex items-center gap-2 shrink-0">

          {/* Viewer badge */}
          {!isAdmin && (
            <span
              className="hidden sm:flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full"
              style={{
                color: 'var(--accent)',
                background: 'var(--accent-soft)',
                border: '1px solid var(--accent-border)',
              }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] inline-block" />
              Leitura
            </span>
          )}

          {/* Online dot */}
          <div
            className="w-2 h-2 rounded-full shrink-0"
            style={{ background: accentColor, boxShadow: `0 0 8px ${accentColor}` }}
          />

          {/* Logout */}
          <button
            onClick={handleLogout}
            title="Sair"
            className="btn-logout hidden md:flex items-center gap-1.5 text-xs font-medium px-3.5 py-1.5 rounded-full transition-all"
            style={{
              color: 'var(--text-muted)',
              border: '1px solid var(--border-subtle)',
              background: 'transparent',
            }}
          >
            <LogOut size={12} strokeWidth={2} />
            Sair
          </button>

          {/* Hamburger mobile */}
          <button
            onClick={() => setOpen(v => !v)}
            className="md:hidden flex items-center justify-center w-8 h-8 rounded-full transition-all"
            style={{
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-muted)',
              background: 'transparent',
            }}
            aria-label="Menu"
          >
            {open ? <X size={15} /> : <Menu size={15} />}
          </button>
        </div>
      </header>

      {/* Mobile menu */}
      {open && (
        <div className="fixed inset-0 z-30 md:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0" style={{ background: 'rgba(5,6,5,0.5)', backdropFilter: 'blur(6px)' }} />
          <div
            className="absolute top-14 left-0 right-0 p-3"
            style={{
              background: dark ? 'rgba(5,6,5,0.98)' : 'rgba(255,255,255,0.98)',
              borderBottom: '1px solid var(--border)',
              backdropFilter: 'blur(20px)',
            }}
            onClick={e => e.stopPropagation()}
          >
            <nav className="flex flex-col gap-1">
              {links.map(link => {
                const Icon   = link.icon
                const active = pathname === link.href || pathname.startsWith(link.href + '/')
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all"
                    style={{
                      background: active
                        ? 'var(--accent-soft)'
                        : 'transparent',
                      color: active ? accentColor : 'var(--text-muted)',
                    }}
                  >
                    <Icon size={16} strokeWidth={active ? 2.5 : 2} />
                    {link.label}
                    {active && <ChevronRight size={14} className="ml-auto opacity-60" />}
                  </Link>
                )
              })}

              <div className="my-1 mx-2 h-px" style={{ background: 'var(--border)' }} />

              <button
                onClick={handleLogout}
                className="flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium w-full text-left transition-all"
                style={{ color: 'var(--text-muted)', background: 'transparent' }}
              >
                <LogOut size={16} strokeWidth={2} />
                Sair
              </button>
            </nav>
          </div>
        </div>
      )}
    </>
  )
}
