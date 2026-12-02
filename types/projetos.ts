import type { Profile } from './database'

export type ProjectStatus = 'planejamento' | 'em_execucao' | 'pausado' | 'concluido'
export type Priority = 'urgent' | 'normal' | 'low'
export type ActivityType =
  | 'project_created'
  | 'task_created'
  | 'task_moved'
  | 'subtask_done'
  | 'comment_added'
  | 'status_changed'
export type Period = 'day' | 'week' | 'month'

export interface Workspace {
  id: string
  name: string
  color: string
  sort_order: number
  created_at: string
}

export interface Project {
  id: string
  workspace_id: string | null
  title: string
  subtitle: string | null
  status: ProjectStatus
  priority: Priority
  owner_id: string | null
  tags: string[]
  description: string | null
  objective: string | null
  justification: string | null
  time_estimate: string | null
  expected_impact: string | null
  state_current: string | null
  state_desired: string | null
  last_activity_at: string
  created_at: string
  // relations / derived
  workspace?: Workspace
  owner?: Profile
}

export interface ProjectColumn {
  id: string
  project_id: string
  name: string
  sort_order: number
  created_at: string
}

export interface Task {
  id: string
  project_id: string
  column_id: string
  title: string
  priority: Priority
  due_date: string | null
  assignee_id: string | null
  sort_order: number
  completed_at: string | null
  created_at: string
  // relations / derived
  subtasks?: Subtask[]
  assignee?: Profile
  subtasksTotal?: number
  subtasksDone?: number
}

export interface Subtask {
  id: string
  task_id: string
  title: string
  done: boolean
  sort_order: number
  created_at: string
}

export interface TaskComment {
  id: string
  task_id: string
  author_id: string | null
  content: string
  created_at: string
  author?: Profile
}

export interface ProjectActivity {
  id: string
  project_id: string
  actor_id: string | null
  type: ActivityType
  payload: Record<string, unknown>
  created_at: string
  actor?: Profile
}

/** Projeto com números agregados de progresso (calculado no servidor). */
export interface ProjectWithProgress extends Project {
  progress: number         // 0-100 (subtarefas concluídas / total)
  tasksTotal: number
  tasksDone: number        // tarefas na coluna final
  subtasksTotal: number
  subtasksDone: number
}

export const DEFAULT_COLUMNS = [
  'A fazer',
  'Em execução',
  'Stand by',
  'Em aprovação',
  'Finalizada',
] as const

export const PRIORITY_META: Record<Priority, { label: string; color: string; tone: string }> = {
  urgent: { label: 'Urgent', color: '#fb7185', tone: 'rgba(251,113,133,0.12)' },
  normal: { label: 'Normal', color: '#a78bfa', tone: 'rgba(167,139,250,0.12)' },
  low:    { label: 'Low',    color: '#34d399', tone: 'rgba(52,211,153,0.12)' },
}

export const STATUS_META: Record<ProjectStatus, { label: string; color: string }> = {
  planejamento: { label: 'Em planejamento', color: '#fbbf24' },
  em_execucao:  { label: 'Em execução',     color: '#a78bfa' },
  pausado:      { label: 'Pausado',         color: '#71717a' },
  concluido:    { label: 'Concluído',       color: '#34d399' },
}
