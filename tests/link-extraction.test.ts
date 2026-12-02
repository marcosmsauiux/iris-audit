/**
 * Extração de links do HTML.
 *
 * O que entra aqui é HTML de site real, em geral WordPress, então os casos
 * cobertos são os que aparecem na prática: lazy load, srcset, picture, e
 * esquemas que não são navegáveis. Um link perdido na extração é um problema
 * que a auditoria nunca vai encontrar.
 */

import { describe, it, expect } from 'vitest'
import { extractLinks } from '@/lib/audit/link-checker'

const base = 'https://alfa.example.com/pagina'
const extrair = (html: string) => extractLinks(html, base)
const hrefs = (html: string) => extrair(html).map(l => l.href)

describe('âncoras', () => {
  it('resolve caminho relativo contra a página', () => {
    expect(hrefs('<a href="/sobre">x</a>')).toEqual(['https://alfa.example.com/sobre'])
  })

  it('mantém URL absoluta', () => {
    expect(hrefs('<a href="https://outro.example.com/x">x</a>'))
      .toEqual(['https://outro.example.com/x'])
  })

  it('não repete o mesmo destino', () => {
    expect(hrefs('<a href="/a">1</a><a href="/a">2</a>')).toHaveLength(1)
  })

  it('ignora esquemas que não são navegáveis', () => {
    const html = `
      <a href="#topo">a</a>
      <a href="mailto:x@example.com">b</a>
      <a href="tel:+551199999">c</a>
      <a href="javascript:void(0)">d</a>
      <a href="data:text/plain,oi">e</a>
      <a href="ftp://arquivos.example.com">f</a>`
    expect(hrefs(html)).toEqual([])
  })
})

describe('marcação de item de menu', () => {
  it('marca links dentro de nav', () => {
    const html = '<nav><a href="/servicos">s</a></nav><a href="/rodape">r</a>'
    const links = extrair(html)
    expect(links.find(l => l.href.endsWith('/servicos'))?.isMenuLink).toBe(true)
    expect(links.find(l => l.href.endsWith('/rodape'))?.isMenuLink).toBe(false)
  })

  it('marca links dentro de header', () => {
    const links = extrair('<header><a href="/contato">c</a></header>')
    expect(links[0].isMenuLink).toBe(true)
  })

  it('a marcação importa porque muda a severidade', () => {
    // Um 404 em item de menu aparece em toda página, então é crítico.
    // Esta é a informação que o classificador usa para decidir isso.
    const links = extrair('<nav><a href="/quebrado">q</a></nav>')
    expect(links[0].isMenuLink).toBe(true)
  })
})

describe('imagens', () => {
  it('pega src comum', () => {
    const links = extrair('<img src="/foto.jpg">')
    expect(links[0].isImage).toBe(true)
    expect(links[0].href).toBe('https://alfa.example.com/foto.jpg')
  })

  it('pega lazy load do WordPress', () => {
    // Sem isto, site com lazy load passaria sem nenhuma imagem auditada.
    expect(hrefs('<img data-src="/lazy.jpg">')).toContain('https://alfa.example.com/lazy.jpg')
    expect(hrefs('<img data-lazy-src="/lazy2.jpg">')).toContain('https://alfa.example.com/lazy2.jpg')
  })

  it('separa as variantes do srcset e descarta o descritor', () => {
    const links = extrair('<img srcset="/p.jpg 480w, /g.jpg 1024w">')
    expect(links.map(l => l.href)).toEqual([
      'https://alfa.example.com/p.jpg',
      'https://alfa.example.com/g.jpg',
    ])
    expect(links.every(l => l.isImage)).toBe(true)
  })

  it('pega srcset de picture', () => {
    expect(hrefs('<source srcset="/w.webp 800w">')).toContain('https://alfa.example.com/w.webp')
  })
})

describe('recursos da página', () => {
  it('marca folha de estilo', () => {
    const links = extrair('<link rel="stylesheet" href="/estilo.css">')
    expect(links[0].isStylesheet).toBe(true)
  })

  it('ignora link que não é folha de estilo', () => {
    // preconnect, icon e canonical não são recursos a auditar.
    expect(hrefs('<link rel="icon" href="/favicon.ico">')).toEqual([])
    expect(hrefs('<link rel="canonical" href="/pagina">')).toEqual([])
  })

  it('marca script', () => {
    const links = extrair('<script src="/app.js"></script>')
    expect(links[0].isScript).toBe(true)
  })

  it('marca vídeo', () => {
    const links = extrair('<video src="/filme.mp4"></video>')
    expect(links[0].isVideo).toBe(true)
  })
})

describe('entrada degenerada', () => {
  it('HTML vazio não produz link', () => {
    expect(extrair('')).toEqual([])
  })

  it('href vazio é descartado', () => {
    expect(hrefs('<a href="">x</a>')).toEqual([])
  })
})
