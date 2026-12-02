'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface Props {
  siteId: string
  siteName: string
  siteColor: string
}

export default function StartAuditButton({ siteId, siteName }: Props) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  async function startAudit() {
    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/audit/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteId }),
      })
      const data = await res.json().catch(() => ({})) as {
        auditId?: string
        error?: string
        message?: string
      }

      if (!res.ok || !data.auditId) {
        throw new Error(data.error ?? data.message ?? 'Nao foi possivel iniciar a auditoria.')
      }

      router.push(`/audit/${data.auditId}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Nao foi possivel iniciar a auditoria.')
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        onClick={startAudit}
        disabled={loading}
        aria-label={`Iniciar analise de ${siteName}`}
        className="px-5 py-2.5 rounded-full text-sm font-semibold transition-all relative overflow-hidden"
        style={{
          background: loading
            ? 'var(--accent-soft)'
            : 'var(--accent)',
          color: 'var(--accent-contrast)',
          border: '1px solid var(--accent-border)',
          cursor: loading ? 'not-allowed' : 'pointer',
          boxShadow: loading ? 'none' : '0 10px 24px -16px var(--accent-glow)',
        }}
      >
        {loading ? (
          <span className="font-mono text-xs">Iniciando...</span>
        ) : (
          'Iniciar analise'
        )}
      </button>
      {error && (
        <p className="max-w-xs text-right text-xs" style={{ color: 'var(--critical)' }}>
          {error}
        </p>
      )}
    </div>
  )
}
