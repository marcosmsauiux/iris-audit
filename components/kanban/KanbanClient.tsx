'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import KanbanBoard from './KanbanBoard'
import IssueModal from './IssueModal'
import { useTheme } from '@/components/iris/ThemeProvider'
import type { Profile, Site, Issue, IssueStatus } from '@/types/database'

interface Props {
  profile: Profile | null
  sites: Site[]
  issues: Issue[]
}

export default function KanbanClient({ profile, sites, issues: initialIssues }: Props) {
  const [issues, setIssues]         = useState<Issue[]>(initialIssues)
  const [filterSite, setFilterSite] = useState<string | null>(null)
  const [selected, setSelected]     = useState<Issue | null>(null)
  const supabase = createClient()
  const isAdmin  = profile?.role === 'admin'
  const { theme } = useTheme()
  const d = theme === 'dark'

  // Realtime: viewer vê cards mover ao vivo
  useEffect(() => {
    const channel = supabase
      .channel('kanban-issues')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'issues' }, payload => {
        setIssues(prev => prev.map(i => i.id === (payload.new as Issue).id ? { ...i, ...(payload.new as Issue) } : i))
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'issues' }, payload => {
        const newIssue = payload.new as Issue
        const site = sites.find(s => s.id === newIssue.site_id)
        setIssues(prev => [...prev, { ...newIssue, site }])
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [supabase, sites])

  async function moveIssue(issueId: string, newStatus: IssueStatus) {
    const fromIssue = issues.find(i => i.id === issueId)
    const updates: Partial<Issue> = { status: newStatus }
    if (newStatus === 'in_progress') updates.started_at = new Date().toISOString()
    if (newStatus === 'done')        updates.resolved_at = new Date().toISOString()

    setIssues(prev => prev.map(i => i.id === issueId ? { ...i, ...updates } : i))

    await fetch(`/api/issues/${issueId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus, from_status: fromIssue?.status }),
    })
  }

  function handleCardClick(issue: Issue) {
    setSelected(issue)
  }

  const filtered = filterSite
    ? issues.filter(i => i.site_id === filterSite)
    : issues

  const selectedSite = selected ? (sites.find(s => s.id === selected.site_id) ?? null) : null

  return (
    <div className="iris-container max-w-[1440px] mx-auto animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <p className="font-mono" style={{ fontSize: 11, color: d ? '#FFFFFF' : '#050605', textTransform: 'uppercase', letterSpacing: '0.15em', margin: 0, fontWeight: 700 }}>
            {isAdmin ? 'Gestão de tarefas' : 'Modo visualização'}
          </p>
          <h2 className="font-display" style={{ fontSize: 'clamp(26px, 3.5vw, 40px)', lineHeight: 1.1, color: d ? '#FFFFFF' : 'var(--text-base)', margin: '4px 0 0' }}>Kanban</h2>
          {!isAdmin && (
            <p className="text-xs font-mono mt-1" style={{ color: 'var(--cyan-primary)' }}>
              ● SOMENTE LEITURA
            </p>
          )}
        </div>

        {/* Filtro por site */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setFilterSite(null)}
            className="px-3 py-1.5 rounded-full text-xs font-mono font-medium transition-all"
            style={{
              background: !filterSite
                ? 'var(--accent)'
                : 'transparent',
              color: !filterSite
                ? 'var(--accent-contrast)'
                : 'var(--text-muted)',
              border: !filterSite
                ? '1px solid var(--accent-border)'
                : `1px solid var(--border)`,
              boxShadow: 'none',
            }}
          >
            Todos
          </button>
          {sites.map(site => (
            <button
              key={site.id}
              onClick={() => setFilterSite(filterSite === site.id ? null : site.id)}
              className="px-3 py-1.5 rounded-full text-xs font-mono font-medium transition-all"
              style={{
                background: filterSite === site.id ? 'var(--accent-soft)' : 'transparent',
                color: filterSite === site.id ? 'var(--accent)' : 'var(--text-muted)',
                border: filterSite === site.id
                  ? '1px solid var(--accent-border)'
                  : `1px solid var(--border)`,
                boxShadow: 'none',
              }}
            >
              {site.name}
            </button>
          ))}
        </div>
      </div>

      <KanbanBoard
        issues={filtered}
        sites={sites}
        isAdmin={isAdmin}
        onMove={moveIssue}
        onCardClick={handleCardClick}
      />

      {selected && (
        <IssueModal
          issue={selected}
          site={selectedSite}
          profile={profile}
          onClose={() => setSelected(null)}
          onMove={(issueId, status) => {
            moveIssue(issueId, status)
            setSelected(null)
          }}
          onCommentAdded={() => {}}
        />
      )}
    </div>
  )
}
