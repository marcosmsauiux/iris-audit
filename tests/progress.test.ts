/**
 * Progresso de um projeto.
 *
 * A regra tem precedência: subtarefas mandam; sem subtarefas conta tarefa na
 * coluna final; sem tarefa é zero. O ponto delicado é nunca dividir por zero,
 * então os casos vazios têm teste próprio.
 */

import { describe, it, expect } from 'vitest'
import { computeProgress } from '@/lib/projetos/progress'

const colunas = [
  { id: 'c1', sort_order: 0 },
  { id: 'c2', sort_order: 1 },
  { id: 'c3', sort_order: 2 },
] as never[]

const tarefa = (id: string, column_id: string, extra = {}) =>
  ({ id, column_id, ...extra }) as never

describe('computeProgress', () => {
  it('devolve zero sem tarefa e sem coluna, sem dividir por zero', () => {
    expect(computeProgress([], [])).toEqual({
      progress: 0, tasksTotal: 0, tasksDone: 0, subtasksTotal: 0, subtasksDone: 0,
    })
  })

  it('conta pela coluna final quando não há subtarefa', () => {
    const r = computeProgress([tarefa('t1', 'c3'), tarefa('t2', 'c1')], colunas)
    expect(r.tasksTotal).toBe(2)
    expect(r.tasksDone).toBe(1)
    expect(r.progress).toBe(50)
  })

  it('a coluna final é a de maior sort_order, não a última da lista', () => {
    const foraDeOrdem = [
      { id: 'c3', sort_order: 2 },
      { id: 'c1', sort_order: 0 },
    ] as never[]
    const r = computeProgress([tarefa('t1', 'c3')], foraDeOrdem)
    expect(r.progress).toBe(100)
  })

  it('subtarefa tem precedência sobre coluna', () => {
    // Mesmo com a tarefa fora da coluna final, o que vale é a subtarefa.
    const r = computeProgress(
      [tarefa('t1', 'c1', { subtasksTotal: 4, subtasksDone: 3 })],
      colunas,
    )
    expect(r.subtasksTotal).toBe(4)
    expect(r.subtasksDone).toBe(3)
    expect(r.progress).toBe(75)
  })

  it('aceita a subtarefa embutida quando não vem o contador', () => {
    const r = computeProgress(
      [tarefa('t1', 'c1', { subtasks: [{ done: true }, { done: false }] })],
      colunas,
    )
    expect(r.subtasksTotal).toBe(2)
    expect(r.progress).toBe(50)
  })

  it('arredonda em vez de truncar', () => {
    const r = computeProgress(
      [tarefa('t1', 'c1', { subtasksTotal: 3, subtasksDone: 2 })],
      colunas,
    )
    expect(r.progress).toBe(67)
  })

  it('devolve zero quando há tarefa mas nenhuma coluna', () => {
    const r = computeProgress([tarefa('t1', 'c1')], [])
    expect(r.tasksTotal).toBe(1)
    expect(r.tasksDone).toBe(0)
    expect(r.progress).toBe(0)
  })
})
