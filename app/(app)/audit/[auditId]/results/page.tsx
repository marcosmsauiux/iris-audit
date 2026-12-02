import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AlertTriangle, Check, FileText, ImageIcon, LinkIcon, Menu as MenuIcon, Smartphone, SkipForward } from 'lucide-react'

const ACCENT = 'var(--accent, #a78bfa)'
const SEV_COLOR: Record<string, string> = { critical: '#fb7185', medium: '#fbbf24', low: '#34d399' }
const SEV_LABEL: Record<string, string> = { critical: 'Crítico', medium: 'Médio', low: 'Leve' }

function StatusBadge({ r }: { r: LinkResultRow }) {
  if (r.is_skipped) {
    return <span className="font-mono text-xs px-2 py-0.5 rounded-full" title="Ignorado" style={{ background: 'var(--bg-input)', color: 'var(--text-faint)' }}>-</span>
  }
  if (r.is_social) {
    return <span className="font-mono text-xs px-2 py-0.5 rounded-full" title="Validado" style={{ background: 'var(--bg-input)', color: 'var(--text-faint)' }}>-</span>
  }
  if (r.error) {
    const label = r.error === 'timeout' ? 'TIMEOUT' : 'ERRO'
    return <span className="font-mono text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(251,113,133,0.15)', color: 'var(--critical)' }}>{label}</span>
  }
  if (!r.status) return <span className="font-mono text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--bg-input)', color: 'var(--text-faint)' }}>-</span>

  let bg = 'rgba(52,211,153,0.12)'; let color = 'var(--low)'
  if (r.status >= 500)      { bg = 'rgba(251,113,133,0.15)'; color = 'var(--critical)' }
  else if (r.status >= 400) { bg = 'rgba(251,113,133,0.15)'; color = 'var(--critical)' }
  else if (r.status >= 300) { bg = 'rgba(251,191,36,0.15)';  color = 'var(--medium)' }

  return <span className="font-mono text-xs px-2 py-0.5 rounded-full" style={{ background: bg, color }}>{r.status}</span>
}

function TypeTag({ r }: { r: LinkResultRow }) {
  const common = {
    size: 14,
    strokeWidth: 2,
    style: { color: 'var(--text-muted)' },
  }

  if (r.is_social) {
    return <span title="Social" aria-label="Social" className="inline-flex items-center"><Smartphone {...common} /></span>
  }
  if (r.is_skipped) {
    return <span title="Ignorado" aria-label="Ignorado" className="inline-flex items-center"><SkipForward {...common} /></span>
  }
  if (r.is_menu) {
    return <span title="Menu" aria-label="Menu" className="inline-flex items-center"><MenuIcon {...common} /></span>
  }
  if (r.is_image) {
    return <span title="Imagem" aria-label="Imagem" className="inline-flex items-center"><ImageIcon {...common} /></span>
  }
  return <span title="Link" aria-label="Link" className="inline-flex items-center"><LinkIcon {...common} /></span>
}

interface LinkResultRow {
  id: string
  url: string
  page_url: string | null
  status: number | null
  ok: boolean | null
  response_time_ms: number | null
  is_image: boolean
  is_menu: boolean
  is_social: boolean
  is_skipped: boolean
  error: string | null
}

