import { NextResponse } from 'next/server'
import { requireAdmin, logActivity } from '@/lib/projetos/api'

export async function POST(req: Request) {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.res
  const { supabase, userId } = auth

  const body = await req.json()
  if (!body.content?.trim()) return NextResponse.json({ error: 'Comentário vazio' }, { status: 400 })
  if (!body.task_id) return NextResponse.json({ error: 'Tarefa obrigatória' }, { status: 400 })

  const { data, error } = await supabase
    .from('task_comments')
    .insert({ task_id: body.task_id, author_id: userId, content: body.content.trim() })
    .select('*, author:profiles(id,name,role)')
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  if (body.project_id) {
    await logActivity(supabase, body.project_id, userId, 'comment_added', {})
  }

  return NextResponse.json(data)
}
