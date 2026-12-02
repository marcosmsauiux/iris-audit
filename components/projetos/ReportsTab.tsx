'use client'

import { useMemo, useState } from 'react'
import { AlertTriangle, Check, Clipboard, FileText, TrendingUp } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { isOverdue, shortDate } from '@/lib/projetos/format'
import type { Project, ProjectActivity, ProjectColumn, Task } from '@/types/projetos'

const MONO = 'Inter, sans-serif'

interface Props {
  project: Project
  columns: ProjectColumn[]
  tasks: Task[]
  activity: ProjectActivity[]
  progress: {
    progress: number
    tasksTotal: number
    tasksDone: number
    subtasksTotal: number
    subtasksDone: number
  }
}

export default function ReportsTab({ project, columns, tasks, activity, progress }: Props) {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7))
  const [copied, setCopied] = useState(false)

  const report = useMemo(() => buildReport(project, columns, tasks, activity, progress, month), [
    project,
    columns,
    tasks,
    activity,
    progress,
    month,
  ])

  async function copyReport() {
    await navigator.clipboard.writeText(report.text)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div className="pj-glass" style={{ padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <p style={{ fontFamily: MONO, fontSize: 10.5, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: 7 }}>
              Relatorio mensal
            </p>
            <h2 style={{ fontSize: 22, fontWeight: 850, color: 'var(--text-base)', lineHeight: 1.1 }}>
              Dados para validar esforco e impacto
            </h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <input
              type="month"
              value={month}
              onChange={e => setMonth(e.target.value)}
              className="pj-input"
              aria-label="Mes do relatorio"
              style={{ width: 164, padding: '9px 12px', fontSize: 13, fontWeight: 700 }}
            />
            <button
              type="button"
              onClick={copyReport}
              className="pj-tap"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 15px',
                borderRadius: 99,
                background: 'var(--accent)',
                border: '1.5px solid var(--pill-stroke-active)',
                color: 'var(--accent-contrast)',
                fontSize: 13,
                fontWeight: 800,
              }}
            >
              {copied ? <Check size={15} /> : <Clipboard size={15} />}
              {copied ? 'Copiado' : 'Copiar relatorio'}
            </button>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
        <ReportMetric icon={TrendingUp} value={`${progress.progress}%`} label="progresso atual" accent />
        <ReportMetric icon={Check} value={`${progress.tasksDone}/${progress.tasksTotal}`} label="tarefas finalizadas" />
        <ReportMetric icon={Check} value={`${progress.subtasksDone}/${progress.subtasksTotal}`} label="subtarefas concluidas" />
        <ReportMetric icon={FileText} value={String(report.monthActivity.length)} label="atividades no mes" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))', gap: 18 }}>
        <section className="pj-glass" style={{ padding: 20 }}>
          <SectionTitle title="Resumo pronto" />
          <textarea
            readOnly
            value={report.text}
            className="pj-input"
            style={{
              minHeight: 520,
              resize: 'vertical',
              fontFamily: MONO,
              fontSize: 12.5,
              lineHeight: 1.65,
              whiteSpace: 'pre-wrap',
            }}
          />
        </section>

        <aside style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
          <ReportList
            title="Entregas do mes"
            empty="Nenhuma tarefa finalizada neste mes."
            items={report.completedTasks.map(t => formatTaskLine(t))}
          />
          <ReportList
            title="Proximos passos"
            empty="Sem tarefas abertas."
            items={report.nextTasks.map(t => formatTaskLine(t))}
          />
          <ReportList
            title="Pontos de atencao"
            empty="Nenhum prazo vencido aberto."
            items={report.overdueTasks.map(t => formatTaskLine(t))}
            icon={<AlertTriangle size={15} />}
          />
        </aside>
      </div>
    </div>
  )
}

function ReportMetric({ icon: Icon, value, label, accent }: {
  icon: LucideIcon
  value: string
  label: string
  accent?: boolean
}) {
  return (
    <div className="project-metric-card" style={{ alignItems: 'flex-start', minHeight: 126 }}>
      <div style={{
        width: 32,
        height: 32,
        borderRadius: 10,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: accent ? 'var(--accent-soft)' : 'var(--bg-input)',
        border: accent ? '1px solid var(--accent-border)' : '1px solid var(--border)',
        color: accent ? 'var(--accent)' : 'var(--text-muted)',
        marginBottom: 14,
      }}>
        <Icon size={16} />
      </div>
      <p className="project-metric-value" style={{ color: accent ? 'var(--accent)' : 'var(--text-base)' }}>{value}</p>
      <p className="project-metric-label">{label}</p>
    </div>
  )
}

function SectionTitle({ title }: { title: string }) {
  return (
    <p style={{ fontFamily: MONO, fontSize: 10.5, fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 12 }}>
      {title}
    </p>
  )
}

function ReportList({ title, items, empty, icon }: { title: string; items: string[]; empty: string; icon?: ReactNode }) {
  return (
    <section className="pj-glass" style={{ padding: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10, color: 'var(--text-muted)' }}>
        {icon}
        <SectionTitle title={title} />
      </div>
      <div style={{ display: 'grid', gap: 8 }}>
        {items.length ? items.map((item, index) => (
          <div key={`${item}-${index}`} style={{
            padding: '9px 11px',
            borderRadius: 10,
            background: 'var(--bg-input)',
            border: '1px solid var(--border)',
            fontSize: 12.5,
            lineHeight: 1.45,
            color: 'var(--text-base)',
          }}>
            {item}
          </div>
        )) : (
          <p style={{ fontSize: 12.5, color: 'var(--text-faint)' }}>{empty}</p>
        )}
      </div>
    </section>
  )
}

