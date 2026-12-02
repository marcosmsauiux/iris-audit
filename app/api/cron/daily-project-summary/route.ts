import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { dispatchNotification } from '@/lib/notify/dispatch'

export const maxDuration = 60

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim()
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createAdminClient()
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const [{ count: activities }, { count: activeProjects }] = await Promise.all([
    supabase.from('project_activity')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', since),
    supabase.from('projects')
      .select('*', { count: 'exact', head: true })
      .neq('status', 'concluido'),
  ])

  if (!activities) {
    return NextResponse.json({ sent: 0, reason: 'no_activity' })
  }

  const result = await dispatchNotification({
    type: 'project_daily_summary',
    title: 'Resumo diário dos projetos',
    body: `${activities} ${activities === 1 ? 'movimentação' : 'movimentações'} hoje · ${activeProjects ?? 0} projetos ativos.`,
    url: '/projetos',
  })
  return NextResponse.json(result)
}
