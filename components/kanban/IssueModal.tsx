'use client'

import { useState, useEffect } from 'react'
import { ArrowRight, Ban, CalendarDays, Camera, Check, CheckCircle, ExternalLink, Loader2, Search, Send, X, Zap } from 'lucide-react'
import type { Issue, IssueComment, IssueStatus, Profile, Site } from '@/types/database'

interface Props {
  issue: Issue
  site: Site | null
  profile: Profile | null
  onClose: () => void
  onMove: (issueId: string, status: IssueStatus) => void
  onCommentAdded: (comment: IssueComment) => void
}

const SEV_COLOR: Record<string, string> = { critical: '#fb7185', medium: '#fbbf24', low: '#34d399' }
const SEV_LABEL: Record<string, string> = { critical: 'Crítico', medium: 'Médio', low: 'Leve' }
const STATUS_LABEL: Record<IssueStatus, string> = { todo: 'A fazer', in_progress: 'Em produção', done: 'Finalizado' }

const NEXT_STATUS: Record<IssueStatus, IssueStatus | null> = {
  todo: 'in_progress',
  in_progress: 'done',
  done: null,
}

const MONO = 'Inter, sans-serif'

export default function IssueModal({ issue, site, profile, onClose, onMove, onCommentAdded }: Props) {
  const isAdmin = profile?.role === 'admin'
  const [comments, setComments] = useState<IssueComment[]>([])
  const [commentsLoaded, setCommentsLoaded] = useState(false)
  const [newComment, setNewComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [moving, setMoving] = useState(false)
  const [suppressing, setSuppressing] = useState(false)
  const [suppressed, setSuppressed] = useState(false)
  const [showSuppressConfirm, setShowSuppressConfirm] = useState(false)
  const [evidenceUrl, setEvidenceUrl] = useState<string | null>(issue.evidence_url ?? null)
  const [evidenceDesc, setEvidenceDesc] = useState<string | null>(issue.description ?? null)
  const [generatingEvidence, setGeneratingEvidence] = useState(false)
  const [evidenceError, setEvidenceError] = useState<string | null>(null)
  const [now] = useState(() => Date.now())

  const sevColor = SEV_COLOR[issue.severity ?? 'low'] ?? '#050605'
  const nextStatus = NEXT_STATUS[issue.status]

  const detectedAt = new Date(issue.detected_at)
  const daysOpen = Math.floor((now - detectedAt.getTime()) / 86400000)

  async function handleMove() {
    if (!nextStatus || !isAdmin) return
    setMoving(true)
    const res = await fetch(`/api/issues/${issue.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus, from_status: issue.status }),
    })
    setMoving(false)
    if (res.ok) {
      onMove(issue.id, nextStatus)
      onClose()
    }
  }

  async function handleComment(e: React.FormEvent) {
    e.preventDefault()
    if (!newComment.trim()) return
    setSubmitting(true)
    const res = await fetch(`/api/issues/${issue.id}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: newComment }),
    })
    setSubmitting(false)
    if (res.ok) {
      const data: IssueComment = await res.json()
      setComments(prev => [...prev, data])
      onCommentAdded(data)
      setNewComment('')
    }
  }

  async function handleSuppress() {
    if (!issue.affected_url || !issue.site_id) return
    setSuppressing(true)
    const res = await fetch('/api/suppressions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        site_id: issue.site_id,
        affected_url: issue.affected_url,
        reason: 'Ignorado manualmente pelo admin',
      }),
    })
    setSuppressing(false)
    if (res.ok) { setSuppressed(true); setShowSuppressConfirm(false) }
  }

  async function generateEvidence() {
    setGeneratingEvidence(true)
    setEvidenceError(null)

    try {
      const res = await fetch(`/api/admin/evidence/${issue.id}`, { method: 'POST' })
      const data: { evidence_url?: string; description?: string | null; error?: string } = await res.json()

      if (!res.ok) {
        setEvidenceError(data.error ?? 'Falha ao gerar evidencia visual.')
        return
      }

      if (!data.evidence_url) {
        setEvidenceError('A evidencia foi gerada, mas a API nao retornou a URL.')
        return
      }

      setEvidenceUrl(data.evidence_url)
      setEvidenceDesc(data.description ?? null)
    } catch (error) {
      setEvidenceError(error instanceof Error ? error.message : 'Falha ao gerar evidencia visual.')
    } finally {
      setGeneratingEvidence(false)
    }
  }

  useEffect(() => {
    if (commentsLoaded) return
    let cancelled = false

    async function loadComments() {
      const res = await fetch(`/api/issues/${issue.id}/comments`)
      if (!res.ok || cancelled) return
      const data = await res.json()
      setComments(data)
      setCommentsLoaded(true)
    }

    void loadComments()
    return () => { cancelled = true }
  }, [commentsLoaded, issue.id])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'var(--bg-overlay)', backdropFilter: 'blur(4px)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl flex flex-col"
        style={{
          background: 'var(--bg-modal)',
          border: `1px solid ${sevColor}30`,
          borderLeft: `3px solid ${sevColor}`,
          boxShadow: `0 0 60px -10px ${sevColor}30, 0 32px 64px rgba(5,6,5,0.8)`,
          maxHeight: '90vh',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div className="p-5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              {site && (
                <span className="text-xs px-2.5 py-0.5 rounded-full"
                  style={{ color: 'var(--text-muted)', background: 'var(--bg-input)', border: '1px solid var(--border-subtle)', fontWeight: 600 }}>
                  {site.name}
                </span>
              )}
              <span className="font-mono text-xs px-2 py-0.5 rounded"
                style={{ color: sevColor, background: `${sevColor}15`, border: `1px solid ${sevColor}30` }}>
                {SEV_LABEL[issue.severity ?? 'low']}
              </span>
              <span className="font-mono text-xs px-2 py-0.5 rounded"
                style={{ color: 'var(--text-faint)', background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}>
                {STATUS_LABEL[issue.status]}
              </span>
            </div>
            <button onClick={onClose}
              aria-label="Fechar"
              style={{ color: 'var(--text-faint)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, lineHeight: 1 }}>
              <X size={18} />
            </button>
          </div>
          <h2 className="text-base font-semibold mt-3 leading-snug" style={{ color: 'var(--text-base)' }}>{issue.title}</h2>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
          {evidenceDesc && (
            <p className="text-sm whitespace-pre-line" style={{ color: 'var(--text-muted)' }}>{evidenceDesc}</p>
          )}

          {/* Evidence screenshot */}
          {evidenceUrl ? (
            <div className="rounded-xl overflow-hidden" style={{ border: '1px solid rgba(251,113,133,0.25)' }}>
              <div className="px-3 py-2 flex items-center gap-2" style={{ background: 'rgba(251,113,133,0.08)', borderBottom: '1px solid rgba(251,113,133,0.15)' }}>
                <Camera size={13} style={{ color: 'var(--critical)' }} />
                <span style={{ fontSize: 11, fontFamily: 'Inter, sans-serif', color: 'var(--critical)' }}>Onde está o erro na página</span>
              </div>
              {/* A evidência é uma captura hospedada num domínio arbitrário, que
                  varia por instalação. next/image exigiria declarar cada host em
                  remotePatterns, então aqui a tag simples é a escolha certa. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={evidenceUrl} alt="Evidência visual" style={{ width: '100%', display: 'block', maxHeight: 360, objectFit: 'contain', background: '#050605' }} />
            </div>
          ) : isAdmin && (
            <div className="flex flex-col gap-2">
            <button
              onClick={generateEvidence}
              disabled={generatingEvidence}
              className="w-full py-2.5 rounded-full text-xs font-medium flex items-center justify-center gap-2"
              style={{
                border: '1px dashed var(--accent-border)',
                background: generatingEvidence ? 'var(--accent-soft)' : 'transparent',
                color: generatingEvidence ? 'var(--accent)' : 'var(--text-muted)',
                cursor: generatingEvidence ? 'not-allowed' : 'pointer',
              }}
            >
              {generatingEvidence ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
              {generatingEvidence ? 'Gerando evidência visual...' : 'Gerar evidência visual'}
            </button>
            {evidenceError && (
              <p className="text-xs font-mono" style={{ color: 'var(--critical)' }}>
                {evidenceError}
              </p>
            )}
            </div>
          )}

          {/* Meta */}
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'Detectado', icon: Search, value: detectedAt.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) },
              { label: 'Na fila há', icon: CalendarDays, value: `${daysOpen} dia${daysOpen !== 1 ? 's' : ''}`, warn: daysOpen > 7 },
              { label: 'Iniciado', icon: Zap, value: issue.started_at ? new Date(issue.started_at).toLocaleDateString('pt-BR') : 'Não iniciado' },
              { label: 'Resolvido', icon: CheckCircle, value: issue.resolved_at ? new Date(issue.resolved_at).toLocaleDateString('pt-BR') : 'Pendente' },
            ].map(({ label, icon: Icon, value, warn }) => (
              <div key={label} className="rounded-lg p-2.5" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>
                <p className="font-mono text-xs mb-1 flex items-center gap-1.5" style={{ color: 'var(--text-faint)' }}><Icon size={12} />{label}</p>
                <p className="font-mono text-xs font-medium" style={{ color: warn ? 'var(--critical)' : 'var(--text-base)' }}>{value}</p>
              </div>
            ))}
          </div>

          {/* URLs */}
          {issue.page_url && (
            <div>
              <p className="font-mono text-xs mb-1" style={{ color: 'var(--text-faint)' }}>Página</p>
              <a href={issue.page_url} target="_blank" rel="noreferrer"
                className="font-mono text-xs break-all"
                style={{ color: 'var(--violet-light)' }}>
                {issue.page_url} <ExternalLink size={12} style={{ display: 'inline', verticalAlign: '-2px' }} />
              </a>
            </div>
          )}
          {issue.affected_url && issue.affected_url !== issue.page_url && (
            <div>
              <p className="font-mono text-xs mb-1" style={{ color: 'var(--text-faint)' }}>URL afetada</p>
              <a href={issue.affected_url} target="_blank" rel="noreferrer"
                className="font-mono text-xs break-all"
                style={{ color: 'var(--text-muted)' }}>
                {issue.affected_url} <ExternalLink size={12} style={{ display: 'inline', verticalAlign: '-2px' }} />
              </a>
            </div>
          )}

          {/* Comments */}
          <div>
            <p className="font-mono text-xs mb-2" style={{ color: 'var(--text-faint)' }}>Comentários</p>
            {comments.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-faint)', fontFamily: MONO }}>Nenhum comentário.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {comments.map(c => (
                  <div key={c.id} className="rounded-lg p-3" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-xs" style={{ color: 'var(--violet-primary)' }}>{c.author?.name?.split(' ')[0] ?? 'Autor'}</span>
                      <span className="font-mono text-xs" style={{ color: 'var(--text-faint)' }}>
                        {new Date(c.created_at).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                    <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{c.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer — admin actions */}
        {isAdmin && (
          <div className="p-4 border-t flex flex-col gap-3" style={{ borderColor: 'var(--border-subtle)' }}>
            {nextStatus && (
              <button onClick={handleMove} disabled={moving}
                className="w-full py-2.5 rounded-full text-sm font-semibold"
                style={{
                  background: moving ? 'var(--accent-soft)' : 'var(--accent)',
                  color: 'var(--accent-contrast)', border: '1px solid var(--accent-border)', cursor: moving ? 'not-allowed' : 'pointer',
                  boxShadow: moving ? 'none' : '0 10px 24px -16px var(--accent-glow)',
                }}>
                {moving ? 'Movendo...' : <span className="inline-flex items-center justify-center gap-2">Mover para <ArrowRight size={14} /> {STATUS_LABEL[nextStatus]}</span>}
              </button>
            )}
            <form onSubmit={handleComment} className="flex gap-2">
              <input
                value={newComment}
                onChange={e => setNewComment(e.target.value)}
                placeholder="Adicionar comentário..."
                className="flex-1 rounded-lg px-3 py-2 text-sm outline-none"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-base)' }}
              />
              <button type="submit" disabled={submitting || !newComment.trim()}
                className="px-4 py-2 rounded-full text-sm"
                style={{
                  background: 'var(--accent)', border: '1px solid var(--accent-border)',
                  color: 'var(--accent-contrast)', cursor: submitting ? 'not-allowed' : 'pointer', opacity: !newComment.trim() ? 0.5 : 1,
                }}>
                {submitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              </button>
            </form>

            {/* Suppress link */}
            {issue.affected_url && !suppressed && (
              !showSuppressConfirm ? (
                <button
                  onClick={() => setShowSuppressConfirm(true)}
                  className="text-xs text-left"
                  style={{ color: 'var(--text-faint)', background: 'none', border: 'none', cursor: 'pointer', fontFamily: MONO }}
                >
                  <span className="inline-flex items-center gap-2"><Ban size={13} /> Ignorar este link nas próximas auditorias</span>
                </button>
              ) : (
                <div className="rounded-lg p-3 flex flex-col gap-2"
                  style={{ background: 'rgba(251,113,133,0.08)', border: '1px solid rgba(251,113,133,0.2)' }}>
                  <p className="text-xs" style={{ color: 'var(--critical)', fontFamily: MONO }}>
                    O link <span className="break-all">{issue.affected_url}</span> será ignorado em auditorias futuras.
                  </p>
                  <div className="flex gap-2">
                    <button onClick={handleSuppress} disabled={suppressing}
                      className="px-4 py-1.5 rounded-full text-xs font-semibold"
                      style={{ background: 'rgba(251,113,133,0.2)', border: '1px solid rgba(251,113,133,0.4)', color: 'var(--critical)', cursor: 'pointer' }}>
                      {suppressing ? 'Salvando...' : 'Confirmar'}
                    </button>
                    <button onClick={() => setShowSuppressConfirm(false)}
                      className="px-4 py-1.5 rounded-full text-xs"
                      style={{ color: 'var(--text-faint)', background: 'none', border: '1px solid var(--border-subtle)', cursor: 'pointer' }}>
                      Cancelar
                    </button>
                  </div>
                </div>
              )
            )}
            {suppressed && (
              <p className="text-xs flex items-center gap-2" style={{ color: 'var(--text-faint)', fontFamily: MONO }}><Check size={13} /> Link adicionado à lista de ignorados.</p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
