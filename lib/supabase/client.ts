import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        // Fluxo implícito: o magic link volta com os tokens no hash da URL
        // (#access_token=...&refresh_token=...). Funciona em qualquer navegador,
        // sem depender do code_verifier do PKCE (que quebra se o link abre em
        // outro navegador/webview). O consumo do hash é feito manualmente em
        // /auth/callback, por isso detectSessionInUrl fica desligado.
        flowType: 'implicit',
        detectSessionInUrl: false,
      },
    },
  )
}
