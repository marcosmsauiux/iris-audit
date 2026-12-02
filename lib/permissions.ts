import type { Profile, PermissionArea } from '@/types/database'

/**
 * Controle de acesso granular do Iris.
 *
 * Regra: admin sempre tem acesso total. Para os demais, o acesso a cada área
 * é liberado individualmente pelo admin na aba Usuários (profiles.permissions),
 * e os Projetos ainda são escopados pelos workspaces permitidos
 * (profiles.allowed_workspace_ids).
 *
 * Esta lib é a fonte de verdade no client/server. O RLS no Supabase espelha
 * estas regras para travar também o acesso via API direta.
 */

export const PERMISSION_AREAS: { key: PermissionArea; label: string; description: string }[] = [
  { key: 'dashboard', label: 'Início',        description: 'Ver a central com métricas de auditoria e trabalho' },
  { key: 'sites',     label: 'Sites',         description: 'Ver detalhes dos sites e resultados de auditoria' },
  { key: 'kanban',    label: 'Erros abertos', description: 'Ver o quadro de erros das auditorias (somente leitura)' },
  { key: 'projetos',  label: 'Projetos',      description: 'Ver projetos internos — escopados pelos workspaces liberados' },
  { key: 'tarefas',   label: 'Minhas tarefas', description: 'Ver as tarefas atribuídas' },
]

export function isAdmin(profile: Pick<Profile, 'role'> | null | undefined): boolean {
  return profile?.role === 'admin'
}

/** O usuário pode acessar a área? Admin sempre pode. */
export function can(
  profile: Pick<Profile, 'role' | 'permissions'> | null | undefined,
  area: PermissionArea,
): boolean {
  if (!profile) return false
  if (profile.role === 'admin') return true
  return profile.permissions?.[area] === true
}

/** IDs de workspaces que o usuário pode ver em Projetos. Admin = null (todos). */
export function allowedWorkspaceIds(
  profile: Pick<Profile, 'role' | 'allowed_workspace_ids'> | null | undefined,
): string[] | null {
  if (!profile) return []
  if (profile.role === 'admin') return null // null = sem restrição
  return profile.allowed_workspace_ids ?? []
}

/** Filtra uma lista de itens que tenham workspace_id conforme o escopo do usuário. */
export function scopeByWorkspace<T extends { workspace_id?: string | null }>(
  profile: Pick<Profile, 'role' | 'allowed_workspace_ids'> | null | undefined,
  items: T[],
): T[] {
  const allowed = allowedWorkspaceIds(profile)
  if (allowed === null) return items
  const set = new Set(allowed)
  return items.filter(i => i.workspace_id != null && set.has(i.workspace_id))
}
