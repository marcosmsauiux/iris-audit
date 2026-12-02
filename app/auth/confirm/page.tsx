'use client'

import { Suspense, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { type EmailOtpType } from '@supabase/supabase-js'

function Spinner() {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#050605',
      flexDirection: 'column',
      gap: 16,
    }}>
      <div style={{
        width: 40, height: 40, borderRadius: '50%',
        border: '2px solid var(--accent-soft)',
        borderTopColor: 'var(--accent)',
        animation: 'spin 0.8s linear infinite',
      }} />
      <p style={{ color: 'var(--accent)', fontFamily: 'Inter, sans-serif', fontSize: 13 }}>
        Verificando acesso...
      </p>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}

function AuthHandler() {
  const router       = useRouter()
  const searchParams = useSearchParams()

  useEffect(() => {
    const supabase  = createClient()
    const code      = searchParams.get('code')
    const tokenHash = searchParams.get('token_hash')
    const type      = searchParams.get('type') as EmailOtpType | null

    async function handleAuth() {
      const { data: { session } } = await supabase.auth.getSession()
      if (session) { router.replace('/dashboard'); return }

      let error = null

      if (code) {
        const result = await supabase.auth.exchangeCodeForSession(code)
        error = result.error
      } else if (tokenHash && type) {
        const result = await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
        error = result.error
      } else {
        router.replace('/login?error=missing_params')
        return
      }

      if (error) {
        router.replace('/login?error=callback_failed')
        return
      }

      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        await supabase.from('profiles').upsert(
          { id: user.id, name: user.email?.split('@')[0] ?? 'Usuário', role: 'viewer' },
          { onConflict: 'id', ignoreDuplicates: true }
        )
      }

      router.replace('/dashboard')
    }

    handleAuth()
  }, [router, searchParams])

  return <Spinner />
}

export default function AuthConfirmPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <AuthHandler />
    </Suspense>
  )
}
