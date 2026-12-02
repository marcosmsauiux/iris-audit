import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/projetos/api'

export async function POST(req: Request) {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.res
  const { supabase } = auth

  const body = await req.json()
  if (!body.title?.trim()) return NextResponse.json({ error: 'Título obrigatório' }, { status: 400 })
  if (!body.task_id) return NextResponse.json({ error: 'Tarefa obrigatória' }, { status: 400 })

  const { count } = await supabase
    .from('subtasks').select('*', { count: 'exact', head: true }).eq('task_id', body.task_id)

  const { data, error } = await supabase
    .from('subtasks')
    .insert({ task_id: body.task_id, title: body.title.trim(), sort_order: count ?? 0 })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
