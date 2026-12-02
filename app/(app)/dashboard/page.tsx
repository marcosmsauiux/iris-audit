import { createClient } from '@/lib/supabase/server'
import DashboardClient from '@/components/dashboard/DashboardClient'
import { can } from '@/lib/permissions'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase
    .from('profiles').select('*').eq('id', user!.id).single()

  const canAudit = can(profile, 'dashboard') || can(profile, 'kanban') || can(profile, 'sites')
  const canWork  = can(profile, 'projetos')

  // Auditoria — só busca se o usuário pode ver algo de auditoria
  const [{ data: sites }, { data: issues }, { data: audits }] = canAudit
    ? await Promise.all([
        supabase.from('sites').select('*').eq('active', true).order('name'),
        supabase.from('issues')
          .select('*, site:sites(id,name,short,color)')
          .order('detected_at', { ascending: false }).limit(200),
        supabase.from('audits')
          .select('*, site:sites(id,name,short,color)')
          .order('started_at', { ascending: false }).limit(20),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }]

  // Trabalho — RLS já escopa por workspace permitido; só busca se pode ver projetos
  const [{ data: projects }, { data: tasks }, { data: workspaces }] = canWork
    ? await Promise.all([
        supabase.from('projects')
          .select('id, title, status, priority, workspace_id, last_activity_at')
          .order('last_activity_at', { ascending: false }),
        supabase.from('tasks').select('id, project_id, due_date, completed_at'),
        supabase.from('workspaces').select('id, name, color'),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }]

  // Página dinâmica: o instante da requisição é lido aqui, no servidor, e desce
  // como prop. Assim o componente de cliente não lê o relógio durante o render,
  // e a saída dele é determinística dadas as props.
  //
  // A regra de pureza do React não distingue Server Component de cliente. Aqui
  // isto roda uma vez por requisição, no servidor, que é exatamente o lugar
  // certo para ler o relógio, então a exceção é deliberada.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now()

  return (
    <DashboardClient
      profile={profile}
      sites={sites ?? []}
      issues={issues ?? []}
      audits={audits ?? []}
      projects={projects ?? []}
      tasks={tasks ?? []}
      workspaces={workspaces ?? []}
      now={now}
      canAudit={canAudit}
      canWork={canWork}
    />
  )
}
