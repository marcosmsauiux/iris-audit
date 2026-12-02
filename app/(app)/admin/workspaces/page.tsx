import { createClient } from '@/lib/supabase/server'
import WorkspacesClient from '@/components/projetos/WorkspacesClient'
import type { Workspace } from '@/types/projetos'

export const dynamic = 'force-dynamic'

export default async function WorkspacesAdminPage() {
  const supabase = await createClient()
  const { data: workspaces } = await supabase.from('workspaces').select('*').order('sort_order')
  const { data: projects } = await supabase.from('projects').select('workspace_id')

  const counts: Record<string, number> = {}
  for (const p of projects ?? []) {
    if (p.workspace_id) counts[p.workspace_id] = (counts[p.workspace_id] ?? 0) + 1
  }

  return <WorkspacesClient initial={(workspaces ?? []) as Workspace[]} counts={counts} />
}
