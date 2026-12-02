'use client'

import { useState } from 'react'
import { Check, Save } from 'lucide-react'
import type { Project } from '@/types/projetos'

const MONO = 'Inter, sans-serif'

function headingStyle(accent?: boolean): React.CSSProperties {
  return {
    fontFamily: MONO, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase',
    color: accent ? 'var(--violet-primary)' : 'var(--text-faint)', marginBottom: 8,
  }
}

function Field({ title, value, onChange, isAdmin, big, rows = 3, accent }: {
  title: string; value: string; onChange: (v: string) => void; isAdmin: boolean
  big?: boolean; rows?: number; accent?: boolean
}) {
  return (
    <div className="pj-glass" style={{ padding: 18 }}>
      <p style={headingStyle(accent)}>{title}</p>
      {isAdmin ? (
        <textarea className="pj-input" rows={rows} value={value} onChange={e => onChange(e.target.value)} placeholder="—"
          style={{ fontSize: big ? 16 : 14, fontWeight: big ? 700 : 400, resize: 'vertical' }} />
      ) : (
        <p style={{ fontSize: big ? 17 : 14, fontWeight: big ? 700 : 400, color: value ? 'var(--text-base)' : 'var(--text-faint)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{value || '—'}</p>
      )}
    </div>
  )
}

export default function BriefingTab({ project, isAdmin }: { project: Project; isAdmin: boolean }) {
  const [form, setForm] = useState({
    description: project.description ?? '', objective: project.objective ?? '',
    justification: project.justification ?? '', time_estimate: project.time_estimate ?? '',
    expected_impact: project.expected_impact ?? '', state_current: project.state_current ?? '',
    state_desired: project.state_desired ?? '',
  })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const set = (k: keyof typeof form, v: string) => { setForm(f => ({ ...f, [k]: v })); setSaved(false) }

  async function save() {
    setSaving(true)
    await fetch(`/api/projetos/${project.id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
    })
    setSaving(false); setSaved(true)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <Field title="Objetivo" value={form.objective} onChange={v => set('objective', v)} isAdmin={isAdmin} big rows={2} accent />
      <Field title="Descrição" value={form.description} onChange={v => set('description', v)} isAdmin={isAdmin} />
      <Field title="Justificativa" value={form.justification} onChange={v => set('justification', v)} isAdmin={isAdmin} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
        <Field title="Estimativa de tempo" value={form.time_estimate} onChange={v => set('time_estimate', v)} isAdmin={isAdmin} rows={1} />
        <Field title="Impacto esperado" value={form.expected_impact} onChange={v => set('expected_impact', v)} isAdmin={isAdmin} rows={1} />
      </div>

      {/* Antes · Depois */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
        <div className="pj-glass" style={{ padding: 18 }}>
          <p style={headingStyle()}>Estado atual</p>
          {isAdmin ? (
            <textarea className="pj-input" rows={5} value={form.state_current} onChange={e => set('state_current', e.target.value)} placeholder="Como está hoje" style={{ resize: 'vertical' }} />
          ) : (
            <p style={{ fontSize: 14, color: form.state_current ? 'var(--text-muted)' : 'var(--text-faint)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{form.state_current || '—'}</p>
          )}
        </div>
        <div style={{ padding: 18, borderRadius: 16, background: 'rgba(167,139,250,0.08)', border: '1px solid rgba(167,139,250,0.3)', boxShadow: '0 0 40px -20px rgba(167,139,250,0.6)' }}>
          <p style={headingStyle(true)}>Estado desejado</p>
          {isAdmin ? (
            <textarea className="pj-input" rows={5} value={form.state_desired} onChange={e => set('state_desired', e.target.value)} placeholder="Onde quer chegar" style={{ resize: 'vertical', borderColor: 'rgba(167,139,250,0.4)' }} />
          ) : (
            <p style={{ fontSize: 14, color: form.state_desired ? 'var(--violet-light)' : 'var(--text-faint)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{form.state_desired || '—'}</p>
          )}
        </div>
      </div>

      {isAdmin && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 12 }}>
          {saved && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--low)' }}>Salvo <Check size={12} /></span>}
          <button onClick={save} disabled={saving} className="pj-tap" style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '10px 18px', borderRadius: 99, background: 'var(--accent)', border: 'none', color: 'var(--accent-contrast)', fontSize: 13, fontWeight: 700 }}>
            <Save size={15} /> {saving ? 'Salvando...' : 'Salvar briefing'}
          </button>
        </div>
      )}
    </div>
  )
}
