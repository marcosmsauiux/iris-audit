import type { Task, ProjectColumn } from '@/types/projetos'

/**
 * Calcula o progresso de um projeto (0-100).
 * Regra da spec (Casos Extremos):
 *  1. subtarefas concluídas / total de subtarefas do projeto
 *  2. se não há subtarefas → tarefas na coluna final / total de tarefas
 *  3. se não há tarefas → 0
 * Nunca divide por zero.
 */
export function computeProgress(
  tasks: Task[],
  columns: ProjectColumn[],
): {
  progress: number
  tasksTotal: number
  tasksDone: number
  subtasksTotal: number
  subtasksDone: number
} {
  const subtasksTotal = tasks.reduce((n, t) => n + (t.subtasksTotal ?? t.subtasks?.length ?? 0), 0)
  const subtasksDone = tasks.reduce(
    (n, t) => n + (t.subtasksDone ?? t.subtasks?.filter(s => s.done).length ?? 0),
    0,
  )

  // Coluna final = maior sort_order
  const finalColumn = columns.length
    ? columns.reduce((a, b) => (b.sort_order > a.sort_order ? b : a))
    : null
  const tasksTotal = tasks.length
  const tasksDone = finalColumn ? tasks.filter(t => t.column_id === finalColumn.id).length : 0

  let progress = 0
  if (subtasksTotal > 0) {
    progress = Math.round((subtasksDone / subtasksTotal) * 100)
  } else if (tasksTotal > 0) {
    progress = Math.round((tasksDone / tasksTotal) * 100)
  }

  return { progress, tasksTotal, tasksDone, subtasksTotal, subtasksDone }
}
