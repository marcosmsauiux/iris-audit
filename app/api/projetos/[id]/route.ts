import { NextResponse } from 'next/server'
import { requireAdmin, logActivity } from '@/lib/projetos/api'
import { dispatchNotification } from '@/lib/notify/dispatch'

const EDITABLE = [
  'title', 'subtitle', 'status', 'priority', 'workspace_id', 'tags',
  'description', 'objective', 'justification', 'time_estimate',
  'expected_impact', 'state_current', 'state_desired',
] as const

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const auth = await requireAdmin()
  if (!auth.ok) return auth.res
  const { supabase, userId } = auth

  const body = await req.json()
  const updates: Record<string, unknown> = {}
  for (const key of EDITABLE) {
    if (body[key] !== undefined) updates[key] = body[key]
  }
  if (Object.keys(updates).length === 0) return NextResponse.json({ error: 'Nada a atualizar' }, { status: 400 })
  updates.last_activity_at = new Date().toISOString()

  const { data, error } = await supabase.from('projects').update(updates).eq('id', id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  if (body.status !== undefined) {
    await logActivity(supabase, id, userId, 'status_changed', { to: body.status })
    if (body.status === 'concluido') {
      await dispatchNotification({
        type: 'project_completed',
        title: 'Projeto concluído',
        body: data.title,
        url: `/projetos/${id}`,
      }).catch(() => {})
    }
  }

  return NextResponse.json(data)
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const auth = await requireAdmin()
  if (!auth.ok) return auth.res
  const { supabase } = auth

  const { error } = await supabase.from('projects').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
