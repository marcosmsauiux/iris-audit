'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { X, ArrowLeft, ArrowRight, Check } from 'lucide-react'
import type { Workspace } from '@/types/projetos'

const MONO = 'Inter, sans-serif'

interface Props {
  workspaces: Workspace[]
  onClose: () => void
}

const STEPS = ['Identidade', 'Briefing', 'Antes · Depois']

export default function NewProjectFlow({ workspaces, onClose }: Props) {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState({
    title: '', subtitle: '', workspace_id: workspaces[0]?.id ?? '',
    priority: 'normal', tags: '',
    objective: '', justification: '', time_estimate: '', expected_impact: '',
    state_current: '', state_desired: '',
  })
  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }))

  const canNext = step === 0 ? form.title.trim() && form.workspace_id : true

  async function submit() {
    setSaving(true); setError(null)
    try {
      const res = await fetch('/api/projetos', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Erro ao criar projeto')
      router.push(`/projetos/${data.id}`)
    } catch (e) {
      setError((e as Error).message)
      setSaving(false)
    }
  }

  const label: React.CSSProperties = { display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 6, fontFamily: MONO, letterSpacing: '0.04em' }

  return (
    <div className="pj-modal-scrim" onClick={onClose}>
      <div className="pj-modal" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{ padding: '20px 24px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <p style={{ fontFamily: MONO, fontSize: 10, color: 'var(--text-faint)', letterSpacing: '0.12em', textTransform: 'uppercase' }}>Novo projeto · etapa {step + 1}/3</p>
            <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-base)', marginTop: 4 }}>{STEPS[step]}</h2>
          </div>
          <button onClick={onClose} className="pj-tap" aria-label="Fechar" style={{ width: 34, height: 34, borderRadius: 9, background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={16} /></button>
        </div>

        {/* Progress dots */}
        <div style={{ display: 'flex', gap: 6, padding: '14px 24px 0' }}>
          {STEPS.map((_, i) => (
            <div key={i} style={{ flex: 1, height: 3, borderRadius: 99, background: i <= step ? 'var(--violet-primary)' : 'var(--bg-input)' }} />
          ))}
        </div>

        {/* Body */}
        <div style={{ padding: '20px 24px' }}>
          {step === 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={label}>Nome do projeto *</label>
                <input className="pj-input" value={form.title} onChange={e => set('title', e.target.value)} placeholder="Ex: Reestruturar banco JetEngine" autoFocus />
              </div>
              <div>
                <label style={label}>Subtítulo</label>
                <input className="pj-input" value={form.subtitle} onChange={e => set('subtitle', e.target.value)} placeholder="Uma linha resumindo o projeto" />
              </div>
              <div>
                <label style={label}>Workspace *</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {workspaces.map(w => (
                    <button key={w.id} onClick={() => set('workspace_id', w.id)} className="pj-tap" style={{
                      display: 'flex', alignItems: 'center', gap: 8, padding: '9px 14px', borderRadius: 99,
                      background: form.workspace_id === w.id ? `${w.color}22` : 'var(--bg-input)',
                      border: `1.5px solid ${form.workspace_id === w.id ? 'var(--pill-stroke-active)' : 'var(--pill-stroke)'}`,
                      color: form.workspace_id === w.id ? 'var(--text-base)' : 'var(--text-muted)', fontSize: 13, fontWeight: 600,
                    }}>
                      <span style={{ width: 7, height: 7, borderRadius: '50%', background: w.color }} />{w.name}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 140 }}>
                  <label style={label}>Prioridade</label>
                  <select className="pj-input" value={form.priority} onChange={e => set('priority', e.target.value)}>
                    <option value="urgent">Urgent</option>
                    <option value="normal">Normal</option>
                    <option value="low">Low</option>
                  </select>
                </div>
                <div style={{ flex: 2, minWidth: 160 }}>
                  <label style={label}>Tags (separadas por vírgula)</label>
                  <input className="pj-input" value={form.tags} onChange={e => set('tags', e.target.value)} placeholder="Backend, Refatoração" />
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={label}>Objetivo</label>
                <textarea className="pj-input" rows={2} value={form.objective} onChange={e => set('objective', e.target.value)} placeholder="O que este projeto deve alcançar" />
              </div>
              <div>
                <label style={label}>Justificativa</label>
                <textarea className="pj-input" rows={2} value={form.justification} onChange={e => set('justification', e.target.value)} placeholder="Por que é importante" />
              </div>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 140 }}>
                  <label style={label}>Estimativa de tempo</label>
                  <input className="pj-input" value={form.time_estimate} onChange={e => set('time_estimate', e.target.value)} placeholder="Ex: 2 semanas" />
                </div>
                <div style={{ flex: 1, minWidth: 140 }}>
                  <label style={label}>Impacto esperado</label>
                  <input className="pj-input" value={form.expected_impact} onChange={e => set('expected_impact', e.target.value)} placeholder="Ex: +30% conversão" />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
              <div>
                <label style={{ ...label, color: 'var(--text-faint)' }}>Estado atual</label>
                <textarea className="pj-input" rows={5} value={form.state_current} onChange={e => set('state_current', e.target.value)} placeholder="Como está hoje" />
              </div>
              <div>
                <label style={{ ...label, color: 'var(--violet-primary)' }}>Estado desejado</label>
                <textarea className="pj-input" rows={5} style={{ borderColor: 'rgba(167,139,250,0.4)' }} value={form.state_desired} onChange={e => set('state_desired', e.target.value)} placeholder="Onde quer chegar" />
              </div>
            </div>
          )}

          {error && <p style={{ color: 'var(--critical)', fontSize: 12, marginTop: 14 }}>{error}</p>}
        </div>

        {/* Footer */}
        <div style={{ padding: '16px 24px 22px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', gap: 10 }}>
          <button onClick={() => step === 0 ? onClose() : setStep(step - 1)} className="pj-tap" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '11px 18px', borderRadius: 99, background: 'transparent', border: '1.5px solid var(--pill-stroke)', color: 'var(--text-muted)', fontSize: 13, fontWeight: 600 }}>
            <ArrowLeft size={15} />{step === 0 ? 'Cancelar' : 'Voltar'}
          </button>
          {step < 2 ? (
            <button onClick={() => canNext && setStep(step + 1)} disabled={!canNext} className="pj-tap" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '11px 20px', borderRadius: 99, background: 'var(--accent)', border: '1.5px solid var(--pill-stroke-active)', color: 'var(--accent-contrast)', fontSize: 13, fontWeight: 700, opacity: canNext ? 1 : 0.5, boxShadow: '0 4px 20px -4px rgba(167,139,250,0.5)' }}>
              Continuar <ArrowRight size={15} />
            </button>
          ) : (
            <button onClick={submit} disabled={saving} className="pj-tap" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '11px 20px', borderRadius: 99, background: 'var(--accent)', border: '1.5px solid var(--pill-stroke-active)', color: 'var(--accent-contrast)', fontSize: 13, fontWeight: 700, boxShadow: '0 4px 20px -4px rgba(167,139,250,0.5)' }}>
              <Check size={15} />{saving ? 'Criando...' : 'Criar projeto'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
