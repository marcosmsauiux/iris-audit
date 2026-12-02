import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { dispatchNotification } from '@/lib/notify/dispatch'

export async function POST() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const result = await dispatchNotification({
    userId: user.id,
    type: 'project_created',
    title: 'Notificações do Iris ativas',
    body: 'Este dispositivo está pronto para receber alertas.',
    url: '/config/notificacoes',
    bypassPreference: true,
  })
  return NextResponse.json(result)
}
