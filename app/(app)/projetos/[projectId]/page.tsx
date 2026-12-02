import { createClient } from '@/lib/supabase/server'
import { notFound, redirect } from 'next/navigation'
import ProjectDetailClient from '@/components/projetos/ProjectDetailClient'
import { computeProgress } from '@/lib/projetos/progress'
import { can } from '@/lib/permissions'
import type { Project, ProjectColumn, Task, Subtask, ProjectActivity } from '@/types/projetos'

export const dynamic = 'force-dynamic'

export default async function ProjectDetailPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user!.id).single()

  if (!can(profile, 'projetos')) redirect('/dashboard')

  const { data: project } = await supabase
    .from('projects')
    .select('*, workspace:workspaces(*), owner:profiles(id,name,role)')
    .eq('id', projectId)
    .single()

  if (!project) notFound()

  const [{ data: columns }, { data: tasks }, { data: subtasks }, { data: activity }] = await Promise.all([
    supabase.from('project_columns').select('*').eq('project_id', projectId).order('sort_order'),
    supabase.from('tasks').select('*').eq('project_id', projectId).order('sort_order'),
    supabase.from('subtasks').select('*').order('sort_order'),
    supabase.from('project_activity').select('*, actor:profiles(id,name,role)').eq('project_id', projectId).order('created_at', { ascending: false }).limit(60),
  ])

  const cols = (columns ?? []) as ProjectColumn[]
  const taskIds = new Set((tasks ?? []).map(t => t.id))
  const projSubs = (subtasks ?? []).filter((s: Subtask) => taskIds.has(s.task_id))

  const tasksWithSubs: Task[] = (tasks ?? []).map((t: Task) => {
    const subs = projSubs.filter(s => s.task_id === t.id)
    return { ...t, subtasks: subs, subtasksTotal: subs.length, subtasksDone: subs.filter(s => s.done).length }
  })

  const progress = computeProgress(tasksWithSubs, cols)

  return (
    <ProjectDetailClient
      profile={profile}
      project={project as Project}
      columns={cols}
      initialTasks={tasksWithSubs}
      activity={(activity ?? []) as ProjectActivity[]}
      progress={progress}
    />
  )
}