export default async function AuditResultsPage({ params }: { params: Promise<{ auditId: string }> }) {
  const { auditId } = await params
  const supabase = await createClient()

  const { data: audit } = await supabase
    .from('audits')
    .select('*, site:sites(name, color)')
    .eq('id', auditId)
    .single()

  if (!audit) redirect('/')

  const { data: issues } = await supabase
    .from('issues')
    .select('*')
    .eq('audit_id', auditId)
    .order('severity', { ascending: true })

  const { data: linkResults } = await supabase
    .from('audit_link_results')
    .select('*')
    .eq('audit_id', auditId)
    .order('page_url', { ascending: true })
    .limit(500)

  const grouped = {
    critical: issues?.filter(i => i.severity === 'critical') ?? [],
    medium:   issues?.filter(i => i.severity === 'medium')   ?? [],
    low:      issues?.filter(i => i.severity === 'low')      ?? [],
  }

  const site = audit.site as { name: string; color: string } | null
  const duration = audit.finished_at
    ? Math.round((new Date(audit.finished_at).getTime() - new Date(audit.started_at).getTime()) / 1000)
    : null

  // Group link results by page
  const byPage = new Map<string, LinkResultRow[]>()
  for (const r of (linkResults ?? []) as LinkResultRow[]) {
    const key = r.page_url ?? '-'
    if (!byPage.has(key)) byPage.set(key, [])
    byPage.get(key)!.push(r)
  }

  const totalLinks = linkResults?.length ?? 0
  const issueUrls = new Set(issues?.map(i => i.affected_url).filter(Boolean))

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-2 h-2 rounded-full" style={{ background: ACCENT }} />
          <span className="font-mono text-xs" style={{ color: 'var(--text-faint)' }}>{site?.name}</span>
        </div>
        <h1 className="text-2xl font-semibold mb-1" style={{ color: 'var(--text-base)' }}>Resultados da auditoria</h1>
        <p className="text-sm font-mono" style={{ color: 'var(--text-muted)' }}>
          {audit.total_urls} URLs · {audit.total_links} links verificados{duration ? ` · ${duration}s` : ''}
        </p>
      </div>

      {/* Summary pills */}
      <div className="flex gap-3 mb-8 flex-wrap">
        {(['critical', 'medium', 'low'] as const).map(sev => (
          <div key={sev} className="flex items-center gap-2 px-3 py-2 rounded-xl"
            style={{ background: `${SEV_COLOR[sev]}12`, border: `1px solid ${SEV_COLOR[sev]}30` }}>
            <span className="font-mono text-lg font-bold" style={{ color: SEV_COLOR[sev] }}>{grouped[sev].length}</span>
            <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>{SEV_LABEL[sev]}</span>
          </div>
        ))}
      </div>

      {/* Issues list */}
      {issues?.length === 0 ? (
        <div className="rounded-2xl p-8 text-center" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
          <Check className="mx-auto mb-3" size={36} style={{ color: ACCENT }} />
          <p className="font-semibold" style={{ color: 'var(--text-base)' }}>Nenhum problema encontrado</p>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>O site está saudável.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {(['critical', 'medium', 'low'] as const).map(sev =>
            grouped[sev].length > 0 && (
              <div key={sev}>
                <p className="font-mono text-xs mb-2 uppercase tracking-widest" style={{ color: SEV_COLOR[sev] }}>
                  {SEV_LABEL[sev]}: {grouped[sev].length}
                </p>
                {grouped[sev].map(issue => (
                  <div key={issue.id} className="rounded-xl p-4 mb-2"
                    style={{
                      background: 'var(--bg-card)',
                      border: `1px solid var(--border)`,
                      borderLeft: `3px solid ${SEV_COLOR[sev]}`,
                    }}>
                    <p className="text-sm font-semibold" style={{ color: 'var(--text-base)' }}>{issue.title}</p>
                    {issue.description && (
                      <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{issue.description}</p>
                    )}
                    {issue.affected_url && (
                      <a href={issue.affected_url} target="_blank" rel="noopener noreferrer"
                        className="font-mono text-xs mt-2 block truncate hover:underline"
                        style={{ color: ACCENT }}>
                        {issue.affected_url}
                      </a>
                    )}
                    {issue.page_url && issue.page_url !== issue.affected_url && (
                      <p className="font-mono text-xs mt-1 truncate" style={{ color: 'var(--text-faint)' }}>
                        Encontrado em: {issue.page_url}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      )}

      {/* ── Links verificados ─────────────────────────────── */}
      {totalLinks > 0 && (
        <details open className="mt-10 group" style={{ border: '1px solid var(--border)', borderRadius: '16px', overflow: 'hidden' }}>
          <summary className="flex items-center justify-between px-5 py-4 cursor-pointer select-none"
            style={{ background: 'var(--bg-card)', listStyle: 'none' }}>
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold" style={{ color: 'var(--text-base)' }}>Links verificados</span>
              <span className="font-mono text-xs px-2 py-0.5 rounded-full"
                style={{ background: 'var(--accent-soft)', color: ACCENT, border: '1px solid var(--accent-border)' }}>
                {totalLinks}
              </span>
              <span className="font-mono text-xs" style={{ color: 'var(--text-faint)' }}>
                {byPage.size} {byPage.size === 1 ? 'página' : 'páginas'} auditadas
              </span>
            </div>
            <span className="font-mono text-xs" style={{ color: 'var(--text-faint)' }}>
              clique para recolher ▴
            </span>
          </summary>

          <div style={{ background: 'var(--bg-card)' }}>
            {/* Per-page groups */}
            {Array.from(byPage.entries()).map(([page, rows]) => (
              <div key={page} className="border-b last:border-0" style={{ borderColor: 'var(--border-subtle)' }}>
                <p className="px-5 py-2 font-mono text-xs truncate flex items-center gap-2" style={{ color: 'var(--text-faint)', background: 'var(--bg-input)' }}>
                  <FileText size={13} /> {page}
                </p>

                {rows.map(r => {
                  const hasIssue = issueUrls.has(r.url)
                  return (
                    <div key={r.id}
                      className="flex items-center gap-3 px-5 py-2.5 border-b last:border-0"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        background: hasIssue ? 'rgba(251,113,133,0.06)' : 'transparent',
                      }}>
                      {/* Status */}
                      <div className="w-20 shrink-0">
                        <StatusBadge r={r} />
                      </div>

                      {/* Type */}
                      <div className="w-24 shrink-0">
                        <TypeTag r={r} />
                      </div>

                      {/* URL */}
                      <div className="flex-1 min-w-0">
                        {r.is_skipped || r.is_social ? (
                          <span className="font-mono text-xs truncate block" style={{ color: '#050605' }}>{r.url}</span>
                        ) : (
                          <a href={r.url} target="_blank" rel="noopener noreferrer"
                            className="font-mono text-xs truncate block hover:underline"
                            style={{ color: hasIssue ? 'var(--critical)' : 'var(--text-muted)' }}>
                            {r.url}
                          </a>
                        )}
                      </div>

                      {/* Response time */}
                      <div className="w-16 shrink-0 text-right">
                        {!r.is_skipped && r.response_time_ms != null && r.response_time_ms > 0 ? (
                          <span className="font-mono text-xs" style={{
                            color: r.response_time_ms > 3000 ? 'var(--medium)' : 'var(--text-faint)',
                          }}>
                            {r.response_time_ms}ms
                          </span>
                        ) : (
                          <span className="font-mono text-xs" style={{ color: '#050605' }}>-</span>
                        )}
                      </div>

                      {/* Issue indicator */}
                      {hasIssue && (
                        <span title="Issue gerado" aria-label="Issue gerado" className="inline-flex items-center">
                          <AlertTriangle size={13} style={{ color: 'var(--critical)' }} />
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </details>
      )}

      {/* Actions */}
      <div className="flex gap-3 mt-8">
        <Link href="/kanban"
          className="flex-1 text-center py-3 rounded-xl text-sm font-semibold"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', color: ACCENT }}>
          Ver no Kanban
        </Link>
        <Link href="/"
          className="px-4 py-3 rounded-xl text-sm"
          style={{ background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
          Dashboard
        </Link>
      </div>
    </div>
  )
}
