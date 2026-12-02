'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { IrisLogo } from '@/components/iris/IrisLogo'
import { Mail } from 'lucide-react'

const INTER     = 'Inter, sans-serif'
const MONO      = 'Inter, sans-serif'
const CORMORANT = 'Inter, sans-serif'

const BG = {
  background: '#050605',
  backgroundImage: 'radial-gradient(circle, rgba(167,139,250,0.14) 1px, transparent 1px), radial-gradient(circle, rgba(167,139,250,0.14) 1px, transparent 1px)',
  backgroundSize: '32px 32px',
}

export default function LoginPage() {
  const [email, setEmail]     = useState('')
  const [sent, setSent]       = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')

  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])

  useEffect(() => {
    let mounted = true

    async function redirectIfSessionExists() {
      const { data: { session } } = await supabase.auth.getSession()
      if (mounted && session) router.replace('/dashboard')
    }

    redirectIfSessionExists()

    return () => {
      mounted = false
    }
  }, [router, supabase])

  function translateError(msg: string): string {
    if (/security purposes.*(\d+) second/i.test(msg)) {
      const match = msg.match(/(\d+) second/)
      const secs = match ? match[1] : '30'
      return `Por segurança, aguarde ${secs} segundos antes de tentar novamente.`
    }
    if (/invalid email/i.test(msg)) return 'Email inválido.'
    if (/rate limit/i.test(msg)) return 'Muitas tentativas. Aguarde alguns minutos.'
    if (/network/i.test(msg)) return 'Erro de conexão. Verifique sua internet.'
    if (/email.*not confirmed/i.test(msg)) return 'Email não confirmado.'
    return msg
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    })
    setLoading(false)
    if (error) setError(translateError(error.message))
    else setSent(true)
  }

  return (
    <div
      style={{
        ...BG,
        position: 'fixed',
        inset: 0,
        overflowY: 'auto',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        fontFamily: INTER,
      }}
    >

      {/* Vinheta */}
      <div className="fixed inset-0 pointer-events-none" style={{
        background: 'radial-gradient(ellipse at center, transparent 40%, rgba(5,6,5,0.80) 100%)',
      }} />

      {/* Spotlight */}
      <div className="fixed pointer-events-none" style={{
        top: '50%', left: '50%',
        transform: 'translate(-50%, -60%)',
        width: 500, height: 500,
        borderRadius: '50%',
        background: 'radial-gradient(ellipse at center, rgba(167,139,250,0.10) 0%, transparent 70%)',
      }} />

      {/* Card */}
      <div
        className="relative w-full max-w-sm rounded-2xl p-8 flex flex-col items-center gap-6"
        style={{
          background: 'rgba(5,6,5,0.88)',
          backdropFilter: 'blur(28px)',
          border: '1px solid var(--accent-border)',
          boxShadow: `0 0 0 1px rgba(167,139,250,0.10), 0 0 40px -8px rgba(167,139,250,0.3), 0 0 80px -20px rgba(167,139,250,0.12), 0 32px 64px -16px rgba(5,6,5,0.7)`,
        }}
      >
        {/* Highlight topo */}
        <div style={{
          position: 'absolute', top: 0, left: '15%', width: '70%', height: 1,
          background: 'linear-gradient(90deg, transparent, rgba(167,139,250,0.5), transparent)',
          borderRadius: '50%',
        }} />

        {/* Reflexo interno */}
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: 80,
          background: 'linear-gradient(180deg, rgba(167,139,250,0.04) 0%, transparent 100%)',
          borderRadius: '16px 16px 0 0',
          pointerEvents: 'none',
        }} />

        {/* Logo + título */}
        <div className="flex flex-col items-center gap-4" style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ position: 'relative' }}>
            <div style={{
              position: 'absolute', inset: -10, borderRadius: '50%',
              background: 'radial-gradient(ellipse at center, rgba(167,139,250,0.18) 0%, transparent 70%)',
              pointerEvents: 'none',
            }} />
            <IrisLogo size={72} blink="idle" />
          </div>

          <div className="text-center">
            <h1 style={{
              fontFamily: CORMORANT,
              fontWeight: 300,
              fontSize: 42,
              letterSpacing: '0.06em',
              color: '#FFFFFF',
              margin: 0,
              lineHeight: 1,
            }}>
              Iris
            </h1>
            <p style={{
              fontFamily: INTER,
              fontSize: 13,
              fontWeight: 400,
              letterSpacing: '0.06em',
              marginTop: 8,
              color: 'var(--accent)',
            }}>
              Análises de sites em tempo real
            </p>
          </div>
        </div>

        {/* Divisor */}
        <div style={{
          width: '100%', height: 1,
          background: 'linear-gradient(90deg, transparent, rgba(167,139,250,0.5), transparent)',
        }} />

        {!sent ? (
          <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4" style={{ position: 'relative', zIndex: 1 }}>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" style={{ fontSize: 15, fontWeight: 500, fontFamily: INTER, color: 'var(--text-base)' }}>
                Email de acesso
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="Digite seu email"
                required
                className="login-email-input"
                style={{
                  width: '100%', borderRadius: 8, padding: '12px 16px',
                  fontSize: 16, fontFamily: INTER, outline: 'none',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-base)',
                  transition: 'border-color 0.2s, box-shadow 0.2s',
                }}
                onFocus={e => {
                  e.target.style.borderColor = 'var(--accent)'
                  e.target.style.boxShadow = '0 0 0 3px var(--accent-soft)'
                }}
                onBlur={e => {
                  e.target.style.borderColor = 'var(--border)'
                  e.target.style.boxShadow = 'none'
                }}
              />
            </div>

            {error && (
              <p style={{ fontSize: 12, textAlign: 'center', color: 'var(--critical)', fontFamily: INTER }}>{error}</p>
            )}

            <button
              type="submit"
              disabled={loading || !email}
              style={{
                width: '100%', borderRadius: 8, padding: '12px 0',
                fontSize: 14, fontWeight: 600, fontFamily: INTER,
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: !email ? 0.55 : 1,
                background: loading ? 'var(--accent-soft)' : 'var(--accent)',
                color: 'var(--accent-contrast)', border: 'none',
                boxShadow: loading || !email ? 'none' : '0 0 20px -4px rgba(167,139,250,0.45)',
                transition: 'all 0.2s',
              }}
            >
              {loading ? <span style={{ fontFamily: MONO, fontSize: 12 }}>Enviando...</span> : 'ACESSAR IRIS'}
            </button>

            <p style={{ fontSize: 12, textAlign: 'center', fontFamily: INTER, color: 'var(--text-muted)' }}>
              Você receberá o link de acesso por email.
            </p>
          </form>
        ) : (
          <div className="flex flex-col items-center gap-4 text-center animate-fade-in" style={{ position: 'relative', zIndex: 1 }}>
            <div style={{
              width: 64, height: 64, borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24,
              background: 'var(--accent-soft)', border: '1px solid var(--accent-border)',
              boxShadow: '0 0 24px -6px rgba(167,139,250,0.4)',
            }}>
              <Mail size={26} style={{ color: 'var(--accent)' }} />
            </div>
            <div>
              <p style={{ fontWeight: 600, fontFamily: INTER, color: 'var(--text-base)', marginBottom: 4 }}>Link enviado!</p>
              <p style={{ fontSize: 14, fontFamily: INTER, color: 'var(--text-muted)' }}>
                Verifique seu email{' '}<span style={{ color: 'var(--accent)' }}>{email}</span>{' '}e clique no link para acessar o Iris.
              </p>
            </div>
            <button
              onClick={() => { setSent(false); setEmail('') }}
              style={{ fontSize: 12, fontFamily: INTER, textDecoration: 'underline', color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}
            >
              Usar outro email
            </button>
          </div>
        )}
      </div>

    </div>
  )
}
