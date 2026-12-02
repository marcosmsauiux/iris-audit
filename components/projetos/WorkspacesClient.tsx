'use client'

import { useState } from 'react'
import { Plus, Trash2, Check } from 'lucide-react'
import type { Workspace } from '@/types/projetos'

const MONO = 'Inter, sans-serif'
const SWATCHES = ['#a78bfa', '#f472b6', '#fb923c', '#22d3ee', '#fb7185', '#fbbf24', '#34d399', '#c4b5fd']

export default function WorkspacesClient({ initial, counts }: { initial: Workspace[]; counts: Record<string, number> }) {
  const [items, setItems] = useState<Workspace[]>(initial)
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState('#a78bfa')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function create() {
    if (!newName.trim() || busy) return
    setBusy(true); setError(null)
    const res = await fetch('/api/workspaces', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: newName.trim(), color: newColor }) })
    const data = await res.json()
    setBusy(false)
    if (!res.ok) return setError(data.error)
    setItems(prev => [...prev, data]); setNewName('')
  }

  async function rename(w: Workspace, name: string) {
    setItems(prev => prev.map(x => x.id === w.id ? { ...x, name } : x))
    await fetch(`/api/workspaces/${w.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) })
  }

  async function recolor(w: Workspace, color: string) {
    setItems(prev => prev.map(x => x.id === w.id ? { ...x, color } : x))
    await fetch(`/api/workspaces/${w.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ color }) })
  }

  async function remove(w: Workspace) {
    setError(null)
    const res = await fetch(`/api/workspaces/${w.id}`, { method: 'DELETE' })
    if (!res.ok) { const d = await res.json(); return setError(d.error) }
    setItems(prev => prev.filter(x => x.id !== w.id))
  }

  return (
    <div className="iris-admin max-w-[900px] mx-auto animate-slide-up">
      <div style={{ marginBottom: 24 }}>
        <p style={{ fontFamily: MONO, fontSize: 11, color: 'var(--text-faint)', letterSpacing: '0.14em', textTransform: 'uppercase' }}>Admin</p>
        <h1 style={{ fontSize: 'clamp(26px, 4vw, 38px)', fontWeight: 800, letterSpacing: '-0.03em', color: 'var(--text-base)', marginTop: 6 }}>Workspaces</h1>
        <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 8 }}>Organize seus projetos em contextos (Trabalho, Freelas, Pessoal...).</p>
      </div>

      {/* Criar */}
      <div className="pj-glass" style={{ padding: 18, marginBottom: 18 }}>
        <p style={{ fontFamily: MONO, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 12 }}>Novo workspace</p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input className="pj-input" style={{ flex: 1, minWidth: 180 }} value={newName} onChange={e => setNewName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') create() }} placeholder="Nome do workspace" />
          <div style={{ display: 'flex', gap: 6 }}>
            {SWATCHES.map(c => (
              <button key={c} onClick={() => setNewColor(c)} aria-label={c} style={{ width: 26, height: 26, borderRadius: 8, background: c, border: newColor === c ? '2px solid #FFFFFF' : '2px solid transparent', cursor: 'pointer' }} />
            ))}
          </div>
          <button onClick={create} disabled={busy} className="pj-tap" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '11px 18px', borderRadius: 99, background: 'var(--accent)', border: 'none', color: 'var(--accent-contrast)', fontSize: 13, fontWeight: 700 }}>
            <Plus size={15} /> Criar
          </button>
        </div>
      </div>

      {error && <p style={{ color: 'var(--critical)', fontSize: 13, marginBottom: 14 }}>{error}</p>}

      {/* Lista */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {items.map(w => (
          <div key={w.id} className="pj-glass" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <span style={{ width: 12, height: 12, borderRadius: '50%', background: w.color, boxShadow: `0 0 10px ${w.color}`, flexShrink: 0 }} />
            <input defaultValue={w.name} onBlur={e => e.target.value.trim() && rename(w, e.target.value.trim())} className="pj-input" style={{ flex: 1, minWidth: 160, background: 'transparent', border: '1px solid transparent', fontWeight: 600 }} />
            <div style={{ display: 'flex', gap: 5 }}>
              {SWATCHES.map(c => (
                <button key={c} onClick={() => recolor(w, c)} aria-label={c} style={{ width: 20, height: 20, borderRadius: 6, background: c, border: w.color === c ? '2px solid #FFFFFF' : '2px solid transparent', cursor: 'pointer' }}>{w.color === c && <Check size={11} color="#FFFFFF" />}</button>
              ))}
            </div>
            <span style={{ fontFamily: MONO, fontSize: 11, color: 'var(--text-faint)' }}>{counts[w.id] ?? 0} proj.</span>
            <button onClick={() => remove(w)} className="pj-tap" aria-label="Excluir" title="Excluir" style={{ width: 36, height: 36, borderRadius: 9, background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Trash2 size={15} /></button>
          </div>
        ))}
        {items.length === 0 && <p style={{ fontSize: 13, color: 'var(--text-faint)', textAlign: 'center', padding: 40 }}>Nenhum workspace ainda.</p>}
      </div>
    </div>
  )
}
