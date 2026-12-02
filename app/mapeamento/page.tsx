'use client'

import { useState, useEffect, useCallback } from 'react'

const DRAFT_KEY = 'iris_mapping_draft_v_final'

type ElementItem = {
  id: string
  element_name: string
  element_type: string
  expected_url: string
  element_purpose: string
  required: string
}

type PageItem = {
  id: string
  page_name: string
  page_url: string
  importance_level: string
  page_type: string
  impacts: string[]
  customImpacts: string[]
  behaviors: string[]
  customBehaviors: string[]
  must_exist: string
  must_work: string
  cannot_happen: string
  notes: string
  elements: ElementItem[]
}

const IMPACT_OPTIONS = ['Vendas', 'Leads', 'SEO ou Google', 'Atendimento', 'Institucional', 'Navegação do site', 'Campanhas', 'Parceiros']
const BEHAVIOR_OPTIONS = ['Não pode sumir', 'Não pode mudar URL', 'Não pode quebrar layout', 'Não pode perder rastreamento', 'Não pode ficar sem CTA', 'Não pode direcionar errado', 'Não pode ficar invisível no mobile', 'Não pode perder botão de WhatsApp']
const IMPORTANCE_OPTIONS = ['Muito alta', 'Alta', 'Média', 'Baixa']
const PAGE_TYPE_OPTIONS = ['Home', 'Blog', 'Página de passeio', 'Landing page', 'Contato', 'Benefícios ou parceiros', 'Institucional', 'Outra']
const ELEMENT_TYPE_OPTIONS = ['Card', 'Botão', 'Banner', 'Menu', 'Link', 'CTA', 'Outro']

function newElement(): ElementItem {
  return { id: crypto.randomUUID(), element_name: '', element_type: 'Card', expected_url: '', element_purpose: '', required: 'Sim' }
}

function newPage(): PageItem {
  return {
    id: crypto.randomUUID(),
    page_name: '', page_url: '',
    importance_level: 'Muito alta', page_type: 'Home',
    impacts: [], customImpacts: [],
    behaviors: [], customBehaviors: [],
    must_exist: '', must_work: '', cannot_happen: '', notes: '',
    elements: [newElement()],
  }
}

