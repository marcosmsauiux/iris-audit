'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Search, FolderOpen, CheckSquare, Globe } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

const MONO = 'Inter, sans-serif'

interface Result {
  kind: 'projeto' | 'tarefa' | 'site'
  label: string
  href: string
}

export default function TopbarSearch() {
  const router = useRouter()
  const supabase = createClient()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [results, setResults] = useState<Result[]>([])
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const term = q.trim()
    let alive = true
    const t = setTimeout(async () => {
      if (term.length < 2) { if (alive) setResults([]); return }
      const like = `%${term}%`
      const [proj, tasks, sites] = await Promise.all([
        supabase.from('projects').select('id, title').ilike('title', like).limit(5),
        supabase.from('tasks').select('id, title, project_id').ilike('title', like).limit(5),
        supabase.from('sites').select('id, name, short').or(`name.ilike.${like},short.ilike.${like}`).limit(4),
      ])
      if (!alive) return
      const r: Result[] = [
        ...(proj.data ?? []).map(p => ({ kind: 'projeto' as const, label: p.title, href: `/projetos/${p.id}` })),
        ...(tasks.data ?? []).map(t => ({ kind: 'tarefa' as const, label: t.title, href: `/projetos/${t.project_id}` })),
        ...(sites.data ?? []).map(s => ({ kind: 'site' as const, label: s.name, href: `/sites/${s.id}` })),
      ]
      setResults(r)
      setOpen(true)
    }, 220)
    return () => { alive = false; clearTimeout(t) }
  }, [q, supabase])

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  function go(href: string) {
    setOpen(false); setQ('')
    router.push(href)
  }

  const icon = { projeto: FolderOpen, tarefa: CheckSquare, site: Globe }

  return (
    <div ref={boxRef} style={{ position: 'relative', flex: 1, maxWidth: 340, minWidth: 0 }}>
      <div className="pj-search" style={{ maxWidth: 'none' }}>
        <Search size={14} style={{ color: 'var(--text-faint)', flexShrink: 0 }} />
        <input
          value={q}
          onChange={e => setQ(e.target.value)}
          onFocus={() => results.length && setOpen(true)}
          placeholder="Buscar projeto, tarefa ou site..."
        />
      </div>

      {open && q.trim().length >= 2 && (
        <div className="pj-glass" style={{ position: 'absolute', top: 'calc(100% + 6px)', left: 0, right: 0, zIndex: 50, padding: 6, maxHeight: 360, overflowY: 'auto' }}>
          {results.length === 0 ? (
            <p style={{ padding: '12px 14px', fontSize: 13, color: 'var(--text-faint)' }}>Nada encontrado.</p>
          ) : results.map((r, i) => {
            const Icon = icon[r.kind]
            return (
              <button key={i} onClick={() => go(r.href)} style={{
                display: 'flex', alignItems: 'center', gap: 11, width: '100%', textAlign: 'left',
                padding: '10px 12px', borderRadius: 9, background: 'transparent', border: 'none', cursor: 'pointer',
              }}
                onMouseEnter={e => (e.currentTarget.style.background = 'var(--accent-soft)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >
                <Icon size={15} style={{ color: 'var(--text-faint)', flexShrink: 0 }} />
                <span style={{ flex: 1, minWidth: 0, fontSize: 13, color: 'var(--text-base)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.label}</span>
                <span style={{ fontFamily: MONO, fontSize: 9, color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: '0.08em', flexShrink: 0 }}>{r.kind}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
