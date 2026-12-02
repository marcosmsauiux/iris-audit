'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import type { Site } from '@/types/database'
import {
  Plus, Link2, ExternalLink, Power, PowerOff,
  Globe, Palette, Type, Hash,
} from 'lucide-react'

interface Props { sites: Site[] }

const EMPTY_FORM = { name: '', short: '', url: '', color: '#a78bfa' }
const MONO = 'Inter, sans-serif'
const PRESET_COLORS = ['#a78bfa', '#f472b6', '#fb923c', '#22d3ee', '#34d399', '#fbbf24']

function Field({ label, icon: Icon, children }: { label: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <label className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
        <Icon size={11} strokeWidth={2.5} />
        {label}
      </label>
      {children}
    </div>
  )
}

const inputCls = "w-full px-4 py-3 rounded-2xl text-sm outline-none transition-all"
const inputStyle = {
  background: 'var(--bg-input)',
  border: '1px solid var(--border)',
  color: 'var(--text-base)',
}

export default function AdminSitesClient({ sites: initial }: Props) {
  const [sites, setSites]     = useState<Site[]>(initial)
  const [form, setForm]       = useState(EMPTY_FORM)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState<string | null>(null)
  const supabase = createClient()
  const router   = useRouter()

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setError(null)
    const { data, error: err } = await supabase
      .from('sites').insert({ ...form, active: true }).select().single()
    setLoading(false)
    if (err) { setError('Erro ao adicionar site. Tente novamente.'); return }
    if (data) router.push(`/sites/${data.id}?tab=urls`)
  }

  async function toggleActive(site: Site) {
    await supabase.from('sites').update({ active: !site.active }).eq('id', site.id)
    setSites(prev => prev.map(s => s.id === site.id ? { ...s, active: !s.active } : s))
  }

  return (
    <div className="iris-admin">

      {/* Page header */}
      <div className="mb-8">
        <p className="text-xs font-semibold tracking-widest uppercase mb-1" style={{ color: 'var(--violet-primary)', fontFamily: MONO }}>
          Administração
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold" style={{ color: 'var(--text-base)' }}>
          Gerenciar Sites
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
          Cadastre e configure os sites monitorados pelo Iris.
        </p>
      </div>

      {/* Add form */}
      <div
        className="rounded-3xl p-6 sm:p-7 mb-8"
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          boxShadow: '0 4px 24px rgba(5,6,5,0.06)',
        }}
      >
        <div className="flex items-center gap-2 mb-5">
          <div
            className="w-8 h-8 rounded-2xl flex items-center justify-center shrink-0"
            style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            <Plus size={16} strokeWidth={2.5} />
          </div>
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text-base)' }}>Novo site</h2>
        </div>

        <form onSubmit={handleCreate} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Nome do site" icon={Type}>
              <input
                value={form.name}
                onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                placeholder="Site Alfa"
                required
                className={inputCls}
                style={inputStyle}
              />
            </Field>
            <Field label="Abreviação" icon={Hash}>
              <input
                value={form.short}
                onChange={e => setForm(p => ({ ...p, short: e.target.value }))}
                placeholder="ZCH"
                required
                maxLength={4}
                className={inputCls}
                style={{ ...inputStyle, fontFamily: MONO, letterSpacing: '0.12em' }}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="URL principal" icon={Globe}>
              <input
                value={form.url}
                onChange={e => setForm(p => ({ ...p, url: e.target.value }))}
                placeholder="https://alfa.example.com"
                required
                type="url"
                className={inputCls}
                style={{ ...inputStyle, fontFamily: MONO, fontSize: 12 }}
              />
            </Field>

            <Field label="Cor de identidade" icon={Palette}>
              {/* Color swatch */}
              <div className="relative">
                <div
                  className="flex items-center gap-3 px-4 py-3 rounded-2xl cursor-pointer"
                  style={{ background: 'var(--bg-input)', border: '1px solid var(--border)' }}
                >
                  <div
                    className="w-5 h-5 rounded-full shrink-0"
                    style={{ background: form.color, boxShadow: `0 0 12px ${form.color}90` }}
                  />
                  <span className="text-sm flex-1" style={{ color: 'var(--text-base)', fontFamily: MONO, fontSize: 12 }}>
                    {form.color.toUpperCase()}
                  </span>
                  <span className="text-xs" style={{ color: 'var(--text-faint)' }}>▾</span>
                  <input
                    type="color"
                    value={form.color}
                    onChange={e => setForm(p => ({ ...p, color: e.target.value }))}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    style={{ border: 'none' }}
                  />
                </div>
                <div className="flex gap-2 mt-2">
                  {PRESET_COLORS.map(c => (
                    <button
                      key={c} type="button"
                      onClick={() => setForm(p => ({ ...p, color: c }))}
                      className="w-6 h-6 rounded-full transition-all"
                      style={{
                        background: c,
                        boxShadow: form.color === c ? `0 0 0 2px var(--bg-base), 0 0 0 4px ${c}` : 'none',
                        transform: form.color === c ? 'scale(1.15)' : 'scale(1)',
                      }}
                    />
                  ))}
                </div>
              </div>
            </Field>
          </div>

          {error && (
            <p className="text-xs px-4 py-3 rounded-2xl" style={{ color: 'var(--critical)', background: 'rgba(251,113,133,0.08)', border: '1px solid rgba(251,113,133,0.2)' }}>
              {error}
            </p>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-semibold transition-all"
              style={{
                background: loading ? 'var(--accent-soft)' : 'var(--accent)',
                color: 'var(--accent-contrast)',
                border: 'none',
                boxShadow: loading ? 'none' : '0 0 24px -4px var(--accent-glow)',
                cursor: loading ? 'not-allowed' : 'pointer',
              }}
            >
              <Plus size={15} strokeWidth={2.5} />
              {loading ? 'Adicionando...' : 'Adicionar site'}
            </button>
          </div>
        </form>
      </div>

      {/* Sites list */}
      <div>
        <p className="text-xs font-semibold tracking-widest uppercase mb-4" style={{ color: 'var(--text-faint)', fontFamily: MONO }}>
          {sites.length} {sites.length === 1 ? 'site cadastrado' : 'sites cadastrados'}
        </p>

        {sites.length === 0 ? (
          <div
            className="rounded-3xl p-12 text-center"
            style={{ background: 'var(--bg-card)', border: '1px dashed var(--border)' }}
          >
            <div
              className="w-12 h-12 rounded-2xl mx-auto mb-4 flex items-center justify-center"
              style={{ background: 'var(--accent-soft)', color: 'var(--text-faint)' }}
            >
              <Globe size={22} strokeWidth={1.5} />
            </div>
            <p className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>Nenhum site cadastrado</p>
            <p className="text-xs mt-1" style={{ color: 'var(--text-faint)' }}>Adicione o primeiro site acima.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {sites.map(site => (
              <div
                key={site.id}
                className="rounded-3xl overflow-hidden transition-all"
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  boxShadow: '0 2px 12px rgba(5,6,5,0.04)',
                  opacity: site.active ? 1 : 0.55,
                }}
              >
                {/* Top color strip */}
                <div className="h-1 w-full" style={{ background: `linear-gradient(90deg, ${site.color}, ${site.color}50, transparent)` }} />

                <div className="p-5">
                  <div className="flex items-center gap-4">
                    {/* Site avatar */}
                    <div
                      className="w-11 h-11 rounded-2xl flex items-center justify-center text-xs font-bold shrink-0"
                      style={{
                        background: `${site.color}18`,
                        border: `1px solid ${site.color}35`,
                        color: site.color,
                        fontFamily: MONO,
                        letterSpacing: '0.05em',
                        boxShadow: `0 0 16px -4px ${site.color}40`,
                      }}
                    >
                      {site.short}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold" style={{ color: 'var(--text-base)' }}>{site.name}</p>
                        <span
                          className="flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full"
                          style={{
                            color: site.active ? 'var(--accent)' : 'var(--text-faint)',
                            background: site.active ? 'var(--accent-soft)' : 'rgba(255,255,255,0.04)',
                            border: `1px solid ${site.active ? 'var(--accent-border)' : 'var(--border-subtle)'}`,
                          }}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${site.active ? 'bg-[var(--accent)]' : 'bg-[rgba(5,6,5,0.45)]'}`} />
                          {site.active ? 'Ativo' : 'Inativo'}
                        </span>
                      </div>
                      <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-faint)', fontFamily: MONO }}>
                        {site.url.replace('https://', '')}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 mt-4 flex-wrap">
                    <button
                      onClick={() => toggleActive(site)}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium transition-all"
                      style={{
                        color: 'var(--text-muted)',
                        border: '1px solid var(--border)',
                        background: 'transparent',
                        cursor: 'pointer',
                      }}
                    >
                      {site.active
                        ? <><PowerOff size={12} strokeWidth={2} /> Desativar</>
                        : <><Power size={12} strokeWidth={2} /> Ativar</>}
                    </button>

                    <Link
                      href={`/sites/${site.id}?tab=urls`}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium transition-all"
                      style={{
                        color: 'var(--violet-primary)',
                        border: '1px solid var(--accent-border)',
                        background: 'var(--accent-soft)',
                      }}
                    >
                      <Link2 size={12} strokeWidth={2} />
                      Configurar URLs
                    </Link>

                    <Link
                      href={`/sites/${site.id}`}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-all ml-auto"
                      style={{
                        background: `linear-gradient(135deg, ${site.color}dd, ${site.color}99)`,
                        color: '#050605',
                        border: `1px solid ${site.color}55`,
                        boxShadow: `0 0 16px -4px ${site.color}80`,
                      }}
                    >
                      <ExternalLink size={12} strokeWidth={2.5} />
                      Abrir site
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
