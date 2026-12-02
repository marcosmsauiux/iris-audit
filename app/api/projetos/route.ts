import { NextResponse } from 'next/server'
import { requireAdmin, logActivity } from '@/lib/projetos/api'
import { DEFAULT_COLUMNS } from '@/types/projetos'
import { dispatchNotification } from '@/lib/notify/dispatch'

export async function POST(req: Request) {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.res
  const { supabase, userId } = auth

  const body = await req.json()
  if (!body.title?.trim()) return NextResponse.json({ error: 'Título obrigatório' }, { status: 400 })
  if (!body.workspace_id) return NextResponse.json({ error: 'Workspace obrigatório' }, { status: 400 })

  const { data: project, error } = await supabase
    .from('projects')
    .insert({
      workspace_id: body.workspace_id,
      title: body.title.trim(),
      subtitle: body.subtitle ?? null,
      status: body.status ?? 'planejamento',
      priority: body.priority ?? 'normal',
      owner_id: userId,
      tags: body.tags ?? [],
      objective: body.objective ?? null,
      justification: body.justification ?? null,
      time_estimate: body.time_estimate ?? null,
      expected_impact: body.expected_impact ?? null,
      state_current: body.state_current ?? null,
      state_desired: body.state_desired ?? null,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Semeia as 5 colunas padrão
  const cols = DEFAULT_COLUMNS.map((name, i) => ({
    project_id: project.id,
    name,
    sort_order: i,
  }))
  await supabase.from('project_columns').insert(cols)

  await logActivity(supabase, project.id, userId, 'project_created', { title: project.title })
  await dispatchNotification({
    type: 'project_created',
    title: 'Novo projeto no Iris',
    body: project.title,
    url: `/projetos/${project.id}`,
  }).catch(() => {})

  return NextResponse.json(project)
}
