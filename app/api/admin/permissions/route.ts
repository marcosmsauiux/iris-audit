import { createClient, createAdminClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { PERMISSION_AREAS } from '@/lib/permissions'
import type { PermissionArea, PermissionMap } from '@/types/database'

export async function PATCH(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  }

  const { data: requester } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (requester?.role !== 'admin') {
    return NextResponse.json({ error: 'Acesso negado' }, { status: 403 })
  }

  const { userId, permissions, allowedWorkspaceIds } = await request.json()

  if (!userId || typeof userId !== 'string') {
    return NextResponse.json({ error: 'Campo obrigatório: userId' }, { status: 400 })
  }
  if (permissions == null || typeof permissions !== 'object') {
    return NextResponse.json({ error: 'Campo obrigatório: permissions' }, { status: 400 })
  }
  if (!Array.isArray(allowedWorkspaceIds)) {
    return NextResponse.json({ error: 'Campo obrigatório: allowedWorkspaceIds' }, { status: 400 })
  }

  const admin = createAdminClient()

  // Garante que o alvo existe e NÃO é admin (nunca alterar acesso de admin por aqui)
  const { data: target, error: targetError } = await admin
    .from('profiles')
    .select('id, role')
    .eq('id', userId)
    .single()

  if (targetError || !target) {
    return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 })
  }
  if (target.role === 'admin') {
    return NextResponse.json({ error: 'Admin tem acesso total — não é editável' }, { status: 400 })
  }

  // Sanitiza permissions para apenas as áreas conhecidas e valores booleanos
  const validAreas = new Set<PermissionArea>(PERMISSION_AREAS.map(a => a.key))
  const cleanPermissions: PermissionMap = {}
  for (const [key, value] of Object.entries(permissions)) {
    if (validAreas.has(key as PermissionArea)) {
      cleanPermissions[key as PermissionArea] = value === true
    }
  }

  const cleanWorkspaceIds = allowedWorkspaceIds.filter((id: unknown): id is string => typeof id === 'string')

  // NUNCA altera role por aqui — só permissions e allowed_workspace_ids
  const { data: updated, error: updateError } = await admin
    .from('profiles')
    .update({
      permissions: cleanPermissions,
      allowed_workspace_ids: cleanWorkspaceIds,
    })
    .eq('id', userId)
    .select('*')
    .single()

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true, profile: updated })
}
