/**
 * Controle de acesso.
 *
 * Esta lib decide o que cada pessoa enxerga no cliente e no servidor, e o RLS
 * no Supabase espelha as mesmas regras. Um erro aqui vaza projeto de um
 * workspace para quem não deveria ver, então os testes cobrem principalmente
 * as negativas: quem NÃO pode.
 */

import { describe, it, expect } from 'vitest'
import { isAdmin, can, allowedWorkspaceIds, scopeByWorkspace } from '@/lib/permissions'

const admin = { role: 'admin' as const, permissions: null, allowed_workspace_ids: null }
const viewer = {
  role: 'viewer' as const,
  permissions: { dashboard: true, sites: false },
  allowed_workspace_ids: ['w1'],
}

describe('isAdmin', () => {
  it('reconhece o admin e recusa o resto', () => {
    expect(isAdmin(admin)).toBe(true)
    expect(isAdmin(viewer)).toBe(false)
    expect(isAdmin(null)).toBe(false)
    expect(isAdmin(undefined)).toBe(false)
  })
})

describe('can', () => {
  it('libera tudo para o admin, sem consultar permissões', () => {
    expect(can(admin, 'dashboard')).toBe(true)
    expect(can(admin, 'projetos')).toBe(true)
  })

  it('exige permissão explícita para os demais', () => {
    expect(can(viewer, 'dashboard')).toBe(true)
    expect(can(viewer, 'sites')).toBe(false)
  })

  it('nega quando a área nunca foi liberada', () => {
    // Ausente não é o mesmo que true: o padrão é negar.
    expect(can(viewer, 'projetos')).toBe(false)
    expect(can({ role: 'viewer', permissions: null }, 'dashboard')).toBe(false)
  })

  it('nega sem perfil', () => {
    expect(can(null, 'dashboard')).toBe(false)
    expect(can(undefined, 'dashboard')).toBe(false)
  })
})

describe('allowedWorkspaceIds', () => {
  it('devolve null para o admin, que significa sem restrição', () => {
    expect(allowedWorkspaceIds(admin)).toBeNull()
  })

  it('devolve a lista do perfil para os demais', () => {
    expect(allowedWorkspaceIds(viewer)).toEqual(['w1'])
  })

  it('devolve lista vazia, não null, quando não há perfil', () => {
    // A diferença importa: null libera tudo, vazio não libera nada.
    expect(allowedWorkspaceIds(null)).toEqual([])
    expect(allowedWorkspaceIds({ role: 'viewer', allowed_workspace_ids: null })).toEqual([])
  })
})

describe('scopeByWorkspace', () => {
  const itens = [
    { id: 'a', workspace_id: 'w1' },
    { id: 'b', workspace_id: 'w2' },
    { id: 'c', workspace_id: null },
  ]

  it('não filtra nada para o admin', () => {
    expect(scopeByWorkspace(admin, itens)).toHaveLength(3)
  })

  it('devolve só os workspaces liberados', () => {
    expect(scopeByWorkspace(viewer, itens).map(i => i.id)).toEqual(['a'])
  })

  it('descarta item sem workspace para quem é escopado', () => {
    // Sem workspace não há como decidir, e o padrão é negar.
    const semEscopo = scopeByWorkspace({ role: 'viewer', allowed_workspace_ids: [] }, itens)
    expect(semEscopo).toEqual([])
  })

  it('não vaza nada sem perfil', () => {
    expect(scopeByWorkspace(null, itens)).toEqual([])
  })
})
