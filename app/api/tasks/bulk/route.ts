import { NextResponse } from 'next/server'
import { requireAdmin, logActivity } from '@/lib/projetos/api'

interface BulkItem { title: string; subtasks?: string[] }

// Cria várias tarefas (com subtarefas) de uma vez, na coluna informada.
export async function POST(req: Request) {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.res
  const { supabase, userId } = auth

  const body = await req.json()
  const { project_id, column_id } = body
  const items: BulkItem[] = Array.isArray(body.items) ? body.items : []
  if (!project_id || !column_id) return NextResponse.json({ error: 'Projeto e coluna obrigatórios' }, { status: 400 })
  const clean = items.filter(i => i.title?.trim())
  if (clean.length === 0) return NextResponse.json({ error: 'Nenhuma tarefa para importar' }, { status: 400 })

  // posição inicial = fim da coluna
  const { count } = await supabase.from('tasks').select('*', { count: 'exact', head: true }).eq('column_id', column_id)
  let order = count ?? 0

  const rows = clean.map(i => ({
    project_id, column_id, title: i.title.trim(),
    assignee_id: userId, sort_order: order++,
  }))
  const { data: created, error } = await supabase.from('tasks').insert(rows).select()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // subtarefas por tarefa (mesma ordem do insert)
  const subRows: { task_id: string; title: string; sort_order: number }[] = []
  ;(created ?? []).forEach((task, idx) => {
    const subs = clean[idx].subtasks ?? []
    subs.filter(s => s.trim()).forEach((s, j) => subRows.push({ task_id: task.id, title: s.trim(), sort_order: j }))
  })
  if (subRows.length) await supabase.from('subtasks').insert(subRows)

  await logActivity(supabase, project_id, userId, 'task_created', { bulk: clean.length })

  return NextResponse.json({ ok: true, created: created?.length ?? 0, subtasks: subRows.length })
}
