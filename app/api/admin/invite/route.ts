import { createAdminClient } from '@/lib/supabase/server'
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user!.id).single()

  if (profile?.role !== 'admin') {
    return NextResponse.json({ error: 'Acesso negado' }, { status: 403 })
  }

  const { email, name, role } = await request.json()

  if (!email || !name || !role) {
    return NextResponse.json({ error: 'Campos obrigatórios: email, nome, papel' }, { status: 400 })
  }

  const admin = createAdminClient()

  // Convida o usuário (envia email de Magic Link)
  const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://project-iris.vercel.app'}/auth/callback`,
  })

  if (inviteError) {
    return NextResponse.json({ error: inviteError.message }, { status: 400 })
  }

  // Cria o perfil com nome e papel definidos
  const { error: profileError } = await admin.from('profiles').upsert({
    id: invited.user.id,
    name,
    role,
  }, { onConflict: 'id' })

  if (profileError) {
    return NextResponse.json({ error: profileError.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
