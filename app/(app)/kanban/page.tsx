import { createClient } from '@/lib/supabase/server'
import KanbanClient from '@/components/kanban/KanbanClient'

export default async function KanbanPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: profile } = await supabase
    .from('profiles').select('*').eq('id', user!.id).single()

  const { data: sites } = await supabase
    .from('sites').select('*').eq('active', true).order('name')

  const { data: issues } = await supabase
    .from('issues')
    .select('*, site:sites(id,name,short,color)')
    .order('created_at', { ascending: false })

  return (
    <KanbanClient
      profile={profile}
      sites={sites ?? []}
      issues={issues ?? []}
    />
  )
}
