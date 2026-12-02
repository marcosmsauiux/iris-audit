import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import MyTasksClient, { type MyTask } from '@/components/projetos/MyTasksClient'
import { can } from '@/lib/permissions'

export const dynamic = 'force-dynamic'

export default async function MinhasTarefasPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: profile } = await supabase.from('profiles').select('role, permissions').eq('id', user!.id).single()
  if (!can(profile, 'tarefas')) redirect('/dashboard')

  const { data: tasks } = await supabase
    .from('tasks')
    .select('id, title, priority, due_date, completed_at, project_id, column_id, project:projects(id,title), column:project_columns(name)')
    .eq('assignee_id', user!.id)
    .order('due_date', { ascending: true, nullsFirst: false })

  const ids = (tasks ?? []).map(t => t.id)
  const { data: subs } = await supabase
    .from('subtasks')
    .select('task_id, done')
    .in('task_id', ids.length ? ids : ['00000000-0000-0000-0000-000000000000'])

  const items: MyTask[] = (tasks ?? []).map(t => {
    const s = (subs ?? []).filter(x => x.task_id === t.id)
    // supabase retorna relações 1-1 como objeto ou array conforme inferência
    const project = Array.isArray(t.project) ? t.project[0] : t.project
    const column  = Array.isArray(t.column) ? t.column[0] : t.column
    return {
      id: t.id,
      title: t.title,
      priority: t.priority,
      due_date: t.due_date,
      completed_at: t.completed_at,
      projectId: project?.id ?? t.project_id,
      projectTitle: project?.title ?? '—',
      columnName: column?.name ?? '',
      subtasksTotal: s.length,
      subtasksDone: s.filter(x => x.done).length,
    }
  })

  return <MyTasksClient tasks={items} />
}
