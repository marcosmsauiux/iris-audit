'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Check, ExternalLink, LayoutList, Link2, ScanSearch } from 'lucide-react'
import StartAuditButton from '@/components/audit/StartAuditButton'
import AdminUrlsClient from '@/app/(app)/admin/urls/[siteId]/AdminUrlsClient'
import type { Site, Issue, Audit, SiteUrl, SiteExpectedLink, SiteUrlLayout } from '@/types/database'

interface Props {
  site: Site
  issues: Issue[]
  audits: Audit[]
  isAdmin: boolean
  urls: SiteUrl[]
  expectedLinks: SiteExpectedLink[]
  layoutParams: Record<string, SiteUrlLayout>
}

type Tab = 'visao' | 'urls' | 'auditorias'

const AUDIT_STATUS: Record<string, { label: string; color: string }> = {
  completed: { label: 'Concluída', color: 'var(--low)' },
  running:   { label: 'Rodando',   color: 'var(--medium)' },
  failed:    { label: 'Falhou',    color: 'var(--critical)' },
}

export default function SiteHubClient({ site, issues, audits, isAdmin, urls, expectedLinks, layoutParams }: Props) {
  const initialTab = useSearchParams().get('tab')
  const [tab, setTab] = useState<Tab>(
    initialTab === 'urls' && isAdmin ? 'urls' : initialTab === 'auditorias' ? 'auditorias' : 'visao'
  )
  const openCount = issues.filter(i => i.status !== 'done').length

  const tabs: { key: Tab; label: string; icon: React.ElementType; adminOnly?: boolean }[] = [
    { key: 'visao', label: 'Visão geral', icon: LayoutList },
    { key: 'urls', label: 'URLs & parâmetros', icon: Link2, adminOnly: true },
    { key: 'auditorias', label: 'Auditorias', icon: ScanSearch },
  ]

  return (
    <div className="iris-container" style={{ maxWidth: 1000, marginInline: 'auto' }}>
      {/* Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
        <Link href="/dashboard" style={{ fontSize: 13, color: 'var(--text-faint)', textDecoration: 'none' }}>Início</Link>
        <span style={{ color: 'var(--text-faint)' }}>/</span>
        <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{site.name}</span>
      </div>

      {/* Header */}
      <div style={{ borderRadius: 18, overflow: 'hidden', marginBottom: 18, background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
        <div style={{ height: 1, background: `linear-gradient(90deg, transparent, ${site.color}, transparent)` }} />
        <div style={{ padding: 22, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 48, height: 48, borderRadius: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontFamily: 'Inter', background: `${site.color}20`, border: `1px solid ${site.color}40`, color: site.color }}>
              {site.short}
            </div>
            <div>
              <h1 className="font-display" style={{ fontSize: 24, color: 'var(--text-base)', margin: 0 }}>{site.name}</h1>
              <a href={site.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 13, fontFamily: 'Inter', color: 'var(--text-muted)', textDecoration: 'none' }}>
                {site.url} <ExternalLink size={12} style={{ display: 'inline', verticalAlign: '-2px' }} />
              </a>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ textAlign: 'right' }}>
              <p className="font-display" style={{ fontSize: 24, color: 'var(--text-base)', margin: 0 }}>{openCount}</p>
              <p style={{ fontSize: 11, fontFamily: 'Inter', color: 'var(--text-faint)', margin: 0 }}>pendências</p>
            </div>
            {isAdmin ? (
              <StartAuditButton siteId={site.id} siteName={site.name} siteColor={site.color} />
            ) : (
              <div style={{ padding: '9px 16px', borderRadius: 99, fontSize: 13, textAlign: 'center', background: 'rgba(34,211,238,0.08)', border: '1px solid rgba(34,211,238,0.2)', color: 'var(--cyan-primary)' }}>
                Última análise: {audits[0] ? new Date(audits[0].started_at).toLocaleDateString('pt-BR') : 'nunca'}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Abas */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 20, borderBottom: '1px solid var(--border)' }}>
        {tabs.filter(t => !t.adminOnly || isAdmin).map(t => {
          const active = tab === t.key
          const Icon = t.icon
          return (
            <button key={t.key} onClick={() => setTab(t.key)} style={{
              display: 'flex', alignItems: 'center', gap: 8, padding: '11px 16px',
              background: 'transparent', border: 'none', cursor: 'pointer',
              fontSize: 13, fontWeight: active ? 700 : 500,
              color: active ? 'var(--accent)' : 'var(--text-muted)',
              borderBottom: `2px solid ${active ? 'var(--accent)' : 'transparent'}`,
              marginBottom: -1,
            }}>
              <Icon size={15} strokeWidth={active ? 2.4 : 2} /> {t.label}
            </button>
          )
        })}
      </div>

      {/* Conteúdo */}
      {tab === 'visao' && <VisaoGeral issues={issues} isAdmin={isAdmin} />}

      {tab === 'urls' && isAdmin && (
        <AdminUrlsClient site={site} urls={urls} expectedLinks={expectedLinks} layoutParams={layoutParams} embedded />
      )}

      {tab === 'auditorias' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {audits.length === 0 ? (
            <Empty label="Nenhuma auditoria executada ainda" />
          ) : audits.map(a => {
            const s = AUDIT_STATUS[a.status] ?? { label: a.status, color: 'var(--text-muted)' }
            return (
              <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 16, borderRadius: 12, background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                <span style={{ width: 8, height: 8, borderRadius: 999, background: s.color, flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--text-base)' }}>
                    {new Date(a.started_at).toLocaleString('pt-BR')}
                  </p>
                  <p style={{ margin: '3px 0 0', fontSize: 11.5, fontFamily: 'Inter', color: 'var(--text-faint)' }}>
                    {a.total_urls ?? 0} URLs · {a.total_links ?? 0} links · {a.total_issues ?? 0} issues
                  </p>
                </div>
                <span style={{ fontSize: 11, fontWeight: 600, color: s.color }}>{s.label}</span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function VisaoGeral({ issues, isAdmin }: { issues: Issue[]; isAdmin: boolean }) {
  if (issues.length === 0) {
    return (
      <div style={{ borderRadius: 18, padding: 48, textAlign: 'center', background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
        <Check size={36} style={{ color: 'var(--low)', margin: '0 auto 12px' }} />
        <p style={{ fontWeight: 600, color: 'var(--text-base)', margin: 0 }}>Nenhum issue encontrado</p>
        <p style={{ fontSize: 13, marginTop: 4, color: 'var(--text-faint)' }}>
          {isAdmin ? 'Rode uma auditoria para detectar problemas' : 'Tudo certo por aqui'}
        </p>
      </div>
    )
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {issues.map(issue => (
        <div key={issue.id} style={{
          borderRadius: 12, padding: 16, display: 'flex', alignItems: 'center', gap: 12,
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderLeft: `3px solid ${issue.severity === 'critical' ? 'var(--critical)' : issue.severity === 'medium' ? 'var(--medium)' : 'var(--low)'}`,
        }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ margin: 0, fontSize: 13.5, fontWeight: 600, color: 'var(--text-base)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{issue.title}</p>
            {issue.page_url && (
              <p style={{ margin: '3px 0 0', fontSize: 11.5, fontFamily: 'Inter', color: 'var(--text-faint)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{issue.page_url}</p>
            )}
          </div>
          <span style={{
            fontSize: 11, fontFamily: 'Inter', padding: '3px 10px', borderRadius: 99, flexShrink: 0,
            color: issue.status === 'done' ? 'var(--low)' : issue.status === 'in_progress' ? 'var(--medium)' : 'var(--text-faint)',
            background: issue.status === 'done' ? 'rgba(52,211,153,0.1)' : issue.status === 'in_progress' ? 'rgba(251,191,36,0.1)' : 'rgba(255,255,255,0.04)',
            border: `1px solid ${issue.status === 'done' ? 'rgba(52,211,153,0.3)' : issue.status === 'in_progress' ? 'rgba(251,191,36,0.3)' : 'var(--border-subtle)'}`,
          }}>
            {issue.status === 'todo' ? 'A fazer' : issue.status === 'in_progress' ? 'Em produção' : 'Finalizado'}
          </span>
        </div>
      ))}
    </div>
  )
}

function Empty({ label }: { label: string }) {
  return (
    <div style={{ borderRadius: 18, padding: 40, textAlign: 'center', background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
      <p style={{ fontSize: 13, color: 'var(--text-faint)', margin: 0 }}>{label}</p>
    </div>
  )
}