function exportTxt(pages: PageItem[]) {
  let text = 'IRIS, MAPEAMENTO DE PARÂMETROS\n\n'
  pages.forEach((p, index) => {
    text += `PÁGINA ${index + 1}\n`
    text += `Nome: ${p.page_name}\n`
    text += `URL: ${p.page_url}\n`
    text += `Importância: ${p.importance_level}\n`
    text += `Tipo: ${p.page_type}\n`
    text += `Impactos: ${[...p.impacts, ...p.customImpacts].join(', ')}\n`
    text += `Comportamentos críticos: ${[...p.behaviors, ...p.customBehaviors].join(', ')}\n\n`
    text += `O que precisa existir:\n${p.must_exist}\n\n`
    text += `O que precisa funcionar:\n${p.must_work}\n\n`
    text += `O que não pode acontecer:\n${p.cannot_happen}\n\n`
    text += `Elementos importantes:\n`
    p.elements.forEach((e, i) => {
      text += `Elemento ${i + 1}\n`
      text += `Nome: ${e.element_name}\n`
      text += `Tipo: ${e.element_type}\n`
      text += `URL esperada: ${e.expected_url}\n`
      text += `Função: ${e.element_purpose}\n`
      text += `Obrigatório: ${e.required}\n\n`
    })
    text += `Observações:\n${p.notes}\n`
    text += `\n========================================\n\n`
  })
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'iris-mapeamento-parametros.txt'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function ElementCard({ el, showRemove, onChange, onRemove }: {
  el: ElementItem
  showRemove: boolean
  onChange: (updated: ElementItem) => void
  onRemove: () => void
}) {
  const u = (field: keyof ElementItem) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    onChange({ ...el, [field]: e.target.value })

  return (
    <div className="element-card">
      <div className="element-top">
        <h4>Elemento importante</h4>
        {showRemove && <button className="danger" type="button" onClick={onRemove}>Remover elemento</button>}
      </div>

      <div className="grid">
        <div className="field">
          <label>Nome do elemento</label>
          <input value={el.element_name} onChange={u('element_name')} placeholder="Ex: Card seguro viagem" />
        </div>
        <div className="field">
          <label>Tipo do elemento</label>
          <select value={el.element_type} onChange={u('element_type')}>
            {ELEMENT_TYPE_OPTIONS.map(o => <option key={o}>{o}</option>)}
          </select>
        </div>
      </div>

      <div className="field">
        <label>Para onde ele deve direcionar?</label>
        <p className="help">Coloque a URL correta que esse elemento deve abrir.</p>
        <input value={el.expected_url} onChange={u('expected_url')} placeholder="https://..." />
      </div>

      <div className="field">
        <label>O que esse elemento faz?</label>
        <textarea value={el.element_purpose} onChange={u('element_purpose')} placeholder="Ex: direciona para atendimento, parceiro, compra ou página interna." />
      </div>

      <div className="field">
        <label>Esse elemento é obrigatório?</label>
        <select value={el.required} onChange={u('required')}>
          <option>Sim</option>
          <option>Não</option>
        </select>
      </div>
    </div>
  )
}

function PageCard({ page, index, showRemove, onChange, onRemove }: {
  page: PageItem
  index: number
  showRemove: boolean
  onChange: (updated: PageItem) => void
  onRemove: () => void
}) {
  const [customImpactInput, setCustomImpactInput] = useState('')
  const [customBehaviorInput, setCustomBehaviorInput] = useState('')

  const u = (field: keyof PageItem) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    onChange({ ...page, [field]: e.target.value })

  const toggleImpact = (val: string) => {
    const impacts = page.impacts.includes(val) ? page.impacts.filter(v => v !== val) : [...page.impacts, val]
    onChange({ ...page, impacts })
  }

  const toggleBehavior = (val: string) => {
    const behaviors = page.behaviors.includes(val) ? page.behaviors.filter(v => v !== val) : [...page.behaviors, val]
    onChange({ ...page, behaviors })
  }

  const addCustomImpact = () => {
    const val = customImpactInput.trim()
    if (!val) return
    onChange({ ...page, customImpacts: [...page.customImpacts, val], impacts: [...page.impacts, val] })
    setCustomImpactInput('')
  }

  const addCustomBehavior = () => {
    const val = customBehaviorInput.trim()
    if (!val) return
    onChange({ ...page, customBehaviors: [...page.customBehaviors, val], behaviors: [...page.behaviors, val] })
    setCustomBehaviorInput('')
  }

  const updateElement = (i: number, updated: ElementItem) => {
    const elements = page.elements.map((e, idx) => idx === i ? updated : e)
    onChange({ ...page, elements })
  }

  const removeElement = (i: number) => {
    onChange({ ...page, elements: page.elements.filter((_, idx) => idx !== i) })
  }

  const addElement = () => {
    onChange({ ...page, elements: [...page.elements, newElement()] })
  }

  return (
    <section className="page-card">
      <div className="page-top">
        <div>
          <div className="badge">Página {index + 1}</div>
          <h3 className="page-title">Página importante</h3>
        </div>
        {showRemove && <button className="danger remove-page" type="button" onClick={onRemove}>Remover página</button>}
      </div>

      <div className="grid">
        <div className="field">
          <label>Nome da página</label>
          <input value={page.page_name} onChange={u('page_name')} placeholder="Ex: Post modelo do blog" />
        </div>
        <div className="field">
          <label>URL da página</label>
          <input value={page.page_url} onChange={u('page_url')} placeholder="https://..." />
        </div>
      </div>

      <div className="grid">
        <div className="field">
          <label>Nível de importância</label>
          <p className="help">Ajuda a priorizar erros e alertas.</p>
          <select value={page.importance_level} onChange={u('importance_level')}>
            {IMPORTANCE_OPTIONS.map(o => <option key={o}>{o}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Tipo de página</label>
          <p className="help">Escolha o tipo mais próximo.</p>
          <select value={page.page_type} onChange={u('page_type')}>
            {PAGE_TYPE_OPTIONS.map(o => <option key={o}>{o}</option>)}
          </select>
        </div>
      </div>

      <div className="field">
        <label>Essa página impacta o quê?</label>
        <p className="help">Marque todos os impactos que fazem sentido.</p>
        <div className="check-grid">
          {IMPACT_OPTIONS.map(opt => (
            <label key={opt} className="check">
              <input type="checkbox" checked={page.impacts.includes(opt)} onChange={() => toggleImpact(opt)} />
              {opt}
            </label>
          ))}
          {page.customImpacts.map(opt => (
            <label key={opt} className="check">
              <input type="checkbox" checked={page.impacts.includes(opt)} onChange={() => toggleImpact(opt)} />
              {opt}
            </label>
          ))}
        </div>
        {page.customImpacts.length > 0 && (
          <div className="tag-list">
            {page.customImpacts.map(t => <div key={t} className="tag">{t}</div>)}
          </div>
        )}
        <div className="custom-row">
          <input
            value={customImpactInput}
            onChange={e => setCustomImpactInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addCustomImpact()}
            placeholder="Adicionar outro impacto"
          />
          <button className="secondary" type="button" onClick={addCustomImpact}>Adicionar impacto</button>
        </div>
      </div>

      <div className="field">
        <label>Comportamentos críticos</label>
        <p className="help">Marque o que não pode acontecer com essa página ou seus elementos.</p>
        <div className="check-grid">
          {BEHAVIOR_OPTIONS.map(opt => (
            <label key={opt} className="check">
              <input type="checkbox" checked={page.behaviors.includes(opt)} onChange={() => toggleBehavior(opt)} />
              {opt}
            </label>
          ))}
          {page.customBehaviors.map(opt => (
            <label key={opt} className="check">
              <input type="checkbox" checked={page.behaviors.includes(opt)} onChange={() => toggleBehavior(opt)} />
              {opt}
            </label>
          ))}
        </div>
        {page.customBehaviors.length > 0 && (
          <div className="tag-list">
            {page.customBehaviors.map(t => <div key={t} className="tag">{t}</div>)}
          </div>
        )}
        <div className="custom-row">
          <input
            value={customBehaviorInput}
            onChange={e => setCustomBehaviorInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addCustomBehavior()}
            placeholder="Adicionar outro comportamento crítico"
          />
          <button className="secondary" type="button" onClick={addCustomBehavior}>Adicionar comportamento</button>
        </div>
      </div>

      <div className="field">
        <label>O que obrigatoriamente precisa existir nessa página?</label>
        <p className="help">Ex: menu, CTA, formulário, banner, botão de WhatsApp.</p>
        <textarea value={page.must_exist} onChange={u('must_exist')} placeholder="Escreva aqui..." />
      </div>

      <div className="field">
        <label>O que obrigatoriamente precisa funcionar?</label>
        <p className="help">Ex: links, botões, cards, formulários, menu.</p>
        <textarea value={page.must_work} onChange={u('must_work')} placeholder="Escreva aqui..." />
      </div>

      <div className="field">
        <label>O que não pode acontecer nessa página?</label>
        <p className="help">Ex: botão quebrado, link errado, card sumir, banner antigo aparecer.</p>
        <textarea value={page.cannot_happen} onChange={u('cannot_happen')} placeholder="Escreva aqui..." />
      </div>

      <div className="field">
        <label>Elementos importantes para monitorar</label>
        <p className="help">Cadastre botões, cards, banners, menus, links e CTAs importantes.</p>
        <div className="elements">
          {page.elements.map((el, i) => (
            <ElementCard
              key={el.id}
              el={el}
              showRemove={page.elements.length > 1}
              onChange={updated => updateElement(i, updated)}
              onRemove={() => removeElement(i)}
            />
          ))}
        </div>
        <button className="secondary add-element" type="button" onClick={addElement}>
          Adicionar elemento importante
        </button>
      </div>

      <div className="field">
        <label>Observações</label>
        <p className="help">Ex: aparece apenas no mobile, muda em campanhas, só aparece em datas específicas.</p>
        <textarea value={page.notes} onChange={u('notes')} placeholder="Escreva aqui..." />
      </div>
    </section>
  )
}

export default function MapeamentoPage() {
  const [pages, setPages] = useState<PageItem[]>([newPage()])
  const [saved, setSaved] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const raw = localStorage.getItem(DRAFT_KEY)
        if (raw) {
          const parsed = JSON.parse(raw)
          if (Array.isArray(parsed) && parsed.length > 0) setPages(parsed)
        }
      } catch {}
      setLoaded(true)
    })
  }, [])

  const saveDraft = useCallback((pgs: PageItem[], showAlert = false) => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(pgs))
      if (showAlert) { setSaved(true); setTimeout(() => setSaved(false), 2500) }
    } catch {}
  }, [])

  const updatePage = (i: number, updated: PageItem) => {
    const next = pages.map((p, idx) => idx === i ? updated : p)
    setPages(next)
    saveDraft(next)
  }

  const addPage = () => {
    const next = [...pages, newPage()]
    setPages(next)
    saveDraft(next)
    setTimeout(() => {
      const cards = document.querySelectorAll('.page-card')
      cards[cards.length - 1]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 100)
  }

  const removePage = (i: number) => {
    if (pages.length <= 1) { alert('Mantenha pelo menos uma página.'); return }
    const next = pages.filter((_, idx) => idx !== i)
    setPages(next)
    saveDraft(next)
  }

  if (!loaded) return null

  return (
    <>
      <style>{`
        .mapeamento-root{
          --bg:#FFFFFF;
          --card:#FFFFFF;
          --text:#050605;
          --muted:#050605;
          --violet:#a78bfa;
          --violet-dark:#8b5cf6;
          --violet-soft:#FFFFFF;
          --border:#FFFFFF;
          --danger:#fb7185;
          --danger-bg:#FFFFFF;
        }
        .mapeamento-root{
          margin:0;
          font-family:Inter,Arial,Helvetica,sans-serif;
          background:linear-gradient(135deg,#FFFFFF 0%,var(--bg) 100%);
          color:var(--text);
          line-height:1.5;
          min-height:100vh;
        }
        .mapeamento-main{
          width:100%;
          max-width:960px;
          margin:0 auto;
          padding:18px 14px 80px;
        }
        .hero{
          background:#050605;
          color:#FFFFFF;
          border-radius:24px;
          padding:24px;
          margin-bottom:16px;
        }
        .kicker{
          color:var(--violet);
          font-size:12px;
          letter-spacing:3px;
          text-transform:uppercase;
          font-weight:800;
          margin-bottom:8px;
        }
        .mapeamento-root h1{
          margin:0 0 12px;
          font-size:34px;
          line-height:1.08;
        }
        .hero p{margin:0;color:#FFFFFF;font-size:16px;}
        .card{
          background:var(--card);
          border:1px solid var(--border);
          border-radius:22px;
          padding:18px;
          margin-bottom:16px;
          box-shadow:0 10px 30px rgba(167,139,250,.08);
        }
        .card h2{margin:0 0 8px;font-size:23px;}
        .card p{margin:8px 0;}
        .muted{color:var(--muted);}
        .page-card{
          background:#FFFFFF;
          border:1px solid var(--border);
          border-radius:24px;
          padding:18px;
          margin-bottom:18px;
          box-shadow:0 10px 30px rgba(167,139,250,.08);
        }
        .page-top{
          display:flex;
          justify-content:space-between;
          align-items:flex-start;
          gap:10px;
          margin-bottom:12px;
        }
        .badge{
          display:inline-block;
          background:var(--violet-soft);
          color:var(--violet-dark);
          padding:8px 12px;
          border-radius:999px;
          font-weight:800;
          font-size:13px;
          margin-bottom:8px;
        }
        .page-title{margin:0;font-size:23px;}
        .grid{
          display:grid;
          grid-template-columns:1fr 1fr;
          gap:12px;
        }
        .field{margin-top:14px;}
        .mapeamento-root label:not(.check){
          display:block;
          font-weight:800;
          margin-bottom:6px;
          color:var(--violet);
        }
        .help{
          font-size:13px;
          color:var(--muted);
          margin:-2px 0 8px;
        }
        .mapeamento-root input:not([type=checkbox]),
        .mapeamento-root textarea,
        .mapeamento-root select{
          width:100%;
          border:2px solid var(--border);
          background:#FFFFFF;
          color:var(--text);
          border-radius:14px;
          padding:13px;
          font-size:16px;
          outline:none;
          font-family:inherit;
        }
        .mapeamento-root textarea{min-height:104px;resize:vertical;}
        .mapeamento-root input:focus,
        .mapeamento-root textarea:focus,
        .mapeamento-root select:focus{
          border-color:var(--violet);
          box-shadow:0 0 0 4px rgba(167,139,250,.12);
        }
        .check-grid{
          display:grid;
          grid-template-columns:1fr 1fr;
          gap:10px;
          margin-top:8px;
        }
        .check{
          display:flex;
          align-items:center;
          gap:8px;
          border:2px solid var(--border);
          background:#FFFFFF;
          border-radius:14px;
          padding:11px;
          font-weight:700;
          cursor:pointer;
        }
        .check input[type=checkbox]{
          width:auto;
          accent-color:var(--violet);
          border:none;
          background:none;
          box-shadow:none;
          padding:0;
        }
        .custom-row{
          display:grid;
          grid-template-columns:1fr auto;
          gap:8px;
          margin-top:10px;
        }
        .tag-list{
          display:flex;
          flex-wrap:wrap;
          gap:8px;
          margin-top:10px;
        }
        .tag{
          background:var(--violet-soft);
          color:var(--violet-dark);
          padding:8px 11px;
          border-radius:999px;
          font-weight:800;
          font-size:13px;
        }
        .element-card{
          border:1px dashed var(--violet);
          background:#FFFFFF;
          border-radius:18px;
          padding:16px;
          margin-top:12px;
        }
        .add-element{
          margin-top:18px;
          display:block;
          width:100%;
        }
        .element-top{
          display:flex;
          justify-content:space-between;
          align-items:center;
          gap:8px;
          margin-bottom:8px;
        }
        .element-top h4{margin:0;font-size:18px;}
        .actions{
          display:grid;
          grid-template-columns:1fr 1fr;
          gap:10px;
          background:#FFFFFF;
          border:1px solid var(--border);
          border-radius:20px;
          padding:12px;
          margin-top:18px;
        }
        .mapeamento-root button{
          border:0;
          border-radius:999px;
          padding:13px 16px;
          font-size:15px;
          font-weight:900;
          cursor:pointer;
          font-family:inherit;
        }
        .primary{
          background:linear-gradient(135deg,var(--violet),var(--violet-dark));
          color:#FFFFFF;
        }
        .secondary{
          background:var(--violet-soft);
          color:var(--violet-dark);
        }
        .danger{
          background:var(--danger-bg);
          color:var(--danger);
        }
        .mapeamento-footer{
          margin-top:32px;
          text-align:center;
          font-size:14px;
          color:var(--muted);
        }
        .mapeamento-footer strong{color:var(--text);}
        .saved-toast{
          position:fixed;
          bottom:24px;
          right:24px;
          background:#050605;
          color:#FFFFFF;
          padding:12px 20px;
          border-radius:999px;
          font-weight:800;
          font-size:14px;
          box-shadow:0 4px 20px rgba(5,6,5,.15);
          z-index:9999;
          animation:fadeIn .2s ease;
        }
        @keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
        @media(max-width:720px){
          .mapeamento-main{padding:14px 10px 60px;}
          .mapeamento-root h1{font-size:29px;}
          .hero,.card,.page-card{border-radius:20px;padding:16px;}
          .grid,.check-grid,.actions,.custom-row{grid-template-columns:1fr;}
          .page-top,.element-top{flex-direction:column;align-items:stretch;}
          .mapeamento-root button{width:100%;}
        }
        @media print{
          .actions,.remove-page,.remove-element,.add-element,.custom-row,.saved-toast{display:none!important;}
          .mapeamento-root{background:#FFFFFF;}
          .hero{background:#050605;color:#FFFFFF;border:1px solid #050605;}
          .hero p,.kicker{color:#050605;}
          .card,.page-card{box-shadow:none;break-inside:avoid;}
        }
      `}</style>

      <div className="mapeamento-root">
        <main className="mapeamento-main">
          <section className="hero">
            <div className="kicker">Projeto Iris</div>
            <h1>Mapeamento de parâmetros para auditoria</h1>
            <p>Este arquivo serve para definir quais páginas, elementos, links e prioridades precisam ser monitorados pelo Iris. Preencha com linguagem simples.</p>
          </section>

          <section className="card">
            <h2>Como preencher</h2>
            <p className="muted">A ideia é transformar o conhecimento da equipe em regras para a plataforma. Não precisa falar em código, seletor, HTML ou termos técnicos.</p>
            <p>Exemplos: &quot;o botão do WhatsApp precisa funcionar&quot;, &quot;o card do seguro viagem não pode sumir&quot;, &quot;o menu precisa apontar para a página correta&quot;.</p>
          </section>

          <div id="pages">
            {pages.map((page, i) => (
              <PageCard
                key={page.id}
                page={page}
                index={i}
                showRemove={pages.length > 1}
                onChange={updated => updatePage(i, updated)}
                onRemove={() => removePage(i)}
              />
            ))}
          </div>

          <section className="actions">
            <button className="primary" type="button" onClick={addPage}>Adicionar nova página</button>
            <button className="secondary" type="button" onClick={() => exportTxt(pages)}>Baixar respostas</button>
            <button className="secondary" type="button" onClick={() => saveDraft(pages, true)}>Salvar rascunho</button>
            <button className="secondary" type="button" onClick={() => window.print()}>Salvar PDF</button>
          </section>

          <div className="mapeamento-footer">
            Desenvolvido por <strong>Marcos Junio</strong>, soluções para web.
          </div>
        </main>

        {saved && <div className="saved-toast">Rascunho salvo!</div>}
      </div>
    </>
  )
}
