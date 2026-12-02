'use client'

import { useState, useEffect } from 'react'
import SplashScreen from '@/components/iris/SplashScreen'
import HeroCard from './HeroCard'
import QuickStats from './QuickStats'
import SiteCard from './SiteCard'
import SiteComparison from './SiteComparison'
import WeeklyChart from './WeeklyChart'
import SeverityDonut from './SeverityDonut'
import SpeedBySeverity from './SpeedBySeverity'
import AttentionBand, { type AttentionItem } from './AttentionBand'
import TrabalhoBlock, { type MiniProject, type MiniTask, type MiniWorkspace } from './TrabalhoBlock'
import type { Profile, Site, Issue, Audit } from '@/types/database'

const ACCENT = 'var(--accent, #a78bfa)'

type Period = 'hoje' | 'semana' | 'mês'

interface Props {
  profile: Profile | null
  sites: Site[]
  issues: Issue[]
  audits: Audit[]
  projects: MiniProject[]
  tasks: MiniTask[]
  workspaces: MiniWorkspace[]
  canAudit: boolean
  canWork: boolean
  /**
   * Instante da requisição, vindo do servidor.
   *
   * Ler o relógio durante o render, inclusive dentro de useMemo, torna a saída
   * instável entre renders que deveriam ser idênticos. A página é dinâmica, então
   * o servidor fornece o instante e o componente fica determinístico dadas as props.
   */
  now: number
}

function filterByPeriod(issues: Issue[], period: Period, nowMs: number): Issue[] {
  const now = new Date(nowMs)
  const cutoff = new Date(nowMs)
  if (period === 'hoje') cutoff.setHours(0, 0, 0, 0)
  else if (period === 'semana') cutoff.setDate(now.getDate() - 7)
  else cutoff.setMonth(now.getMonth() - 1)
  return issues.filter(i => new Date(i.detected_at) >= cutoff)
}

/** Recebe o instante em vez de ler o relógio: o render precisa ser determinístico. */
function isStale(issue: Issue, now: number): boolean {
  const daysElapsed = Math.floor((now - new Date(issue.detected_at).getTime()) / 86400000)
  const age = Math.max(issue.days_open ?? 0, daysElapsed)
  if (issue.severity === 'critical') return age > 2
  if (issue.severity === 'medium')   return age > 7
  return age > 14
}

function getGreeting(now: number) {
  const h = new Date(now).getHours()
  if (h >= 5 && h < 12) return 'Bom dia'
  if (h >= 12 && h < 18) return 'Boa tarde'
  return 'Boa noite'
}

function daysSince(date: string | null, now: number) {
  if (!date) return Infinity
  return Math.floor((now - new Date(date).getTime()) / 86400000)
}

