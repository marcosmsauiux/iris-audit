import { NextResponse } from 'next/server'
import { requireAdmin, logActivity } from '@/lib/projetos/api'
import { dispatchNotification } from '@/lib/notify/dispatch'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const auth = await requireAdmin()
  if (!auth.ok) return auth.res
  const { supabase, userId } = auth

  const body = await req.json()
  const updates: Record<string, unknown> = {}

  if (body.title !== undefined)      updates.title = body.title
  if (body.priority !== undefined)   updates.priority = body.priority
  if (body.due_date !== undefined)   updates.due_date = body.due_date || null
  if (body.sort_order !== undefined) updates.sort_order = body.sort_order

  // Mover de coluna
  if (body.column_id !== undefined) {
    updates.column_id = body.column_id
    // marca/desmarca conclusão se for a coluna final
    if (body.is_final === true) updates.completed_at = new Date().toISOString()
    else if (body.is_final === false) updates.completed_at = null
  }

  const { data, error } = await supabase.from('tasks').update(updates).eq('id', id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  if (body.column_id !== undefined && body.project_id) {
    await logActivity(supabase, body.project_id, userId, 'task_moved', {
      task: data.title,
      from: body.from_column ?? null,
      to: body.to_column ?? null,
    })
    if (isApprovalColumn(body.to_column)) {
      await dispatchNotification({
        type: 'task_approval',
        title: 'Tarefa aguardando aprovação',
        body: data.title,
        url: `/projetos/${body.project_id}`,
      }).catch(() => {})
    }
  }

  return NextResponse.json(data)
}

function isApprovalColumn(value: unknown): boolean {
  return typeof value === 'string' &&
    value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase() ===
      'em aprovacao'
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const auth = await requireAdmin()
  if (!auth.ok) return auth.res
  const { supabase } = auth

  const { error } = await supabase.from('tasks').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
