'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { X } from 'lucide-react'

interface AuditStatus {
  id: string
  status: 'running' | 'completed' | 'failed'
  total_urls: number
  total_links: number
  total_issues: number
  issues_found: number
  error_message: string | null
  started_at: string
}

export default function AuditProgressPage() {
  const { auditId } = useParams<{ auditId: string }>()
  const router = useRouter()
  const [audit, setAudit] = useState<AuditStatus | null>(null)
  const [dots, setDots] = useState('.')
  const [stuckError, setStuckError] = useState(false)
  const startedAt = useState(() => Date.now())[0]

  useEffect(() => {
    const interval = setInterval(() => setDots(d => d.length >= 3 ? '.' : d + '.'), 500)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (!auditId) return

    const poll = async () => {
      const res = await fetch(`/api/audit/${auditId}/status`)
      if (!res.ok) return
      const data: AuditStatus = await res.json()
      setAudit(data)

      if (data.status === 'completed') {
        router.push(`/audit/${auditId}/results`)
      }

      // If still running with 0 URLs after 90 seconds, the background job crashed
      if (data.status === 'running' && data.total_urls === 0 && Date.now() - startedAt > 90_000) {
        setStuckError(true)
      }
    }

    poll()
    const id = setInterval(poll, 2000)
    return () => clearInterval(id)
  }, [auditId, router, startedAt])

  const progress = audit?.total_urls
    ? Math.min(95, Math.round((audit.issues_found / Math.max(audit.total_urls, 1)) * 100))
    : 0

  const circumference = 2 * Math.PI * 54
  const offset = circumference - (progress / 100) * circumference

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: 'var(--bg-base)' }}>
      <div className="flex flex-col items-center gap-8 text-center max-w-sm w-full">

        {/* Ring animado */}
        <div className="relative" style={{ width: 140, height: 140 }}>
          <svg width="140" height="140" style={{ transform: 'rotate(-90deg)' }}>
            <circle cx="70" cy="70" r="54" fill="none" stroke="var(--border-subtle)" strokeWidth="6" />
            <circle
              cx="70" cy="70" r="54" fill="none"
              stroke={audit?.status === 'failed' ? 'var(--critical)' : 'var(--accent)'}
              strokeWidth="6"
              strokeDasharray={circumference}
              strokeDashoffset={audit?.status === 'running' ? circumference * 0.35 : offset}
              strokeLinecap="round"
              style={{
                transition: 'stroke-dashoffset 0.5s ease',
                animation: audit?.status === 'running' ? 'spin 2s linear infinite' : 'none',
              }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {audit?.status === 'failed' ? (
              <X size={32} style={{ color: 'var(--critical)' }} />
            ) : (
              <>
                <span className="font-mono text-sm" style={{ color: 'var(--accent)' }}>
                  {audit?.total_urls ?? 0}
                </span>
                <span className="font-mono text-xs" style={{ color: 'var(--text-faint)' }}>URLs</span>
              </>
            )}
          </div>
        </div>

        <style>{`
          @keyframes spin {
            from { stroke-dashoffset: ${circumference}; }
            to   { stroke-dashoffset: ${circumference * 0.1}; }
          }
        `}</style>

        <div>
          {(audit?.status === 'failed' || stuckError) ? (
            <>
              <h2 className="text-xl font-semibold mb-2" style={{ color: 'var(--critical)' }}>Auditoria falhou</h2>
              <p className="text-sm font-mono" style={{ color: 'var(--text-muted)' }}>
                {audit?.error_message ?? 'O processo foi interrompido. Verifique se as URLs do site estão cadastradas em /admin/urls.'}
              </p>
              <button
                onClick={() => router.push('/')}
                className="mt-4 px-4 py-2 rounded-lg text-sm"
                style={{ background: 'var(--bg-card)', color: 'var(--text-base)', border: '1px solid var(--border)' }}
              >
                Voltar ao dashboard
              </button>
            </>
          ) : (
            <>
              <h2 className="text-xl font-semibold text-[var(--text-base)] mb-2">
                Analisando{dots}
              </h2>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                Verificando links, imagens e páginas
              </p>
              <div className="mt-4 flex gap-6 justify-center">
                <div>
                  <p className="font-mono text-lg text-[var(--text-base)]">{audit?.total_links ?? 0}</p>
                  <p className="font-mono text-xs" style={{ color: 'var(--text-faint)' }}>links</p>
                </div>
                <div>
                  <p className="font-mono text-lg" style={{ color: 'var(--critical)' }}>{audit?.issues_found ?? 0}</p>
                  <p className="font-mono text-xs" style={{ color: 'var(--text-faint)' }}>issues</p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
