'use client'

import { useState } from 'react'
import { Plus, FolderOpen } from 'lucide-react'
import ProgressPeriodHeader from './ProgressPeriodHeader'
import ProjectCard from './ProjectCard'
import NewProjectFlow from './NewProjectFlow'
import type { Profile } from '@/types/database'
import type { Workspace, ProjectWithProgress } from '@/types/projetos'

const INK = 'var(--text-base)'
const MUTED = 'var(--text-muted)'
const FAINT = 'var(--text-faint)'
const BORDER = 'var(--border)'
const VIOLET = 'var(--accent)'
const PAGE = 'var(--bg-base)'

interface Props {
  profile: Profile | null
  workspaces: Workspace[]
  projects: ProjectWithProgress[]
  completedTasks: string[]
  subtaskDoneEvents: string[]
}

export default function ProjectsListClient({ profile, workspaces, projects, completedTasks, subtaskDoneEvents }: Props) {
  const isAdmin = profile?.role === 'admin'
  const [filter, setFilter] = useState<string>('all')
  const [showNew, setShowNew] = useState(false)

  const filtered = filter === 'all' ? projects : projects.filter(p => p.workspace_id === filter)

  return (
    <div style={{ background: PAGE, minHeight: '100vh' }}>
      <div className="iris-container max-w-[1440px] mx-auto animate-slide-up">
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap', marginBottom: 22 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, fontSize: 12, color: FAINT, fontWeight: 500 }}>
              <span>Trabalho</span><span>/</span><span style={{ color: INK, fontWeight: 600 }}>Projetos</span>
            </div>
            <h1 style={{ fontSize: 'clamp(32px, 5vw, 48px)', fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1, color: INK }}>
              Todos os <span style={{ color: VIOLET }}>projetos.</span>
            </h1>
            <p style={{ fontSize: 14, color: MUTED, marginTop: 12, maxWidth: 480, lineHeight: 1.5 }}>
              {projects.length} projeto{projects.length !== 1 ? 's' : ''} · gerencie iniciativas de melhoria, refatorações e entregas em um só lugar.
            </p>
            {!isAdmin && <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent)', marginTop: 10 }}>● Somente leitura</p>}
          </div>
          {isAdmin && (
            <button onClick={() => setShowNew(true)} className="pj-tap" style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '12px 20px', borderRadius: 99, background: VIOLET, border: '1.5px solid var(--pill-stroke-active)', color: 'var(--accent-contrast)', fontSize: 14, fontWeight: 600, boxShadow: '0 8px 20px -6px rgba(167,139,250,0.5)' }}>
              <Plus size={17} /> Novo projeto
            </button>
          )}
        </div>

        {/* Progresso por período */}
        <ProgressPeriodHeader projects={projects} completedTasks={completedTasks} subtaskDoneEvents={subtaskDoneEvents} />

        {/* Filtros por workspace */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 22, overflowX: 'auto', paddingBottom: 4, flexWrap: 'wrap' }}>
          <FilterBtn active={filter === 'all'} onClick={() => setFilter('all')} label="Todos" count={projects.length} />
          {workspaces.map(w => (
            <FilterBtn key={w.id} active={filter === w.id} onClick={() => setFilter(w.id)} label={w.name} color={w.color} count={projects.filter(p => p.workspace_id === w.id).length} />
          ))}
        </div>

        {/* Grid ou estado vazio */}
        {filtered.length === 0 ? (
          <div style={{ background: 'var(--bg-card)', border: `1px solid ${BORDER}`, borderRadius: 22, padding: '56px 24px', textAlign: 'center', boxShadow: '0 10px 26px -16px rgba(0,0,0,0.5)' }}>
            <FolderOpen size={34} style={{ color: FAINT, margin: '0 auto 14px' }} />
            <p style={{ fontSize: 17, fontWeight: 700, color: INK }}>Nenhum projeto ainda</p>
            <p style={{ fontSize: 13.5, color: MUTED, marginTop: 6 }}>
              {isAdmin ? 'Crie o primeiro projeto para começar a organizar seu trabalho.' : 'Assim que o administrador criar projetos, eles aparecem aqui.'}
            </p>
            {isAdmin && (
              <button onClick={() => setShowNew(true)} className="pj-tap" style={{ marginTop: 18, display: 'inline-flex', alignItems: 'center', gap: 7, padding: '11px 20px', borderRadius: 99, background: VIOLET, border: '1.5px solid var(--pill-stroke-active)', color: 'var(--accent-contrast)', fontSize: 14, fontWeight: 600 }}>
                <Plus size={16} /> Novo projeto
              </button>
            )}
          </div>
        ) : (
          <div className="pj-grid">
            {filtered.map((p, i) => (
              <ProjectCard key={p.id} project={p} workspace={workspaces.find(w => w.id === p.workspace_id)} index={i} />
            ))}
          </div>
        )}

        {showNew && isAdmin && <NewProjectFlow workspaces={workspaces} onClose={() => setShowNew(false)} />}
      </div>
    </div>
  )
}

function FilterBtn({ active, onClick, label, count, color }: { active: boolean; onClick: () => void; label: string; count: number; color?: string }) {
  return (
    <button onClick={onClick} className="pj-tap" style={{
      display: 'flex', alignItems: 'center', gap: 8, padding: '9px 16px', borderRadius: 99, cursor: 'pointer',
      fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap',
      background: active ? 'var(--accent)' : 'var(--bg-input)',
      color: active ? 'var(--accent-contrast)' : MUTED,
      border: `1.5px solid ${active ? 'var(--pill-stroke-active)' : 'var(--pill-stroke)'}`,
    }}>
      {color && <span style={{ width: 7, height: 7, borderRadius: '50%', background: color }} />}
      {label}
      <span style={{ fontSize: 11, color: active ? 'rgba(10,10,11,0.6)' : FAINT }}>{count}</span>
    </button>
  )
}
