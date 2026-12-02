'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Site, SiteUrl, SiteExpectedLink, ExpectedLinkType, SiteUrlLayout, LayoutSelector } from '@/types/database'
import Link from 'next/link'
import {
  Plus, Trash2, Power, PowerOff, ArrowLeft, ExternalLink,
  Globe, MessageCircle, Link2,
  ClipboardList, FilePenLine, Navigation, Tags, Target, Zap, BookOpen, Home, Phone, Briefcase, ImageIcon,
  ChevronRight, CheckCircle2, PlayCircle, Camera,
  LayoutTemplate, Settings, Upload, Eye, ChevronDown, ScanSearch, Sparkles,
} from 'lucide-react'

interface Props {
  site: Site
  urls: SiteUrl[]
  expectedLinks: SiteExpectedLink[]
  layoutParams: Record<string, SiteUrlLayout>
  /** Quando renderizado como aba dentro do hub de Sites: sem container/header próprios. */
  embedded?: boolean
}

const MONO = 'Inter, sans-serif'

const URL_TEMPLATES = [
  { label: 'Home',      path: '/',          icon: Home,      isBlog: false },
  { label: 'Sobre',     path: '/sobre',     icon: BookOpen,  isBlog: false },
  { label: 'Contato',   path: '/contato',   icon: Phone,     isBlog: false },
  { label: 'Serviços',  path: '/servicos',  icon: Briefcase, isBlog: false },
  { label: 'Portfolio', path: '/portfolio', icon: ImageIcon, isBlog: false },
  { label: 'Blog',      path: '/blog/post', icon: Zap,       isBlog: true  },
]

const OFFICIAL_DEFS = {
  whatsapp:  { label: 'WhatsApp',  icon: MessageCircle, color: '#25D366', placeholder: 'https://wa.me/5511999999999' },
  instagram: { label: 'Instagram', icon: Camera,        color: '#E1306C', placeholder: 'https://www.instagram.com/empresa' },
  youtube:   { label: 'YouTube',   icon: PlayCircle,    color: '#FF0000', placeholder: 'https://www.youtube.com/@canal' },
}

const OTHER_TYPES: { value: ExpectedLinkType; label: string; icon: React.ElementType; color: string; placeholder: string }[] = [
  { value: 'facebook', label: 'Facebook', icon: Globe, color: '#1877F2', placeholder: 'https://www.facebook.com/pagina' },
  { value: 'custom',   label: 'Outro',    icon: Link2, color: 'var(--accent)', placeholder: 'https://example.com/link' },
]

// ─── URL Card (expandable) ────────────────────────────────────────────────────

