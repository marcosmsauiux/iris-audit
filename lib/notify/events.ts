import type { Role } from '@/types/database'

export const NOTIFICATION_EVENTS = {
  audit_critical: {
    group: 'Auditoria',
    label: 'Novo erro crítico',
    description: 'Avisa quando uma auditoria encontra um erro crítico.',
    roles: ['admin'],
    defaultEnabled: true,
  },
  audit_weekly_completed: {
    group: 'Auditoria',
    label: 'Auditoria semanal concluída',
    description: 'Resumo quando a verificação automática terminar.',
    roles: ['admin'],
    defaultEnabled: true,
  },
  project_created: {
    group: 'Projetos',
    label: 'Projeto novo',
    description: 'Avisa quando um projeto é criado.',
    roles: ['admin', 'viewer'],
    defaultEnabled: true,
  },
  task_approval: {
    group: 'Projetos',
    label: 'Tarefa em aprovação',
    description: 'Avisa quando uma tarefa precisa ser revisada.',
    roles: ['admin', 'viewer'],
    defaultEnabled: true,
  },
  project_completed: {
    group: 'Projetos',
    label: 'Projeto concluído',
    description: 'Avisa quando um projeto é finalizado.',
    roles: ['admin', 'viewer'],
    defaultEnabled: true,
  },
  project_daily_summary: {
    group: 'Projetos',
    label: 'Resumo diário',
    description: 'Resumo opcional do andamento dos projetos.',
    roles: ['admin', 'viewer'],
    defaultEnabled: false,
  },
} as const satisfies Record<string, {
  group: 'Auditoria' | 'Projetos'
  label: string
  description: string
  roles: readonly Role[]
  defaultEnabled: boolean
}>

export type NotificationEventType = keyof typeof NOTIFICATION_EVENTS

export function eventsForRole(role: Role) {
  return Object.entries(NOTIFICATION_EVENTS)
    .filter(([, event]) => event.roles.includes(role as never))
    .map(([type, event]) => ({
      type: type as NotificationEventType,
      ...event,
    }))
}