function buildReport(
  project: Project,
  columns: ProjectColumn[],
  tasks: Task[],
  activity: ProjectActivity[],
  progress: Props['progress'],
  month: string,
) {
  const { start, end } = monthBounds(month)
  const finalColumn = columns.length ? columns.reduce((a, b) => (b.sort_order > a.sort_order ? b : a)) : null
  const monthActivity = activity.filter(a => inRange(a.created_at, start, end))
  const completedTasks = tasks
    .filter(t => isCompletedTask(t, finalColumn) && inRange(t.completed_at, start, end))
    .sort(sortByCompletedAt)
  const completedSubtasks = monthActivity.filter(a => a.type === 'subtask_done')
  const movedTasks = monthActivity.filter(a => a.type === 'task_moved')
  const createdTasks = tasks.filter(t => inRange(t.created_at, start, end))
  const openTasks = tasks.filter(t => !isCompletedTask(t, finalColumn))
  const overdueTasks = openTasks.filter(t => isOverdue(t.due_date)).sort(sortByDueDate).slice(0, 5)
  const nextTasks = openTasks.filter(t => !isOverdue(t.due_date)).sort(sortByDueDate).slice(0, 5)
  const period = monthLabel(month)

  const completedLines = completedTasks.map(t => `- ${formatTaskLine(t)}`).join('\n') || '- Nenhuma tarefa finalizada no periodo.'
  const nextLines = nextTasks.map(t => `- ${formatTaskLine(t)}`).join('\n') || '- Sem proximas tarefas abertas no momento.'
  const overdueLines = overdueTasks.map(t => `- ${formatTaskLine(t)}`).join('\n') || '- Nenhum prazo vencido aberto.'

  const text = [
    `Relatorio mensal - ${project.title}`,
    `Periodo: ${period}`,
    '',
    'Resumo executivo',
    project.objective || 'Projeto em andamento para reduzir complexidade operacional, organizar a execucao e transformar o briefing em entregas mensuraveis.',
    '',
    'Entregas do mes',
    completedLines,
    '',
    'Metricas principais',
    `- Progresso atual do projeto: ${progress.progress}%`,
    `- Tarefas finalizadas: ${progress.tasksDone}/${progress.tasksTotal}`,
    `- Subtarefas concluidas: ${progress.subtasksDone}/${progress.subtasksTotal}`,
    `- Atividades registradas no mes: ${monthActivity.length}`,
    `- Tarefas criadas no mes: ${createdTasks.length}`,
    `- Movimentacoes de tarefas no mes: ${movedTasks.length}`,
    `- Subtarefas concluidas no mes: ${completedSubtasks.length}`,
    '',
    'Impacto observado e esperado',
    project.expected_impact || 'O impacto esperado e reduzir retrabalho, facilitar manutencao e deixar o acompanhamento do projeto mais transparente.',
    '',
    'Comparativo antes e depois',
    `- Antes: ${project.state_current || 'Estrutura mais extensa, com cerca de 180 campos atuais para manter, revisar e validar.'}`,
    `- Depois esperado: ${project.state_desired || 'Estrutura mais enxuta, com cerca de 40 campos/estruturas centrais, reduzindo pontos de manutencao e aumentando previsibilidade.'}`,
    '- Ganho pratico: menos campos repetidos, briefing mais completo, menor chance de erro na configuracao e mais velocidade para evoluir novos tours sem recriar logica.',
    '',
    'Proximos passos',
    nextLines,
    '',
    'Pontos de atencao',
    overdueLines,
  ].join('\n')

  return {
    text,
    completedTasks,
    completedSubtasks,
    createdTasks,
    movedTasks,
    monthActivity,
    nextTasks,
    overdueTasks,
  }
}

function monthBounds(value: string) {
  const [year, month] = value.split('-').map(Number)
  const start = new Date(year, month - 1, 1)
  const end = new Date(year, month, 1)
  return { start, end }
}

function monthLabel(value: string) {
  const [year, month] = value.split('-').map(Number)
  return new Date(year, month - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
}

function inRange(iso: string | null | undefined, start: Date, end: Date) {
  if (!iso) return false
  const value = new Date(iso)
  return value >= start && value < end
}

function isCompletedTask(task: Task, finalColumn: ProjectColumn | null) {
  return Boolean(task.completed_at) || Boolean(finalColumn && task.column_id === finalColumn.id)
}

function sortByCompletedAt(a: Task, b: Task) {
  return new Date(b.completed_at ?? b.created_at).getTime() - new Date(a.completed_at ?? a.created_at).getTime()
}

function sortByDueDate(a: Task, b: Task) {
  if (!a.due_date && !b.due_date) return a.sort_order - b.sort_order
  if (!a.due_date) return 1
  if (!b.due_date) return -1
  return new Date(a.due_date).getTime() - new Date(b.due_date).getTime()
}

function formatTaskLine(task: Task) {
  const progress = task.subtasksTotal ? ` - ${task.subtasksDone ?? 0}/${task.subtasksTotal} subtarefas` : ''
  const due = task.due_date ? ` - prazo ${shortDate(task.due_date)}` : ''
  return `${task.title}${progress}${due}`
}