function UrlCard({ url, layout, onToggle, onDelete }: {
  url: SiteUrl
  layout: SiteUrlLayout | undefined
  onToggle: (u: SiteUrl) => void
  onDelete: (id: string) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const hasLayout = !!(layout?.baseline_screenshot_url || (layout?.selectors?.length ?? 0) > 0)

  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', opacity: url.active ? 1 : 0.5 }}>
      {/* Header row */}
      <div className="flex items-center gap-3 px-5 py-3.5">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            {url.label && <span className="text-sm font-medium" style={{ color: 'var(--text-base)' }}>{url.label}</span>}
            {url.is_blog_sample && <span className="font-sans text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--accent-soft)', color: 'var(--accent)', border: '1px solid var(--accent-border)' }}>blog</span>}
            {!url.active && <span className="font-sans text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(5,6,5,0.1)', color: 'var(--text-faint)', border: '1px solid var(--border-subtle)' }}>inativa</span>}
            {hasLayout && <span className="font-sans text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--accent-soft)', color: 'var(--accent)', border: '1px solid var(--accent-border)' }}>visual</span>}
          </div>
          <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-faint)', fontFamily: MONO }}>{url.url}</p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button onClick={() => setExpanded(e => !e)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs btn-lift"
            style={{ color: expanded ? 'var(--accent)' : 'var(--text-faint)', border: `1px solid ${expanded ? 'var(--accent-border)' : 'var(--border)'}`, background: expanded ? 'var(--accent-soft)' : 'transparent', cursor: 'pointer' }}>
            <LayoutTemplate size={11} strokeWidth={2} />
            Visual
            <ChevronDown size={11} strokeWidth={2.5} style={{ transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
          </button>
          <button onClick={() => onToggle(url)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs btn-lift icon-spin"
            style={{ color: url.active ? 'var(--text-faint)' : 'var(--violet-primary)', border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer' }}>
            {url.active ? <><PowerOff size={11} /> Pausar</> : <><Power size={11} /> Ativar</>}
          </button>
          <button onClick={() => onDelete(url.id)}
            className="w-8 h-8 flex items-center justify-center rounded-full icon-shake btn-lift"
            style={{ color: 'var(--critical)', border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer' }}>
            <Trash2 size={13} strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* Expandable layout panel */}
      {expanded && (
        <div className="px-5 pb-5">
          <LayoutPanel url={url} initial={layout} />
        </div>
      )}
    </div>
  )
}

// ─── Predefined elements (WordPress-compatible selectors) ────────────────────

const PREDEFINED_ELEMENTS = [
  { key: 'nav',     label: 'Menu de navegação',      icon: Navigation,    selector: 'nav, .nav-menu, .main-navigation, #site-navigation, .menu-principal, header ul, .navbar', defaultRequired: true  },
  { key: 'whatsapp',label: 'Botão WhatsApp',          icon: MessageCircle, selector: 'a[href*="whatsapp"], a[href*="wa.me"], .whatsapp-button, .wp-whatsapp, .flotante-whatsapp', defaultRequired: true  },
  { key: 'hero',    label: 'Hero / Banner principal', icon: ImageIcon,     selector: '.hero, .banner, #hero, .wp-block-cover, .elementor-section, .site-hero, .home-banner',    defaultRequired: true  },
  { key: 'logo',    label: 'Logo do site',            icon: Tags,          selector: '.site-logo, .custom-logo, .logo, header img, .site-branding img, .navbar-brand img',       defaultRequired: true  },
  { key: 'footer',  label: 'Rodapé',                  icon: ClipboardList, selector: 'footer, .site-footer, #colophon, .footer-area',                                            defaultRequired: false },
  { key: 'form',    label: 'Formulário de contato',   icon: FilePenLine,   selector: 'form, .wpcf7-form, .contact-form, #contact-form, .elementor-form',                        defaultRequired: false },
  { key: 'cta',     label: 'Botão CTA principal',     icon: Target,        selector: '.cta, .btn-cta, .elementor-button, a.button, .wp-block-button__link, .call-to-action',    defaultRequired: false },
  { key: 'phone',   label: 'Telefone / contato',      icon: Phone,         selector: 'a[href*="tel:"], .phone, .telefone, .contact-phone',                                       defaultRequired: false },
]

// ─── Severity helpers ─────────────────────────────────────────────────────────

function getSeverity(s: LayoutSelector): string {
  return (s as unknown as Record<string, string>).severity ?? (s.required ? 'critical' : 'medium')
}
function sevColor(sev: string) {
  return sev === 'critical' ? 'var(--critical)' : sev === 'low' ? 'var(--low)' : 'var(--medium)'
}
function sevBg(sev: string) {
  return sev === 'critical' ? 'rgba(251,113,133,0.08)' : sev === 'low' ? 'rgba(52,211,153,0.06)' : 'rgba(251,191,36,0.06)'
}
function sevBorder(sev: string) {
  return sev === 'critical' ? 'rgba(251,113,133,0.25)' : sev === 'low' ? 'rgba(52,211,153,0.2)' : 'rgba(251,191,36,0.25)'
}

// ─── Layout Panel (per URL) ───────────────────────────────────────────────────

function LayoutPanel({ url, initial }: { url: SiteUrl; initial: SiteUrlLayout | undefined }) {
  const supabase = createClient()
  const fileRef  = useRef<HTMLInputElement>(null)
  const [layout, setLayout]             = useState<SiteUrlLayout | undefined>(initial)
  const [uploading, setUploading]       = useState(false)
  const [saving, setSaving]             = useState(false)
  const [detecting, setDetecting]       = useState(false)
  const [detectResult, setDetectResult] = useState<string | null>(null)
  const [addingCustom, setAddingCustom] = useState(false)
  const [customLabel, setCustomLabel]   = useState('')
  const [customSev, setCustomSev]       = useState('medium')

  const allSelectors: LayoutSelector[] = layout?.selectors ?? []
  const activeKeys    = new Set(allSelectors.map((s: LayoutSelector) => s.label))
  const predefinedSet = new Set(PREDEFINED_ELEMENTS.map(e => e.label))
  const customSelectors = allSelectors.filter((s: LayoutSelector) => !predefinedSet.has(s.label))

  async function upsertLayout(patch: Partial<SiteUrlLayout>) {
    if (layout) {
      const { data } = await supabase.from('site_url_layout').update(patch).eq('id', layout.id).select().single()
      if (data) setLayout(data as SiteUrlLayout)
    } else {
      const { data } = await supabase.from('site_url_layout')
        .insert({ site_url_id: url.id, selectors: [], ...patch }).select().single()
      if (data) setLayout(data as SiteUrlLayout)
    }
  }

  async function handleUploadBaseline(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const path = `baseline/${url.id}-${file.lastModified}-${file.size}.jpg`
    const { data } = await supabase.storage.from('screenshots').upload(path, file, { contentType: file.type, upsert: true })
    if (data) {
      const { data: pub } = supabase.storage.from('screenshots').getPublicUrl(data.path)
      await upsertLayout({ baseline_screenshot_url: pub.publicUrl })
    }
    setUploading(false)
  }

  async function toggleElement(el: typeof PREDEFINED_ELEMENTS[0]) {
    setSaving(true)
    const current: LayoutSelector[] = layout?.selectors ?? []
    const defaultSev = el.defaultRequired ? 'critical' : 'medium'
    const updated = activeKeys.has(el.label)
      ? current.filter((s: LayoutSelector) => s.label !== el.label)
      : [...current, { selector: el.selector, label: el.label, required: el.defaultRequired, severity: defaultSev } as unknown as LayoutSelector]
    await upsertLayout({ selectors: updated as unknown as SiteUrlLayout['selectors'] })
    setSaving(false)
  }

  async function setElementSeverity(label: string, severity: string) {
    const current: LayoutSelector[] = layout?.selectors ?? []
    const updated = current.map((s: LayoutSelector) =>
      s.label === label ? { ...s, severity, required: severity === 'critical' } : s
    )
    await upsertLayout({ selectors: updated as unknown as SiteUrlLayout['selectors'] })
  }

  async function deleteElement(label: string) {
    const current: LayoutSelector[] = layout?.selectors ?? []
    await upsertLayout({ selectors: current.filter((s: LayoutSelector) => s.label !== label) as unknown as SiteUrlLayout['selectors'] })
  }

  async function detectElements() {
    setDetecting(true)
    setDetectResult(null)
    try {
      const customKeywords = customSelectors.map((s: LayoutSelector) => s.label)
      const res  = await fetch('/api/admin/detect-elements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.url, customKeywords }),
      })
      const data = await res.json()
      if (!res.ok) { setDetectResult('Erro: ' + (data.error ?? 'falha ao detectar')); return }

      const { found = [], customFound = [] } = data
      if (found.length === 0 && customFound.length === 0) {
        setDetectResult('Nenhum elemento padrão encontrado nessa página.')
        return
      }

      // Merge detected into selectors — keep existing custom, replace predefined
      const existingCustom = (layout?.selectors ?? []).filter((s: LayoutSelector) =>
        !PREDEFINED_ELEMENTS.some(p => p.label === s.label)
      )
      const updated = [
        ...found.map((f: { label: string; selector: string; severity: string; required: boolean }) => ({
          label: f.label, selector: f.selector, severity: f.severity, required: f.required,
        })),
        ...existingCustom,
        ...customFound.map((f: { label: string; selector: string; severity: string; required: boolean }) => ({
          label: f.label, selector: f.selector, severity: f.severity, required: f.required,
        })),
      ]
      await upsertLayout({ selectors: updated as unknown as SiteUrlLayout['selectors'] })
      setDetectResult(`OK: ${found.length} elemento${found.length !== 1 ? 's' : ''} encontrado${found.length !== 1 ? 's' : ''} e salvos automaticamente.`)
    } finally {
      setDetecting(false)
    }
  }

  async function addCustomElement() {
    if (!customLabel.trim()) return
    setSaving(true)
    const current: LayoutSelector[] = layout?.selectors ?? []
    const k = customLabel.trim().toLowerCase().replace(/\s+/g, '-')
    const newEl = {
      selector: `#${k}, .${k}, [class*="${k}"], [id*="${k}"], section[class*="${k}"]`,
      label: customLabel.trim(),
      required: customSev === 'critical',
      severity: customSev,
    }
    await upsertLayout({ selectors: [...current, newEl] as unknown as SiteUrlLayout['selectors'] })
    setCustomLabel(''); setCustomSev('medium'); setAddingCustom(false)
    setSaving(false)
  }

  const baseline  = layout?.baseline_screenshot_url
  const lastAudit = layout?.last_audit_screenshot

  return (
    <div className="mt-4 pt-4 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
      <div className="flex items-center gap-2 mb-4">
        <LayoutTemplate size={13} strokeWidth={2} style={{ color: 'var(--accent)' }} />
        <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Parâmetros visuais</span>
      </div>

      {/* Screenshots side by side */}
      <div className="grid grid-cols-2 gap-3 mb-5">
        <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--accent-soft)', border: '1px solid var(--accent-border)' }}>
          <div className="px-3 py-2 flex items-center justify-between" style={{ borderBottom: '1px solid var(--accent-border)' }}>
            <span className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>Referência</span>
            <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
              className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-full btn-lift"
              style={{ background: 'var(--accent)', color: 'var(--accent-contrast)', border: '1px solid var(--accent-border)', cursor: 'pointer' }}>
              <Upload size={10} strokeWidth={2.5} />
              {uploading ? 'Enviando...' : 'Upload'}
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleUploadBaseline} />
          </div>
          {baseline ? (
            <a href={baseline} target="_blank" rel="noopener noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={baseline} alt="Referência" className="w-full object-cover object-top" style={{ height: 150 }} />
            </a>
          ) : (
            <div className="flex flex-col items-center justify-center gap-2" style={{ height: 150 }}>
              <Upload size={20} strokeWidth={1.5} style={{ color: 'var(--text-faint)' }} />
              <p className="text-xs text-center px-3" style={{ color: 'var(--text-faint)' }}>Faça upload da foto de como a página deve aparecer</p>
            </div>
          )}
        </div>

        <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--accent-soft)', border: '1px solid var(--accent-border)' }}>
          <div className="px-3 py-2 flex items-center gap-2" style={{ borderBottom: '1px solid var(--accent-border)' }}>
            <Eye size={11} strokeWidth={2} style={{ color: 'var(--accent)' }} />
            <span className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>Último audit</span>
          </div>
          {lastAudit ? (
            <a href={lastAudit} target="_blank" rel="noopener noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={lastAudit} alt="Último audit" className="w-full object-cover object-top" style={{ height: 150 }} />
            </a>
          ) : (
            <div className="flex flex-col items-center justify-center gap-2" style={{ height: 150 }}>
              <Eye size={20} strokeWidth={1.5} style={{ color: 'var(--text-faint)' }} />
              <p className="text-xs text-center px-3" style={{ color: 'var(--text-faint)' }}>Disponível após o próximo audit</p>
            </div>
          )}
        </div>
      </div>

      {/* Elements checklist */}
      <div>
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <p className="text-xs font-semibold mb-0.5" style={{ color: 'var(--text-muted)' }}>O que verificar nessa página</p>
            <p className="text-xs" style={{ color: 'var(--text-faint)' }}>Clique em Detectar — o Iris varre a página e marca os elementos automaticamente.</p>
          </div>
          <button type="button" onClick={detectElements} disabled={detecting}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold btn-lift shrink-0"
            style={{
              background: detecting ? 'var(--accent-soft)' : 'linear-gradient(135deg,rgba(167,139,250,0.25),rgba(167,139,250,0.2))',
              color: 'var(--accent)',
              border: '1px solid var(--accent-border)',
              cursor: detecting ? 'not-allowed' : 'pointer',
              boxShadow: detecting ? 'none' : '0 0 20px -6px var(--accent-glow)',
            }}>
            {detecting
              ? <><span className="animate-spin inline-block w-3 h-3 border-2 border-[var(--accent)] border-t-transparent rounded-full" />Detectando...</>
              : <><ScanSearch size={12} strokeWidth={2} /><Sparkles size={10} strokeWidth={2} />Detectar</>
            }
          </button>
        </div>
        {detectResult && (
          <div className="mb-3 px-4 py-2.5 rounded-2xl text-xs"
            style={{
              background: detectResult.startsWith('OK:') ? 'rgba(52,211,153,0.08)' : 'rgba(251,113,133,0.08)',
              border: `1px solid ${detectResult.startsWith('OK:') ? 'rgba(52,211,153,0.25)' : 'rgba(251,113,133,0.25)'}`,
              color: detectResult.startsWith('OK:') ? 'var(--low)' : 'var(--critical)',
            }}>
            {detectResult}
          </div>
        )}

        <div className="grid grid-cols-1 gap-2">
          {/* Predefined elements */}
          {PREDEFINED_ELEMENTS.map(el => {
            const isActive = activeKeys.has(el.label)
            const savedSel = allSelectors.find((s: LayoutSelector) => s.label === el.label)
            const sev = isActive && savedSel ? getSeverity(savedSel) : (el.defaultRequired ? 'critical' : 'medium')
            const ElementIcon = el.icon

            return (
              <div key={el.key} className="flex items-center gap-3 px-4 py-3 rounded-2xl transition-all"
                style={{
                  background: isActive ? sevBg(sev) : 'var(--bg-card)',
                  border: `1px solid ${isActive ? sevBorder(sev) : 'var(--border)'}`,
                  cursor: saving ? 'not-allowed' : 'default',
                }}>
                <button type="button" onClick={() => !saving && toggleElement(el)}
                  className="w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-all"
                  style={{
                    background: isActive ? sevColor(sev) : 'transparent',
                    border: `2px solid ${isActive ? sevColor(sev) : 'var(--border)'}`,
                    cursor: saving ? 'not-allowed' : 'pointer',
                  }}>
                  {isActive && <CheckCircle2 size={12} strokeWidth={3} style={{ color: 'var(--accent)' }} />}
                </button>

                <span className="text-sm flex-1 inline-flex items-center gap-2" style={{ color: isActive ? 'var(--text-base)' : 'var(--text-muted)' }}>
                  <ElementIcon size={14} />
                  {el.label}
                </span>

                {isActive && (<>
                  <select value={sev} onChange={e => setElementSeverity(el.label, e.target.value)}
                    style={{
                      background: sevBg(sev), color: sevColor(sev),
                      border: `1px solid ${sevBorder(sev)}`,
                      borderRadius: 999, padding: '3px 10px', fontSize: 11,
                      cursor: 'pointer', outline: 'none', fontFamily: 'inherit',
                    }}>
                    <option value="critical">Crítico</option>
                    <option value="medium">Médio</option>
                    <option value="low">Leve</option>
                  </select>
                  <button type="button" onClick={() => deleteElement(el.label)}
                    className="w-7 h-7 flex items-center justify-center rounded-full icon-shake btn-lift shrink-0"
                    style={{ color: 'var(--critical)', border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer' }}>
                    <Trash2 size={11} strokeWidth={2} />
                  </button>
                </>)}
              </div>
            )
          })}

          {/* Custom elements */}
          {customSelectors.map((cs: LayoutSelector) => {
            const sev = getSeverity(cs)
            return (
              <div key={cs.label} className="flex items-center gap-3 px-4 py-3 rounded-2xl transition-all"
                style={{ background: sevBg(sev), border: `1px solid ${sevBorder(sev)}` }}>
                <div className="w-5 h-5 rounded-md flex items-center justify-center shrink-0"
                  style={{ background: sevColor(sev), border: `2px solid ${sevColor(sev)}` }}>
                  <CheckCircle2 size={12} strokeWidth={3} style={{ color: 'var(--accent)' }} />
                </div>
                <span className="text-sm flex-1 inline-flex items-center gap-2" style={{ color: 'var(--text-base)' }}><Settings size={14} /> {cs.label}</span>
                <select value={sev} onChange={e => setElementSeverity(cs.label, e.target.value)}
                  style={{
                    background: sevBg(sev), color: sevColor(sev),
                    border: `1px solid ${sevBorder(sev)}`,
                    borderRadius: 999, padding: '3px 10px', fontSize: 11,
                    cursor: 'pointer', outline: 'none', fontFamily: 'inherit',
                  }}>
                  <option value="critical">Crítico</option>
                  <option value="medium">Médio</option>
                  <option value="low">Leve</option>
                </select>
                <button type="button" onClick={() => deleteElement(cs.label)}
                  className="w-7 h-7 flex items-center justify-center rounded-full icon-shake btn-lift shrink-0"
                  style={{ color: 'var(--critical)', border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer' }}>
                  <Trash2 size={11} strokeWidth={2} />
                </button>
              </div>
            )
          })}

          {/* Add custom element */}
          {addingCustom ? (
            <div className="px-4 py-4 rounded-2xl flex flex-col gap-2"
              style={{ border: '1px dashed var(--accent-border)', background: 'var(--accent-soft)' }}>
              <input type="text" value={customLabel} onChange={e => setCustomLabel(e.target.value)}
                placeholder="Nome do elemento (ex: FAQ, Depoimentos, Galeria...)"
                className="px-3 py-2 rounded-xl text-sm outline-none w-full"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-base)' }} />
              <p className="text-xs px-1" style={{ color: 'var(--text-faint)' }}>
                O seletor CSS é gerado automaticamente. Clique em Detectar depois para confirmar se o elemento existe na página.
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                <select value={customSev} onChange={e => setCustomSev(e.target.value)}
                  style={{
                    background: sevBg(customSev), color: sevColor(customSev),
                    border: `1px solid ${sevBorder(customSev)}`,
                    borderRadius: 999, padding: '6px 14px', fontSize: 12,
                    cursor: 'pointer', outline: 'none', fontFamily: 'inherit',
                  }}>
                  <option value="critical">Crítico</option>
                  <option value="medium">Médio</option>
                  <option value="low">Leve</option>
                </select>
                <button type="button" onClick={addCustomElement} disabled={!customLabel.trim() || saving}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold btn-lift flex-1"
                  style={{ background: 'var(--accent)', color: 'var(--accent-contrast)', border: '1px solid var(--accent-border)', cursor: !customLabel.trim() ? 'not-allowed' : 'pointer', opacity: !customLabel.trim() ? 0.5 : 1 }}>
                  <Plus size={11} strokeWidth={2.5} /> Salvar elemento
                </button>
                <button type="button" onClick={() => { setAddingCustom(false); setCustomLabel('') }}
                  className="px-3 py-2 rounded-full text-xs btn-lift"
                  style={{ color: 'var(--text-faint)', border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer' }}>
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setAddingCustom(true)}
              className="flex items-center justify-center gap-2 py-2.5 rounded-2xl text-xs font-medium btn-lift w-full"
              style={{ border: '1px dashed var(--border)', color: 'var(--text-faint)', background: 'transparent', cursor: 'pointer' }}>
              <Plus size={12} strokeWidth={2} /> Adicionar elemento personalizado
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── URL Section ──────────────────────────────────────────────────────────────

function UrlsSection({ site, initialUrls, layoutParams }: {
  site: Site
  initialUrls: SiteUrl[]
  layoutParams: Record<string, SiteUrlLayout>
}) {
  const supabase = createClient()
  const router   = useRouter()
  const [urls, setUrls]           = useState<SiteUrl[]>(initialUrls)
  const [newUrl, setNewUrl]       = useState('')
  const [newLabel, setNewLabel]   = useState('')
  const [isBlog, setIsBlog]       = useState(false)
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState('')
  const [addingTpl, setAddingTpl] = useState(false)
  const [tplLabel, setTplLabel]   = useState('')
  const [tplPath, setTplPath]     = useState('')

  const TPL_KEY = `iris-url-tpl-${site.id}`
  const [customTpls, setCustomTpls] = useState<{ label: string; path: string }[]>(() => {
    if (typeof window === 'undefined') return []
    try { return JSON.parse(localStorage.getItem(TPL_KEY) ?? '[]') } catch { return [] }
  })

  function saveCustomTpls(next: { label: string; path: string }[]) {
    setCustomTpls(next)
    localStorage.setItem(TPL_KEY, JSON.stringify(next))
  }

  function addCustomTpl() {
    if (!tplLabel.trim() || !tplPath.trim()) return
    const path = tplPath.startsWith('/') ? tplPath.trim() : '/' + tplPath.trim()
    saveCustomTpls([...customTpls, { label: tplLabel.trim(), path }])
    setTplLabel(''); setTplPath(''); setAddingTpl(false)
  }

  function removeCustomTpl(path: string) {
    saveCustomTpls(customTpls.filter(t => t.path !== path))
  }

  function applyTemplate(label: string, path: string, isBlogFlag = false) {
    setNewUrl(site.url.replace(/\/$/, '') + path)
    setNewLabel(label)
    setIsBlog(isBlogFlag)
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!newUrl.trim()) return
    setLoading(true); setError('')
    const { data, error } = await supabase.from('site_urls')
      .insert({ site_id: site.id, url: newUrl.trim(), label: newLabel.trim() || null, is_blog_sample: isBlog })
      .select().single()
    setLoading(false)
    if (error) { setError(error.message); return }
    setUrls(prev => [...prev, data])
    setNewUrl(''); setNewLabel(''); setIsBlog(false)
  }

  async function toggleActive(url: SiteUrl) {
    const { data } = await supabase.from('site_urls').update({ active: !url.active }).eq('id', url.id).select().single()
    if (data) setUrls(prev => prev.map(u => u.id === url.id ? data : u))
  }

  async function handleDelete(id: string) {
    await supabase.from('site_urls').delete().eq('id', id)
    setUrls(prev => prev.filter(u => u.id !== id))
  }

  const addedPaths = new Set(urls.map(u => { try { return new URL(u.url).pathname.replace(/\/$/, '') || '/' } catch { return '' } }))

  return (
    <section className="mb-10">
      <div className="flex items-center gap-2 mb-4">
        <Globe size={14} strokeWidth={2} style={{ color: 'var(--violet-primary)' }} />
        <p className="font-sans text-xs font-semibold tracking-widest uppercase" style={{ color: 'var(--text-faint)', fontFamily: MONO }}>
          URLs auditadas
        </p>
        <span className="font-sans text-xs px-2 py-0.5 rounded-full" style={{ background: `${site.color}15`, color: site.color, border: `1px solid ${site.color}30`, fontFamily: MONO }}>
          {urls.filter(u => u.active).length} ativas
        </span>
      </div>

      {/* Templates */}
      <div className="rounded-3xl p-5 mb-4" style={{ background: 'var(--accent-soft)', border: '1px solid var(--accent-border)' }}>
        <div className="flex items-center justify-between mb-3">
          <p className="font-sans text-xs font-semibold" style={{ color: 'var(--text-base)' }}>Atalhos de página</p>
          {!addingTpl && (
            <button type="button" onClick={() => setAddingTpl(true)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs btn-lift"
              style={{ background: 'var(--accent)', color: 'var(--accent-contrast)', border: '1px solid var(--accent-border)', cursor: 'pointer' }}>
              <Plus size={10} strokeWidth={2.5} /> Novo atalho
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {/* Predefined */}
          {URL_TEMPLATES.map(tpl => {
            const Icon = tpl.icon
            const done = addedPaths.has(tpl.path.replace(/\/$/, '') || '/')
            return (
              <button key={tpl.path} type="button" onClick={() => !done && applyTemplate(tpl.label, tpl.path, tpl.isBlog)} disabled={done}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium btn-lift icon-bounce"
                style={{
                  background: done ? 'rgba(52,211,153,0.1)' : 'var(--accent-soft)',
                  border: `1px solid ${done ? 'rgba(52,211,153,0.35)' : 'var(--accent-border)'}`,
                  color: done ? 'var(--low)' : 'var(--accent)',
                  cursor: done ? 'default' : 'pointer',
                }}>
                <Icon size={12} strokeWidth={2} />
                {tpl.label}
                {done && <CheckCircle2 size={11} strokeWidth={2.5} />}
                {tpl.isBlog && !done && <span style={{ background: 'var(--accent-soft)', color: 'var(--accent)', fontSize: 9, padding: '1px 5px', borderRadius: 4 }}>blog</span>}
              </button>
            )
          })}

          {/* Custom */}
          {customTpls.map(tpl => {
            const done = addedPaths.has(tpl.path.replace(/\/$/, '') || '/')
            return (
              <div key={tpl.path} className="flex items-center gap-1 pl-3 pr-1 py-1 rounded-full text-xs font-medium"
                style={{
                  background: done ? 'rgba(52,211,153,0.1)' : 'var(--accent-soft)',
                  border: `1px solid ${done ? 'rgba(52,211,153,0.35)' : 'var(--accent-border)'}`,
                  color: done ? 'var(--low)' : 'var(--accent)',
                }}>
                <button type="button" onClick={() => !done && applyTemplate(tpl.label, tpl.path)}
                  disabled={done} className="flex items-center gap-1.5" style={{ cursor: done ? 'default' : 'pointer', background: 'none', border: 'none', color: 'inherit', padding: 0 }}>
                  <Link2 size={11} strokeWidth={2} />
                  {tpl.label}
                  <span style={{ fontFamily: MONO, fontSize: 9, opacity: 0.7 }}>{tpl.path}</span>
                  {done && <CheckCircle2 size={10} strokeWidth={2.5} />}
                </button>
                <button type="button" onClick={() => removeCustomTpl(tpl.path)}
                  className="w-5 h-5 flex items-center justify-center rounded-full ml-0.5"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent)', cursor: 'pointer', border: 'none', flexShrink: 0 }}>
                  ×
                </button>
              </div>
            )
          })}
        </div>

        {/* Add custom template form */}
        {addingTpl && (
          <div className="mt-3 pt-3 flex flex-col gap-2" style={{ borderTop: '1px solid var(--accent-border)' }}>
            <div className="flex gap-2">
              <input type="text" value={tplLabel} onChange={e => setTplLabel(e.target.value)}
                placeholder="Label (ex: Loja, Sobre nós)" autoFocus
                className="flex-1 px-3 py-2 rounded-xl text-xs outline-none"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-base)' }} />
              <input type="text" value={tplPath} onChange={e => setTplPath(e.target.value)}
                placeholder="/caminho" onKeyDown={e => e.key === 'Enter' && addCustomTpl()}
                className="w-36 px-3 py-2 rounded-xl text-xs outline-none"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-base)', fontFamily: MONO }} />
            </div>
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => { setAddingTpl(false); setTplLabel(''); setTplPath('') }}
                className="px-3 py-1.5 rounded-full text-xs btn-lift"
                style={{ color: 'var(--text-muted)', border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer' }}>
                Cancelar
              </button>
              <button type="button" onClick={addCustomTpl} disabled={!tplLabel.trim() || !tplPath.trim()}
                className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold btn-lift"
                style={{ background: 'var(--accent)', color: 'var(--accent-contrast)', border: '1px solid var(--accent-border)', cursor: 'pointer', opacity: (!tplLabel.trim() || !tplPath.trim()) ? 0.5 : 1 }}>
                <Plus size={10} strokeWidth={2.5} /> Salvar atalho
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add form */}
      <form onSubmit={handleAdd} className="rounded-3xl p-5 mb-4 flex flex-col gap-3"
        style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: '0 2px 12px rgba(5,6,5,0.04)' }}>
        <p className="text-sm font-semibold" style={{ color: 'var(--text-base)' }}>Adicionar URL</p>
        <div className="flex flex-col sm:flex-row gap-2">
          <input type="url" value={newUrl} onChange={e => setNewUrl(e.target.value)}
            placeholder={`${site.url}/pagina`} required
            className="flex-1 px-4 py-3 rounded-2xl text-xs outline-none"
            style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-base)', fontFamily: MONO }} />
          <input type="text" value={newLabel} onChange={e => setNewLabel(e.target.value)} placeholder="Label"
            className="sm:w-32 px-4 py-3 rounded-2xl text-sm outline-none"
            style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-base)' }} />
        </div>
        <div className="flex items-center justify-between">
          <label className="font-sans flex items-center gap-2 text-xs cursor-pointer" style={{ color: 'var(--text-muted)' }}>
            <input type="checkbox" checked={isBlog} onChange={e => setIsBlog(e.target.checked)} className="w-4 h-4 accent-[var(--accent)]" />
            Post de blog exemplo
          </label>
          <button type="submit" disabled={loading || !newUrl}
            className="flex items-center gap-2 px-5 py-2 rounded-full text-xs font-semibold btn-lift icon-rise"
            style={{ background: !newUrl ? 'var(--accent-soft)' : 'var(--accent)', color: 'var(--accent-contrast)', border: 'none', cursor: !newUrl ? 'not-allowed' : 'pointer', opacity: !newUrl ? 0.5 : 1 }}>
            <Plus size={13} strokeWidth={2.5} />
            {loading ? 'Adicionando...' : 'Adicionar'}
          </button>
        </div>
        {error && <p className="font-sans text-xs" style={{ color: 'var(--critical)', fontFamily: MONO }}>{error}</p>}
      </form>

      {/* URL list */}
      {urls.length === 0 ? (
        <div className="rounded-3xl p-10 text-center" style={{ background: 'var(--bg-card)', border: '1px dashed var(--border)' }}>
          <Globe size={24} strokeWidth={1.5} className="mx-auto mb-3" style={{ color: 'var(--text-faint)' }} />
          <p className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>Nenhuma URL cadastrada</p>
          <p className="font-sans text-xs mt-1" style={{ color: 'var(--text-faint)' }}>Use os atalhos acima ou adicione manualmente.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {urls.map(url => (
            <UrlCard key={url.id} url={url} layout={layoutParams[url.id]}
              onToggle={toggleActive} onDelete={handleDelete} />
          ))}
        </div>
      )}

      <div className="mt-4 flex justify-end">
        <button onClick={() => router.push(`/sites/${site.id}`)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium btn-lift icon-rise"
          style={{ background: `${site.color}12`, color: site.color, border: `1px solid ${site.color}30`, cursor: 'pointer' }}>
          Ver página do site <ExternalLink size={11} strokeWidth={2} />
        </button>
      </div>
    </section>
  )
}

// ─── Official slot ────────────────────────────────────────────────────────────

function OfficialSlot({ type, site, existing, onSaved, onDeleted }: {
  type: string; site: Site; existing: SiteExpectedLink | undefined
  onSaved: (l: SiteExpectedLink) => void; onDeleted: (id: string) => void
}) {
  const supabase = createClient()
  const def      = OFFICIAL_DEFS[type as keyof typeof OFFICIAL_DEFS]
  const Icon     = def.icon
  const [editing, setEditing]   = useState(!existing)
  const [inputUrl, setInputUrl] = useState(existing?.expected_url ?? '')
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')
  const isSet = !!existing && !editing

  async function handleSave() {
    if (!inputUrl.trim()) return
    setLoading(true); setError('')
    if (existing) {
      const { data, error: err } = await supabase.from('site_expected_links')
        .update({ expected_url: inputUrl.trim() }).eq('id', existing.id).select().single()
      setLoading(false)
      if (err) { setError(err.message); return }
      onSaved(data as SiteExpectedLink)
    } else {
      const { data, error: err } = await supabase.from('site_expected_links')
        .insert({ site_id: site.id, type: type as ExpectedLinkType, label: def.label, expected_url: inputUrl.trim() })
        .select().single()
      setLoading(false)
      if (err) { setError(err.message); return }
      onSaved(data as SiteExpectedLink)
    }
    setEditing(false)
  }

  async function handleDelete() {
    if (!existing) return
    await supabase.from('site_expected_links').delete().eq('id', existing.id)
    onDeleted(existing.id); setInputUrl(''); setEditing(true)
  }

  return (
    <div className="flex items-center gap-4 px-5 py-4 rounded-2xl transition-all"
      style={{
        background: isSet ? `${def.color}08` : 'var(--bg-card)',
        border: `1.5px solid ${isSet ? def.color + '30' : 'var(--border)'}`,
        borderLeft: `3px solid ${isSet ? def.color : 'var(--border-subtle)'}`,
      }}>

      {/* Icon */}
      <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 icon-bounce"
        style={{ background: `${def.color}15`, color: def.color }}>
        <Icon size={16} strokeWidth={2} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-sans text-xs font-semibold" style={{ color: isSet ? def.color : 'var(--text-muted)', fontFamily: MONO }}>{def.label}</span>
          {isSet
            ? <span className="font-sans text-xs px-2 py-0.5 rounded-full inline-flex items-center gap-1" style={{ background: `${def.color}15`, color: def.color, border: `1px solid ${def.color}25` }}><CheckCircle2 size={11} /> definido</span>
            : <span className="font-sans text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--accent-soft)', color: 'var(--accent)', border: '1px solid var(--accent-border)' }}>não cadastrado</span>
          }
        </div>

        {isSet ? (
          <a href={existing!.expected_url} target="_blank" rel="noopener noreferrer"
            className="font-sans text-xs truncate block hover:underline" style={{ color: 'var(--text-faint)', fontFamily: MONO }}>
            {existing!.expected_url}
          </a>
        ) : (
          <div className="flex gap-2 mt-2">
            <input type="url" value={inputUrl} onChange={e => setInputUrl(e.target.value)}
              placeholder={def.placeholder} onKeyDown={e => e.key === 'Enter' && handleSave()}
              className="flex-1 px-3 py-2 rounded-xl text-xs outline-none"
              style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-base)', fontFamily: MONO }} />
            <button onClick={handleSave} disabled={loading || !inputUrl.trim()}
              className="px-4 py-2 rounded-full text-xs font-semibold btn-lift shrink-0"
              style={{ background: def.color, color: '#050605', border: 'none', opacity: !inputUrl.trim() ? 0.4 : 1, cursor: !inputUrl.trim() ? 'not-allowed' : 'pointer' }}>
              {loading ? '...' : 'Salvar'}
            </button>
          </div>
        )}
        {error && <p className="font-sans text-xs mt-1" style={{ color: 'var(--critical)', fontFamily: MONO }}>{error}</p>}
      </div>

      {isSet && (
        <div className="flex items-center gap-1.5 shrink-0">
          <button onClick={() => { setInputUrl(existing!.expected_url); setEditing(true) }}
            className="font-sans px-3 py-1.5 rounded-full text-xs btn-lift"
            style={{ color: 'var(--text-muted)', border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer' }}>
            Editar
          </button>
          <button onClick={handleDelete}
            className="w-8 h-8 flex items-center justify-center rounded-full icon-shake btn-lift"
            style={{ color: 'var(--critical)', border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer' }}>
            <Trash2 size={13} strokeWidth={2} />
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Expected links section ───────────────────────────────────────────────────

function ExpectedLinksSection({ site, initialExpected }: { site: Site; initialExpected: SiteExpectedLink[] }) {
  const supabase = createClient()
  const [links, setLinks]   = useState<SiteExpectedLink[]>(initialExpected)
  const [type, setType]     = useState<ExpectedLinkType>('facebook')
  const [label, setLabel]   = useState('')
  const [url, setUrl]       = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError]   = useState('')

  const officialLinks = Object.fromEntries(
    Object.keys(OFFICIAL_DEFS).map(t => [t, links.find(l => l.type === t)])
  ) as Record<string, SiteExpectedLink | undefined>

  const otherLinks = links.filter(l => !OFFICIAL_DEFS[l.type as keyof typeof OFFICIAL_DEFS])
  const definedCount = Object.values(officialLinks).filter(Boolean).length

  function handleOfficialSaved(link: SiteExpectedLink) {
    setLinks(prev => prev.find(l => l.id === link.id) ? prev.map(l => l.id === link.id ? link : l) : [...prev, link])
  }

  async function handleAddOther(e: React.FormEvent) {
    e.preventDefault()
    if (!url.trim() || !label.trim()) return
    setLoading(true); setError('')
    const { data, error } = await supabase.from('site_expected_links')
      .insert({ site_id: site.id, type, label: label.trim(), expected_url: url.trim() }).select().single()
    setLoading(false)
    if (error) { setError(error.message); return }
    setLinks(prev => [...prev, data as SiteExpectedLink])
    setLabel(''); setUrl('')
  }

  async function handleDeleteOther(id: string) {
    await supabase.from('site_expected_links').delete().eq('id', id)
    setLinks(prev => prev.filter(l => l.id !== id))
  }

  return (
    <section>
      <div className="flex items-center gap-2 mb-1">
        <Zap size={14} strokeWidth={2} style={{ color: 'var(--accent)' }} />
        <p className="font-sans text-xs font-semibold tracking-widest uppercase" style={{ color: 'var(--text-faint)', fontFamily: MONO }}>
          Parâmetros de links
        </p>
        <span className="font-sans text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--accent-soft)', color: 'var(--accent)', border: '1px solid var(--accent-border)' }}>
          gabarito
        </span>
      </div>
      <p className="font-sans text-xs mb-5" style={{ color: 'var(--text-faint)' }}>
        Links corretos do site. O Iris gera issue crítico se encontrar algo diferente na auditoria.
      </p>

      {/* Progress */}
      <div className="flex items-center gap-3 mb-5">
        <div className="flex-1 h-1.5 rounded-full" style={{ background: 'var(--border-subtle)' }}>
          <div className="h-1.5 rounded-full transition-all duration-500"
            style={{ width: `${(definedCount / 3) * 100}%`, background: definedCount === 3 ? 'var(--low)' : 'var(--accent)', boxShadow: definedCount === 3 ? '0 0 8px rgba(52,211,153,0.5)' : 'none' }} />
        </div>
        <span className="font-sans text-xs shrink-0 font-semibold" style={{ color: definedCount === 3 ? 'var(--low)' : 'var(--accent)', fontFamily: MONO }}>
          {definedCount}/3
        </span>
      </div>

      {/* Official slots */}
      <div className="flex flex-col gap-3 mb-8">
        {Object.keys(OFFICIAL_DEFS).map(officialType => (
          <OfficialSlot key={officialType} type={officialType} site={site}
            existing={officialLinks[officialType]}
            onSaved={handleOfficialSaved}
            onDeleted={id => setLinks(prev => prev.filter(l => l.id !== id))} />
        ))}
      </div>

      {/* Other links */}
      <div className="border-t pt-6" style={{ borderColor: 'var(--border-subtle)' }}>
        <p className="font-sans text-xs font-semibold tracking-widest uppercase mb-4" style={{ color: 'var(--text-faint)', fontFamily: MONO }}>
          Outros links
        </p>

        {otherLinks.length > 0 && (
          <div className="flex flex-col gap-2 mb-4">
            {otherLinks.map(link => {
              const def = OTHER_TYPES.find(t => t.value === link.type)
              const Icon = def?.icon ?? Link2
              const color = def?.color ?? 'var(--accent)'
              return (
                <div key={link.id} className="flex items-center gap-3 px-5 py-3 rounded-2xl"
                  style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderLeft: `3px solid ${color}` }}>
                  <Icon size={14} strokeWidth={2} style={{ color, flexShrink: 0 }} />
                  <div className="flex-1 min-w-0">
                    <span className="text-xs font-semibold" style={{ color: 'var(--text-base)' }}>{link.label}</span>
                    <p className="font-sans text-xs truncate mt-0.5" style={{ color: 'var(--text-faint)', fontFamily: MONO }}>{link.expected_url}</p>
                  </div>
                  <button onClick={() => handleDeleteOther(link.id)}
                    className="w-8 h-8 flex items-center justify-center rounded-full icon-shake btn-lift shrink-0"
                    style={{ color: 'var(--critical)', border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer' }}>
                    <Trash2 size={13} strokeWidth={2} />
                  </button>
                </div>
              )
            })}
          </div>
        )}

        <form onSubmit={handleAddOther} className="rounded-3xl p-5 flex flex-col gap-3"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
          <div className="flex flex-wrap gap-2">
            {OTHER_TYPES.map(t => {
              const Icon = t.icon
              return (
                <button key={t.value} type="button" onClick={() => { setType(t.value); setUrl('') }}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium btn-lift icon-bounce"
                  style={{
                    background: type === t.value ? `${t.color}18` : 'transparent',
                    border: `1px solid ${type === t.value ? t.color : 'var(--border-subtle)'}`,
                    color: type === t.value ? t.color : 'var(--text-faint)', cursor: 'pointer',
                  }}>
                  <Icon size={12} strokeWidth={2} /> {t.label}
                </button>
              )
            })}
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input type="text" value={label} onChange={e => setLabel(e.target.value)}
              placeholder="Nome do link" required
              className="sm:w-40 px-4 py-3 rounded-2xl text-sm outline-none"
              style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-base)' }} />
            <input type="url" value={url} onChange={e => setUrl(e.target.value)}
              placeholder={OTHER_TYPES.find(t => t.value === type)?.placeholder ?? ''} required
              className="flex-1 px-4 py-3 rounded-2xl text-xs outline-none"
              style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-base)', fontFamily: MONO }} />
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={loading || !url || !label}
              className="flex items-center gap-2 px-5 py-2 rounded-full text-xs font-semibold btn-lift icon-rise"
              style={{ background: 'var(--accent)', color: 'var(--accent-contrast)', border: '1px solid var(--accent-border)', opacity: (!url || !label) ? 0.5 : 1, cursor: loading ? 'not-allowed' : 'pointer' }}>
              <Plus size={13} strokeWidth={2.5} />
              {loading ? 'Salvando...' : 'Adicionar link'}
            </button>
          </div>
          {error && <p className="font-sans text-xs" style={{ color: 'var(--critical)', fontFamily: MONO }}>{error}</p>}
        </form>
      </div>
    </section>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function AdminUrlsClient({ site, urls, expectedLinks, layoutParams, embedded }: Props) {
  const body = (
    <>
      {!embedded && (
        <div className="flex items-center gap-3 mb-8">
          <Link href="/admin/sites"
            className="flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-full btn-lift icon-bounce"
            style={{ color: 'var(--text-faint)', border: '1px solid var(--border)', background: 'transparent' }}>
            <ArrowLeft size={13} strokeWidth={2} /> Sites
          </Link>
          <ChevronRight size={14} style={{ color: 'var(--border)' }} />
          <div className="w-3 h-3 rounded-full shrink-0" style={{ background: site.color, boxShadow: `0 0 8px ${site.color}` }} />
          <h1 className="text-xl font-semibold" style={{ color: 'var(--text-base)' }}>{site.name}</h1>
        </div>
      )}

      <UrlsSection site={site} initialUrls={urls} layoutParams={layoutParams} />

      <div className="h-px my-8" style={{ background: 'var(--border)' }} />

      <ExpectedLinksSection site={site} initialExpected={expectedLinks} />
    </>
  )

  if (embedded) return body
  return <div className="iris-admin">{body}</div>
}
