import { NextResponse } from 'next/server'
import { requireAdmin, logActivity } from '@/lib/projetos/api'

export async function POST(req: Request) {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.res
  const { supabase, userId } = auth

  const body = await req.json()
  if (!body.title?.trim()) return NextResponse.json({ error: 'Título obrigatório' }, { status: 400 })
  if (!body.project_id || !body.column_id) return NextResponse.json({ error: 'Projeto e coluna obrigatórios' }, { status: 400 })

  // sort_order = fim da coluna
  const { count } = await supabase
    .from('tasks').select('*', { count: 'exact', head: true }).eq('column_id', body.column_id)

  const { data, error } = await supabase
    .from('tasks')
    .insert({
      project_id: body.project_id,
      column_id: body.column_id,
      title: body.title.trim(),
      priority: body.priority ?? 'normal',
      due_date: body.due_date || null,
      assignee_id: body.assignee_id ?? userId,
      sort_order: count ?? 0,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  await logActivity(supabase, body.project_id, userId, 'task_created', { title: data.title })
  return NextResponse.json(data)
}
