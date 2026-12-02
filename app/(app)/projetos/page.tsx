import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import ProjectsListClient from '@/components/projetos/ProjectsListClient'
import { computeProgress } from '@/lib/projetos/progress'
import { can } from '@/lib/permissions'
import type { Project, ProjectColumn, Task, Subtask, Workspace, ProjectWithProgress } from '@/types/projetos'

export const dynamic = 'force-dynamic'

export default async function ProjetosPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user!.id).single()

  if (!can(profile, 'projetos')) redirect('/dashboard')

  const [{ data: workspaces }, { data: projects }, { data: columns }, { data: tasks }, { data: subtasks }, { data: activity }] =
    await Promise.all([
      supabase.from('workspaces').select('*').order('sort_order'),
      supabase.from('projects').select('*, owner:profiles(id,name,role)').order('last_activity_at', { ascending: false }),
      supabase.from('project_columns').select('*'),
      supabase.from('tasks').select('id, project_id, column_id, completed_at'),
      supabase.from('subtasks').select('id, task_id, done'),
      supabase.from('project_activity').select('type, created_at, project_id'),
    ])

  const cols = (columns ?? []) as ProjectColumn[]
  const allTasks = (tasks ?? []) as Pick<Task, 'id' | 'project_id' | 'column_id' | 'completed_at'>[]
  const allSubs = (subtasks ?? []) as Pick<Subtask, 'id' | 'task_id' | 'done'>[]

  const withProgress: ProjectWithProgress[] = (projects ?? []).map((p: Project) => {
    const pCols = cols.filter(c => c.project_id === p.id)
    const pTasks = allTasks
      .filter(t => t.project_id === p.id)
      .map(t => {
        const subs = allSubs.filter(s => s.task_id === t.id)
        return { ...t, subtasksTotal: subs.length, subtasksDone: subs.filter(s => s.done).length } as Task
      })
    const agg = computeProgress(pTasks, pCols)
    return { ...p, ...agg }
  })

  // Séries leves para os contadores por período (calculados no client)
  const completedTasks = allTasks.filter(t => t.completed_at).map(t => t.completed_at as string)
  const subtaskDoneEvents = (activity ?? []).filter(a => a.type === 'subtask_done').map(a => a.created_at as string)

  return (
    <ProjectsListClient
      profile={profile}
      workspaces={(workspaces ?? []) as Workspace[]}
      projects={withProgress}
      completedTasks={completedTasks}
      subtaskDoneEvents={subtaskDoneEvents}
    />
  )
}