export default function DashboardClient({
  profile, sites, issues, audits, projects, tasks, workspaces, canAudit, canWork, now,
}: Props) {
  const [showSplash, setShowSplash] = useState(() => {
    if (typeof window === 'undefined') return true
    return !sessionStorage.getItem('iris-splash')
  })
  const [splashDone, setSplashDone] = useState(() => {
    if (typeof window === 'undefined') return false
    return !!sessionStorage.getItem('iris-splash')
  })
  const [period, setPeriod] = useState<Period>('hoje')
  const [hoveredBar, setHoveredBar] = useState<string | null>(null)

  useEffect(() => {
    const seen = sessionStorage.getItem('iris-splash')
    if (seen) return
    const timer = setTimeout(() => {
      sessionStorage.setItem('iris-splash', '1')
      setShowSplash(false)
      setSplashDone(true)
    }, 2800)
    return () => clearTimeout(timer)
  }, [])

  const filteredIssues = filterByPeriod(issues, period, now)
  const openIssues     = issues.filter(i => i.status !== 'done')
  const staleIssues    = openIssues.filter(i => isStale(i, now))
  const lastAudit      = audits[0] ?? null
  const isViewer       = profile?.role !== 'admin'
  const firstName      = profile?.name?.split(' ')[0] ?? ''
  const greeting       = getGreeting(now)

  const totalOpen = openIssues.length
  const periodLabel = period === 'hoje' ? 'hoje' : period === 'semana' ? 'esta semana' : 'este mês'

  // ── Faixa de atenção (cruza os dois domínios) ──
  const attention: AttentionItem[] = []
  if (canAudit) {
    const critOpen = openIssues.filter(i => i.severity === 'critical').length
    if (staleIssues.length > 0) attention.push({ icon: 'clock', tone: 'critical', label: `${staleIssues.length} encalhado${staleIssues.length !== 1 ? 's' : ''} fora do prazo` })
    if (critOpen > 0) attention.push({ icon: 'alert', tone: 'critical', label: `${critOpen} crítico${critOpen !== 1 ? 's' : ''} aberto${critOpen !== 1 ? 's' : ''}` })
    const semAuditoria = sites.filter(s => {
      const a = audits.find(au => au.site_id === s.id)
      return daysSince(a?.started_at ?? null, now) > 7
    }).length
    if (semAuditoria > 0) attention.push({ icon: 'scan', tone: 'medium', label: `${semAuditoria} site${semAuditoria !== 1 ? 's' : ''} sem auditoria recente` })
  }
  if (canWork) {
    const overdue = tasks.filter(t => !t.completed_at && t.due_date && new Date(t.due_date).getTime() < now).length
    if (overdue > 0) attention.push({ icon: 'clock', tone: 'critical', label: `${overdue} tarefa${overdue !== 1 ? 's' : ''} atrasada${overdue !== 1 ? 's' : ''}` })
    const parados = projects.filter(p => p.status !== 'concluido' && daysSince(p.last_activity_at, now) > 7).length
    if (parados > 0) attention.push({ icon: 'pause', tone: 'medium', label: `${parados} projeto${parados !== 1 ? 's' : ''} parado${parados !== 1 ? 's' : ''}` })
  }

  const heroSubtitle = canAudit
    ? (isViewer
        ? <>O administrador está acompanhando <b style={{ color: 'var(--text-base)' }}>{totalOpen} pendência{totalOpen !== 1 ? 's' : ''}</b> em <b style={{ color: 'var(--text-base)' }}>{sites.length} site{sites.length !== 1 ? 's' : ''}</b> {periodLabel}. Atualizado em tempo real.</>
        : <>Iris detectou <b style={{ color: 'var(--text-base)' }}>{totalOpen} pendência{totalOpen !== 1 ? 's' : ''}</b> em <b style={{ color: 'var(--text-base)' }}>{sites.length} site{sites.length !== 1 ? 's' : ''}</b> {periodLabel}.</>)
    : <>Aqui está o resumo do seu trabalho.</>

  return (
    <>
      {showSplash && <SplashScreen visible={showSplash} />}

      <div style={{
        minHeight: 'calc(100vh - 72px)', background: 'var(--bg-base)',
        opacity: splashDone ? 1 : 0, transition: 'opacity 0.5s ease',
      }}>
        <div className="iris-container" style={{ color: 'var(--text-base)' }}>

          {/* ── Saudação ── */}
          <div className="fade-up" style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <div className="dot-pulse" style={{ width: 6, height: 6, borderRadius: 999, background: ACCENT }} />
              <p className="font-mono" style={{ fontSize: 10, color: ACCENT, textTransform: 'uppercase', letterSpacing: '0.2em', margin: 0 }}>
                {isViewer ? 'Modo visualização' : 'Painel ao vivo'}
              </p>
            </div>
            <h2 className="font-display" style={{ fontSize: 'clamp(30px, 4vw, 46px)', lineHeight: 1.05, color: 'var(--text-base)', margin: 0 }}>
              <em style={{ color: ACCENT }}>{firstName ? `${firstName},` : ''}</em> {greeting}.
            </h2>
            <p style={{ fontSize: 'clamp(14px, 1.3vw, 16px)', color: 'var(--text-muted)', margin: '10px 0 0', maxWidth: 480 }}>
              {heroSubtitle}
            </p>
          </div>

          {/* ── Faixa de atenção ── */}
          <div className="fade-up" style={{ marginBottom: 22, animationDelay: '0.03s' }}>
            <AttentionBand items={attention} />
          </div>

          {/* ══ BLOCO AUDITORIA ══ */}
          {canAudit && (
            <>
              <SectionLabel>Auditoria</SectionLabel>

              {/* Seletor de período */}
              <div className="fade-up" style={{ marginBottom: 20, animationDelay: '0.05s' }}>
                <div style={{ display: 'inline-flex', borderRadius: 99, border: '1px solid var(--border)', background: 'var(--bg-input)', padding: 3, gap: 3 }}>
                  {(['hoje', 'semana', 'mês'] as Period[]).map(p => (
                    <button key={p} onClick={() => setPeriod(p)} style={{
                      padding: '7px 16px', borderRadius: 99, fontSize: 11, fontWeight: 700,
                      fontFamily: 'Inter', textTransform: 'uppercase', letterSpacing: '0.05em',
                      background: period === p ? 'var(--accent-soft)' : 'transparent', border: 'none',
                      color: period === p ? ACCENT : 'var(--text-muted)', cursor: 'pointer',
                    }}>{p}</button>
                  ))}
                </div>
              </div>

              <div className="fade-up" style={{ marginBottom: 20, animationDelay: '0.07s' }}>
                <HeroCard profile={profile} openIssues={openIssues} staleIssues={staleIssues} lastAudit={lastAudit} period={period} isDark />
              </div>

              <div className="fade-up" style={{ marginBottom: 20, animationDelay: '0.1s' }}>
                <QuickStats issues={filteredIssues} allOpen={openIssues} stale={staleIssues} periodLabel={periodLabel} isDark />
              </div>

              <div className="fade-up" style={{ marginBottom: 12, animationDelay: '0.15s' }}>
                <WeeklyChart issues={issues} isDark />
              </div>

              <div className="fade-up" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12, animationDelay: '0.2s' }}>
                <SeverityDonut issues={openIssues} isDark />
                <SpeedBySeverity issues={issues} isDark />
              </div>

              <div className="fade-up" style={{ marginBottom: 24, animationDelay: '0.25s' }}>
                <SiteComparison sites={sites} issues={issues} isDark hoveredBar={hoveredBar} setHoveredBar={setHoveredBar} />
              </div>

              <div className="fade-up" style={{ marginBottom: canWork ? 32 : 0, animationDelay: '0.3s' }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div>
                    <p className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.15em', margin: 0, fontWeight: 700 }}>Sites monitorados</p>
                    <h3 className="font-display" style={{ fontSize: 22, margin: '4px 0 0', color: 'var(--text-base)' }}>Acesso rápido</h3>
                  </div>
                  <span className="font-mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>{sites.length} sites</span>
                </div>
                {sites.map((site, i) => (
                  <SiteCard key={site.id} site={site} issues={issues.filter(iss => iss.site_id === site.id)} lastAudit={audits.find(a => a.site_id === site.id) ?? null} isAdmin={!isViewer} index={i} isDark />
                ))}
              </div>
            </>
          )}

          {/* ══ BLOCO TRABALHO ══ */}
          {canWork && (
            <>
              <SectionLabel>Trabalho</SectionLabel>
              <div className="fade-up" style={{ animationDelay: '0.05s' }}>
                <TrabalhoBlock projects={projects} tasks={tasks} workspaces={workspaces} />
              </div>
            </>
          )}

        </div>
      </div>
    </>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '0 0 16px' }}>
      <p className="font-mono" style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: '0.18em', margin: 0 }}>{children}</p>
      <div style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
    </div>
  )
}
