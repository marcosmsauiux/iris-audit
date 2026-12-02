import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { ActivityType } from '@/types/projetos'

type Client = SupabaseClient

interface AdminOk {
  ok: true
  supabase: Client
  userId: string
  res?: never
}
interface AdminFail {
  ok: false
  res: NextResponse
  supabase?: never
  userId?: never
}

/** Garante sessão + papel admin. Retorna o client já autenticado. */
export async function requireAdmin(): Promise<AdminOk | AdminFail> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, res: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') return { ok: false, res: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }

  return { ok: true, supabase, userId: user.id }
}

/** Registra um evento na timeline do projeto e atualiza last_activity_at. */
export async function logActivity(
  supabase: Client,
  projectId: string,
  actorId: string,
  type: ActivityType,
  payload: Record<string, unknown> = {},
) {
  const now = new Date().toISOString()
  await supabase.from('project_activity').insert({
    project_id: projectId,
    actor_id: actorId,
    type,
    payload,
  })
  await supabase.from('projects').update({ last_activity_at: now }).eq('id', projectId)
}
