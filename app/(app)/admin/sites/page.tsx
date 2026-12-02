import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import AdminSitesClient from './AdminSitesClient'

export default async function AdminSitesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile  } = await supabase.from('profiles').select('role').eq('id', user!.id).single()

  if (profile?.role !== 'admin') redirect('/')

  const { data: sites } = await supabase.from('sites').select('*').order('name')

  return <AdminSitesClient sites={sites ?? []} />
}
