'use client'

import { Suspense, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { type EmailOtpType } from '@supabase/supabase-js'

function Spinner() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#050605', flexDirection: 'column', gap: 16 }}>
      <div style={{ width: 40, height: 40, borderRadius: '50%', border: '2px solid var(--accent-soft)', borderTopColor: 'var(--accent)', animation: 'spin 0.8s linear infinite' }} />
      <p style={{ color: 'var(--accent)', fontFamily: 'Inter, sans-serif', fontSize: 13 }}>Verificando acesso...</p>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}

function AuthHandler() {
  const router = useRouter()

  useEffect(() => {
    const supabase = createClient()

    async function finish() {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        // garante um profile (não sobrescreve papel de quem já existe)
        await supabase.from('profiles').upsert(
          { id: user.id, name: user.email?.split('@')[0] ?? 'Usuário', role: 'viewer' },
          { onConflict: 'id', ignoreDuplicates: true },
        )
      }
      router.replace('/dashboard')
    }

    async function run() {
      const url  = new URL(window.location.href)
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))

      // 1) Fluxo implícito — tokens no hash (magic link padrão do Supabase)
      const access_token  = hash.get('access_token')
      const refresh_token = hash.get('refresh_token')
      if (access_token && refresh_token) {
        const { error } = await supabase.auth.setSession({ access_token, refresh_token })
        if (!error) return finish()
        router.replace('/login?error=callback_failed'); return
      }

      // 2) Erro devolvido pelo próprio Supabase no hash
      if (hash.get('error')) {
        router.replace(`/login?error=${encodeURIComponent(hash.get('error_description') ?? hash.get('error')!)}`); return
      }

      // 3) Fallbacks (PKCE code / token_hash em query) — robustez extra
      const code       = url.searchParams.get('code')
      const token_hash = url.searchParams.get('token_hash')
      const type       = url.searchParams.get('type') as EmailOtpType | null
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code)
        if (!error) return finish()
      } else if (token_hash && type) {
        const { error } = await supabase.auth.verifyOtp({ token_hash, type })
        if (!error) return finish()
      }

      // 4) Sessão já pode existir
      const { data: { session } } = await supabase.auth.getSession()
      if (session) return finish()

      router.replace('/login?error=missing_params')
    }

    run()
  }, [router])

  return <Spinner />
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <AuthHandler />
    </Suspense>
  )
}
