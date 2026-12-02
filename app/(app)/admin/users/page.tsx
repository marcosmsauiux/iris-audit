import { createClient, createAdminClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import AdminUsersClient, { type AdminProfile, type WorkspaceOption } from './AdminUsersClient'
import type { PermissionMap } from '@/types/database'

export default async function AdminUsersPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') redirect('/dashboard')

  const [{ data: profiles }, { data: workspaces }] = await Promise.all([
    supabase.from('profiles').select('*').order('created_at'),
    supabase.from('workspaces').select('id, name, color').order('sort_order'),
  ])

  let enriched: AdminProfile[] = []
  let adminError: string | null = null

  const mapProfile = (p: {
    id: string
    name: string | null
    role: string
    permissions: PermissionMap | null
    allowed_workspace_ids: string[] | null
  }, email: string | null): AdminProfile => ({
    id: p.id,
    name: p.name,
    role: p.role,
    email,
    permissions: p.permissions ?? {},
    allowed_workspace_ids: p.allowed_workspace_ids ?? [],
  })

  try {
    const admin = createAdminClient()
    const { data: authData, error: authErr } = await admin.auth.admin.listUsers()
    if (authErr) throw new Error(authErr.message)

    const emailMap = Object.fromEntries((authData.users ?? []).map(u => [u.id, u.email ?? null]))
    enriched = (profiles ?? []).map(p => mapProfile(p, emailMap[p.id] ?? null))
  } catch (err) {
    adminError = err instanceof Error ? err.message : 'Erro ao carregar emails dos usuários'
    enriched = (profiles ?? []).map(p => mapProfile(p, null))
  }

  return (
    <AdminUsersClient
      profiles={enriched}
      workspaces={(workspaces ?? []) as WorkspaceOption[]}
      adminError={adminError}
    />
  )
}
