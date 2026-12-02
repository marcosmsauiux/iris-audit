'use client'

import { useState } from 'react'
import { Mail, User, Shield, Eye, Send, AlertTriangle, CheckCircle2, Crown, Lock, Save, Loader2 } from 'lucide-react'
import { PERMISSION_AREAS } from '@/lib/permissions'
import type { PermissionArea, PermissionMap } from '@/types/database'

export interface AdminProfile {
  id: string
  name: string | null
  role: string
  email?: string | null
  permissions: PermissionMap
  allowed_workspace_ids: string[]
}

export interface WorkspaceOption {
  id: string
  name: string
  color: string
}

const MONO = 'Inter, sans-serif'

const ROLES = [
  {
    value: 'viewer' as const,
    label: 'Viewer',
    icon: Eye,
    desc: 'Somente leitura. Acesso liberado por área.',
  },
  {
    value: 'admin' as const,
    label: 'Admin',
    icon: Shield,
    desc: 'Acesso total. Gerencia tudo no sistema.',
  },
]

export default function AdminUsersClient({
  profiles,
  workspaces,
  adminError,
}: {
  profiles: AdminProfile[]
  workspaces: WorkspaceOption[]
  adminError?: string | null
}) {
  const [email, setEmail]     = useState('')
  const [name, setName]       = useState('')
  const [role, setRole]       = useState<'viewer' | 'admin'>('viewer')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError]     = useState('')

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setError(''); setSuccess('')
    const res  = await fetch('/api/admin/invite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, name, role }),
    })
    const data = await res.json()
    setLoading(false)
    if (!res.ok) { setError(data.error ?? 'Erro ao convidar usuário') }
    else { setSuccess(`Convite enviado para ${email}`); setEmail(''); setName(''); setRole('viewer') }
  }

  const selectedRole = ROLES.find(r => r.value === role)!
  const SelectedIcon = selectedRole.icon

  return (
    <div className="iris-admin">

      {/* Header */}
      <div className="mb-8">
        <p className="font-sans text-xs font-semibold tracking-widest uppercase mb-1" style={{ color: 'var(--accent)', fontFamily: MONO }}>
          Administração
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold" style={{ color: 'var(--text-base)' }}>
          Usuários
        </h1>
        <p className="font-sans text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
          Convide pessoas e gerencie os acessos ao Iris.
        </p>
      </div>

      {/* API warning */}
      {adminError && (
        <div className="flex items-start gap-3 px-4 py-3 rounded-2xl mb-6"
          style={{ background: 'rgba(251,113,133,0.08)', border: '1px solid rgba(251,113,133,0.25)' }}>
          <AlertTriangle size={15} className="shrink-0 mt-0.5" style={{ color: 'var(--critical)' }} />
          <p className="font-sans text-xs" style={{ color: 'var(--critical)' }}>Admin API: {adminError}</p>
        </div>
      )}

      {/* Invite form */}
      <div className="rounded-3xl p-6 sm:p-7 mb-8"
        style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: '0 4px 24px rgba(0,0,0,0.25)' }}>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 icon-bounce"
            style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
            <Send size={16} strokeWidth={2} />
          </div>
          <div>
            <p className="text-sm font-semibold" style={{ color: 'var(--text-base)' }}>Convidar novo usuário</p>
            <p className="font-sans text-xs" style={{ color: 'var(--text-faint)' }}>O usuário recebe um Magic Link por email</p>
          </div>
        </div>

        <form onSubmit={handleInvite} className="flex flex-col gap-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Nome */}
            <div className="flex flex-col gap-2">
              <label className="font-sans flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                <User size={11} strokeWidth={2.5} />
                Nome
              </label>
              <input
                type="text" value={name} onChange={e => setName(e.target.value)}
                placeholder="Ex: Ana Souza" required
                className="w-full px-4 py-3 rounded-2xl text-sm outline-none"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-base)' }}
              />
            </div>

            {/* Email */}
            <div className="flex flex-col gap-2">
              <label className="font-sans flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                <Mail size={11} strokeWidth={2.5} />
                Email
              </label>
              <input
                type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="email@empresa.com" required
                className="w-full px-4 py-3 rounded-2xl text-sm outline-none"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-base)', fontFamily: MONO, fontSize: 13 }}
              />
            </div>
          </div>

          {/* Role */}
          <div className="flex flex-col gap-2">
            <label className="font-sans flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              <Shield size={11} strokeWidth={2.5} />
              Tipo de acesso
            </label>
            <div className="grid grid-cols-2 gap-3">
              {ROLES.map(r => {
                const Icon    = r.icon
                const active  = role === r.value
                return (
                  <button
                    key={r.value} type="button" onClick={() => setRole(r.value)}
                    className="flex flex-col items-start gap-2 p-4 rounded-2xl text-left transition-all btn-lift"
                    style={{
                      background: active ? 'var(--accent-soft)' : 'var(--bg-input)',
                      border: `1.5px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                      cursor: 'pointer',
                      boxShadow: active ? '0 0 20px -6px var(--accent-glow)' : 'none',
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <Icon size={14} strokeWidth={2} style={{ color: active ? 'var(--accent)' : 'var(--text-faint)' }} />
                      <span className="font-sans text-xs font-bold" style={{ color: active ? 'var(--accent)' : 'var(--text-muted)', fontFamily: MONO }}>
                        {r.label}
                      </span>
                      {active && (
                        <span className="ml-auto w-4 h-4 rounded-full flex items-center justify-center"
                          style={{ background: 'var(--accent)' }}>
                          <CheckCircle2 size={10} color="var(--accent-contrast)" strokeWidth={3} />
                        </span>
                      )}
                    </div>
                    <p className="font-sans text-xs leading-snug" style={{ color: 'var(--text-faint)' }}>{r.desc}</p>
                  </button>
                )
              })}
            </div>
          </div>

          {error   && <p className="font-sans text-xs px-4 py-3 rounded-2xl" style={{ color: 'var(--critical)', background: 'rgba(251,113,133,0.08)', border: '1px solid rgba(251,113,133,0.2)' }}>{error}</p>}
          {success && <p className="font-sans text-xs px-4 py-3 rounded-2xl flex items-center gap-2" style={{ color: 'var(--accent)', background: 'var(--accent-soft)', border: '1px solid var(--accent-border)' }}>
            <CheckCircle2 size={13} /> {success}
          </p>}

          <button
            type="submit" disabled={loading || !email || !name}
            className="flex items-center justify-center gap-2 py-3 rounded-full text-sm font-semibold btn-lift icon-rise"
            style={{
              background: loading || !email || !name
                ? 'var(--accent-soft)'
                : 'linear-gradient(135deg, var(--accent), var(--accent-strong))',
              color: 'var(--accent-contrast)',
              border: 'none',
              boxShadow: loading || !email || !name ? 'none' : '0 0 28px -6px var(--accent-glow)',
              cursor: loading ? 'wait' : !email || !name ? 'not-allowed' : 'pointer',
              opacity: !email || !name ? 0.6 : 1,
            }}
          >
            <SelectedIcon size={14} strokeWidth={2} />
            {loading ? 'Enviando convite...' : 'Enviar convite por email'}
          </button>
        </form>
      </div>

      {/* Users list */}
      {profiles.length > 0 && (
        <div>
          <p className="font-sans text-xs font-semibold tracking-widest uppercase mb-4" style={{ color: 'var(--text-faint)', fontFamily: MONO }}>
            {profiles.length} {profiles.length === 1 ? 'usuário' : 'usuários'}
          </p>
          <div className="flex flex-col gap-3">
            {profiles.map(p => (
              <UserRow key={p.id} profile={p} workspaces={workspaces} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function UserRow({ profile, workspaces }: { profile: AdminProfile; workspaces: WorkspaceOption[] }) {
  const isAdmin = profile.role === 'admin'
  const initial = (profile.name ?? '?')[0].toUpperCase()

  const [perms, setPerms] = useState<PermissionMap>(profile.permissions ?? {})
  const [wsIds, setWsIds] = useState<string[]>(profile.allowed_workspace_ids ?? [])
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState('')

  const projetosOn = perms.projetos === true

  function toggleArea(area: PermissionArea) {
    setSaved(false); setSaveError('')
    setPerms(prev => ({ ...prev, [area]: !prev[area] }))
  }

  function toggleWorkspace(id: string) {
    setSaved(false); setSaveError('')
    setWsIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))
  }

  async function handleSave() {
    setSaving(true); setSaved(false); setSaveError('')
    const res = await fetch('/api/admin/permissions', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: profile.id,
        permissions: perms,
        allowedWorkspaceIds: wsIds,
      }),
    })
    const data = await res.json().catch(() => ({}))
    setSaving(false)
    if (!res.ok) { setSaveError(data.error ?? 'Erro ao salvar acesso') }
    else { setSaved(true) }
  }

  return (
    <div className="rounded-3xl"
      style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: '0 2px 12px rgba(0,0,0,0.2)' }}>

      {/* Row header */}
      <div className="flex items-center gap-4 px-5 py-4">
        {/* Avatar */}
        <div className="w-11 h-11 rounded-full flex items-center justify-center text-base font-semibold shrink-0"
          style={{ background: 'var(--accent-soft)', color: 'var(--accent)', border: '1.5px solid var(--accent-border)', boxShadow: '0 0 16px -4px var(--accent-glow)' }}>
          {initial}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold" style={{ color: 'var(--text-base)' }}>
              {profile.name ?? 'Sem nome'}
            </p>
            {isAdmin && <Crown size={12} strokeWidth={2} style={{ color: 'var(--accent)' }} />}
          </div>
          <p className="font-sans text-xs truncate mt-0.5" style={{ color: 'var(--text-faint)', fontFamily: MONO, fontSize: 11 }}>
            {profile.email ?? profile.id}
          </p>
        </div>

        {/* Badge */}
        <span className="font-sans flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full shrink-0"
          style={{ color: 'var(--accent)', background: 'var(--accent-soft)', border: '1px solid var(--accent-border)', fontFamily: MONO }}>
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--accent)', boxShadow: '0 0 6px var(--accent)' }} />
          {profile.role}
        </span>
      </div>

      {/* Access panel */}
      <div className="px-5 pb-5 pt-1 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
        {isAdmin ? (
          <div className="flex items-center gap-2 pt-4">
            <Shield size={13} style={{ color: 'var(--accent)' }} />
            <p className="font-sans text-xs" style={{ color: 'var(--text-muted)' }}>
              Acesso total — administrador vê e edita tudo.
            </p>
          </div>
        ) : (
          <div className="pt-4 flex flex-col gap-4">
            <p className="font-sans text-xs font-semibold tracking-widest uppercase" style={{ color: 'var(--text-faint)', fontFamily: MONO }}>
              Acesso
            </p>

            {/* Area toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PERMISSION_AREAS.map(area => {
                const on = perms[area.key] === true
                return (
                  <button
                    key={area.key} type="button" onClick={() => toggleArea(area.key)}
                    className="flex items-center gap-3 px-3.5 py-3 rounded-2xl text-left transition-all"
                    style={{
                      background: on ? 'var(--accent-soft)' : 'var(--bg-input)',
                      border: `1px solid ${on ? 'var(--accent-border)' : 'var(--border)'}`,
                      cursor: 'pointer',
                    }}
                  >
                    {/* Switch */}
                    <span className="relative shrink-0 rounded-full transition-all" style={{
                      width: 34, height: 20,
                      background: on ? 'var(--accent)' : 'var(--border)',
                    }}>
                      <span className="absolute top-0.5 rounded-full transition-all" style={{
                        width: 16, height: 16,
                        background: 'var(--text-base)',
                        left: on ? 16 : 2,
                      }} />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-sans text-xs font-semibold" style={{ color: on ? 'var(--accent)' : 'var(--text-muted)' }}>
                        {area.label}
                      </span>
                      <span className="block font-sans leading-snug mt-0.5" style={{ color: 'var(--text-faint)', fontSize: 10.5 }}>
                        {area.description}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Workspace multiselect (only relevant if Projetos is on) */}
            <div className="flex flex-col gap-2" style={{ opacity: projetosOn ? 1 : 0.5 }}>
              <p className="font-sans text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                Workspaces visíveis em Projetos
              </p>
              {workspaces.length === 0 ? (
                <p className="font-sans text-xs" style={{ color: 'var(--text-faint)' }}>Nenhum workspace cadastrado.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {workspaces.map(ws => {
                    const on = wsIds.includes(ws.id)
                    return (
                      <button
                        key={ws.id} type="button"
                        onClick={() => projetosOn && toggleWorkspace(ws.id)}
                        disabled={!projetosOn}
                        className="flex items-center gap-2 px-3 py-1.5 rounded-full font-sans text-xs font-semibold transition-all"
                        style={{
                          background: on ? `${ws.color}20` : 'var(--bg-input)',
                          border: `1px solid ${on ? ws.color : 'var(--border)'}`,
                          color: on ? ws.color : 'var(--text-muted)',
                          cursor: projetosOn ? 'pointer' : 'not-allowed',
                          boxShadow: on ? `0 0 14px -6px ${ws.color}` : 'none',
                        }}
                      >
                        <span className="w-2 h-2 rounded-full" style={{ background: ws.color, boxShadow: on ? `0 0 6px ${ws.color}` : 'none' }} />
                        {ws.name}
                        {on && <CheckCircle2 size={12} />}
                      </button>
                    )
                  })}
                </div>
              )}
              {!projetosOn && (
                <p className="font-sans flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-faint)' }}>
                  <Lock size={11} /> Libere &quot;Projetos&quot; para escolher workspaces.
                </p>
              )}
            </div>

            {/* Save + feedback */}
            <div className="flex items-center gap-3 flex-wrap">
              <button
                type="button" onClick={handleSave} disabled={saving}
                className="flex items-center gap-2 px-5 py-2.5 rounded-full font-sans text-xs font-semibold btn-lift"
                style={{
                  background: saving ? 'var(--accent-soft)' : 'linear-gradient(135deg, var(--accent), var(--accent-strong))',
                  color: 'var(--accent-contrast)',
                  border: 'none',
                  cursor: saving ? 'wait' : 'pointer',
                  boxShadow: saving ? 'none' : '0 0 20px -8px var(--accent-glow)',
                }}
              >
                {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                {saving ? 'Salvando...' : 'Salvar acesso'}
              </button>
              {saved && (
                <span className="flex items-center gap-1.5 font-sans text-xs font-semibold" style={{ color: 'var(--low)' }}>
                  <CheckCircle2 size={13} /> Acesso salvo
                </span>
              )}
              {saveError && (
                <span className="flex items-center gap-1.5 font-sans text-xs font-semibold" style={{ color: 'var(--critical)' }}>
                  <AlertTriangle size={13} /> {saveError}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
