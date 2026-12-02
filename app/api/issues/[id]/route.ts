import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await req.json()

  const updates: Record<string, unknown> = {}
  if (body.status !== undefined) {
    updates.status = body.status
    if (body.status === 'in_progress') updates.started_at = new Date().toISOString()
    if (body.status === 'done') updates.resolved_at = new Date().toISOString()
  }
  if (body.title !== undefined)       updates.title = body.title
  if (body.description !== undefined) updates.description = body.description
  if (body.severity !== undefined)    updates.severity = body.severity

  const { data, error } = await supabase.from('issues').update(updates).eq('id', id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Record history if status changed
  if (body.status !== undefined && body.from_status !== undefined) {
    await supabase.from('issue_history').insert({
      issue_id: id,
      from_status: body.from_status,
      to_status: body.status,
      moved_by: user.id,
    })
  }

  return NextResponse.json(data)
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  await supabase.from('issues').delete().eq('id', id)
  return NextResponse.json({ ok: true })
}
