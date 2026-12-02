import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/projetos/api'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const auth = await requireAdmin()
  if (!auth.ok) return auth.res
  const { supabase } = auth

  const body = await req.json()
  const updates: Record<string, unknown> = {}
  if (body.name !== undefined) {
    if (!body.name.trim()) return NextResponse.json({ error: 'Nome obrigatório' }, { status: 400 })
    updates.name = body.name.trim()
  }
  if (body.color !== undefined) updates.color = body.color

  const { data, error } = await supabase.from('workspaces').update(updates).eq('id', id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const auth = await requireAdmin()
  if (!auth.ok) return auth.res
  const { supabase } = auth

  // Bloqueia se houver projetos vinculados (spec: Casos Extremos)
  const { count } = await supabase
    .from('projects')
    .select('*', { count: 'exact', head: true })
    .eq('workspace_id', id)

  if ((count ?? 0) > 0) {
    return NextResponse.json(
      { error: `Mova ou apague os ${count} projeto(s) deste workspace antes de excluí-lo.` },
      { status: 409 },
    )
  }

  const { error } = await supabase.from('workspaces').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
