'use client'

import { useState, useMemo } from 'react'
import { X, ListPlus } from 'lucide-react'

const MONO = 'Inter, sans-serif'

interface ParsedTask { title: string; subtasks: string[] }

// Cada linha sem indentação = tarefa. Linha indentada (espaço/tab) ou começando
// com -, •, * = subtarefa da tarefa anterior.
function parse(text: string): ParsedTask[] {
  const tasks: ParsedTask[] = []
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim()) continue
    const isSub = /^[\s]+/.test(raw) || /^\s*[-•*]\s/.test(raw)
    const clean = raw.replace(/^\s*[-•*]\s?/, '').trim()
    if (!clean) continue
    if (isSub && tasks.length) tasks[tasks.length - 1].subtasks.push(clean)
    else tasks.push({ title: clean, subtasks: [] })
  }
  return tasks
}

interface Props {
  projectId: string
  columnId: string
  onClose: () => void
  onImported: () => void
}

export default function BulkImportModal({ projectId, columnId, onClose, onImported }: Props) {
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const parsed = useMemo(() => parse(text), [text])
  const subCount = parsed.reduce((n, t) => n + t.subtasks.length, 0)

  async function submit() {
    if (parsed.length === 0) return
    setSaving(true); setError(null)
    const res = await fetch('/api/tasks/bulk', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project_id: projectId, column_id: columnId, items: parsed }),
    })
    const data = await res.json()
    setSaving(false)
    if (!res.ok) return setError(data.error ?? 'Erro ao importar')
    onImported()
    onClose()
  }

  return (
    <div className="pj-modal-scrim" onClick={onClose}>
      <div className="pj-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 620 }}>
        <div style={{ padding: '20px 24px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <p style={{ fontFamily: MONO, fontSize: 10, color: 'var(--text-faint)', letterSpacing: '0.12em', textTransform: 'uppercase' }}>Importar processos</p>
            <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-base)', marginTop: 4 }}>Colar lista de tarefas</h2>
          </div>
          <button onClick={onClose} className="pj-tap" aria-label="Fechar" style={{ width: 34, height: 34, borderRadius: 9, background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={16} /></button>
        </div>

        <div style={{ padding: '18px 24px' }}>
          <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 10, lineHeight: 1.6 }}>
            Uma <strong>tarefa por linha</strong>. Para <strong>subtarefas</strong>, comece a linha com espaço/tab ou com <code style={{ fontFamily: MONO, color: 'var(--violet-primary)' }}>-</code>.
          </p>
          <textarea
            className="pj-input"
            rows={12}
            autoFocus
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder={`Migrar campos do JetEngine\n  - Mapear campos atuais\n  - Criar campos reutilizáveis\n  - Testar relacionamentos\nAtualizar templates\n  - Página de listagem\n  - Página single\nRevisar performance`}
            style={{ fontFamily: MONO, fontSize: 13, lineHeight: 1.6, resize: 'vertical' }}
          />

          <div style={{ display: 'flex', gap: 14, marginTop: 12, flexWrap: 'wrap' }}>
            <span style={{ fontFamily: MONO, fontSize: 11, color: 'var(--violet-primary)' }}>{parsed.length} tarefa{parsed.length !== 1 ? 's' : ''}</span>
            <span style={{ fontFamily: MONO, fontSize: 11, color: 'var(--text-muted)' }}>{subCount} subtarefa{subCount !== 1 ? 's' : ''}</span>
          </div>

          {error && <p style={{ color: 'var(--critical)', fontSize: 12, marginTop: 12 }}>{error}</p>}
        </div>

        <div style={{ padding: '16px 24px 22px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button onClick={onClose} className="pj-tap" style={{ padding: '11px 18px', borderRadius: 99, background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-muted)', fontSize: 13, fontWeight: 600 }}>Cancelar</button>
          <button onClick={submit} disabled={saving || parsed.length === 0} className="pj-tap" style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '11px 20px', borderRadius: 99, background: 'var(--accent)', border: 'none', color: 'var(--accent-contrast)', fontSize: 13, fontWeight: 700, opacity: parsed.length === 0 ? 0.5 : 1 }}>
            <ListPlus size={16} /> {saving ? 'Importando...' : `Importar ${parsed.length || ''}`}
          </button>
        </div>
      </div>
    </div>
  )
}
