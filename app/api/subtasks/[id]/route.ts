import { NextResponse } from 'next/server'
import { requireAdmin, logActivity } from '@/lib/projetos/api'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const auth = await requireAdmin()
  if (!auth.ok) return auth.res
  const { supabase, userId } = auth

  const body = await req.json()
  const updates: Record<string, unknown> = {}
  if (body.done !== undefined)  updates.done = body.done
  if (body.title !== undefined) updates.title = body.title

  const { data, error } = await supabase.from('subtasks').update(updates).eq('id', id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  if (body.done === true && body.project_id) {
    await logActivity(supabase, body.project_id, userId, 'subtask_done', { title: data.title })
  }

  return NextResponse.json(data)
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const auth = await requireAdmin()
  if (!auth.ok) return auth.res
  const { supabase } = auth

  const { error } = await supabase.from('subtasks').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
