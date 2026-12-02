/**
 * Classificação de problemas encontrados na auditoria.
 *
 * É um motor de regras com ordem de prioridade, e a ordem importa: um link do
 * WhatsApp precisa ser avaliado antes da regra que ignora redes sociais, senão
 * número inválido nunca seria detectado. Estes testes fixam tanto o que vira
 * problema quanto o que deliberadamente não vira.
 *
 * Os limiares (500 KB, 5s, 5 redirects) foram ajustados contra falso positivo
 * em produção. Os testes travam esses valores para que a próxima mudança seja
 * deliberada.
 */

import { describe, it, expect } from 'vitest'
import { classifyLink } from '@/lib/audit/classifier'

/** Um link comum e saudável, que serve de base para variar um campo por vez. */
const base = {
  pageUrl: 'https://alfa.example.com/',
  linkUrl: 'https://alfa.example.com/sobre',
  status: 200,
  isMainPage: false,
  responseTimeMs: 300,
  redirectCount: 0,
}

describe('link saudável', () => {
  it('não vira problema', () => {
    expect(classifyLink(base)).toBeNull()
  })
})

describe('WhatsApp', () => {
  it('aceita wa.me com número', () => {
    expect(classifyLink({ ...base, linkUrl: 'https://wa.me/5511999998888' })).toBeNull()
  })

  it('aceita api.whatsapp.com com telefone', () => {
    expect(classifyLink({ ...base, linkUrl: 'https://api.whatsapp.com/send?phone=5511999998888' })).toBeNull()
  })

  it('aceita link de canal', () => {
    expect(classifyLink({ ...base, linkUrl: 'https://whatsapp.com/channel/ABC123' })).toBeNull()
  })

  it('acusa número ausente como crítico', () => {
    // wa.me responde 200 para qualquer coisa, então só o padrão da URL decide.
    const r = classifyLink({ ...base, linkUrl: 'https://wa.me/contato' })
    expect(r?.severity).toBe('critical')
    expect(r?.category).toBe('link')
  })

  it('é avaliado antes da regra que ignora rede social', () => {
    // Se a ordem invertesse, isBlocked/isSocialMedia engoliria o link inválido.
    const r = classifyLink({ ...base, linkUrl: 'https://wa.me/abc', isSocialMedia: true, isBlocked: true })
    expect(r).not.toBeNull()
    expect(r?.severity).toBe('critical')
  })
})

describe('recursos de página', () => {
  it('CSS com 4xx é crítico, porque quebra o layout', () => {
    const r = classifyLink({ ...base, isStylesheet: true, status: 404 })
    expect(r?.severity).toBe('critical')
    expect(r?.category).toBe('layout')
  })

  it('CSS que não responde também é crítico', () => {
    const r = classifyLink({ ...base, isStylesheet: true, status: null, error: 'timeout' })
    expect(r?.severity).toBe('critical')
  })

  it('JS com 4xx é médio, porque a página ainda renderiza', () => {
    const r = classifyLink({ ...base, isScript: true, status: 500 })
    expect(r?.severity).toBe('medium')
    expect(r?.category).toBe('layout')
  })

  it('recurso bloqueado não vira problema', () => {
    // 403 de CDN não é defeito do site.
    expect(classifyLink({ ...base, isStylesheet: true, status: 403, isBlocked: true })).toBeNull()
    expect(classifyLink({ ...base, isScript: true, status: 403, isBlocked: true })).toBeNull()
  })

  it('vídeo e iframe quebrados são médios', () => {
    expect(classifyLink({ ...base, isVideo: true, status: 404 })?.severity).toBe('medium')
    expect(classifyLink({ ...base, isIframe: true, status: 404 })?.severity).toBe('medium')
  })
})

describe('Instagram', () => {
  it('aceita perfil, post, reel e story', () => {
    for (const url of [
      'https://instagram.com/usuario',
      'https://instagram.com/p/ABC123',
      'https://instagram.com/reel/XYZ789',
      'https://instagram.com/stories/usuario',
    ]) {
      expect(classifyLink({ ...base, linkUrl: url }), url).toBeNull()
    }
  })

  it('acusa URL fora do padrão', () => {
    const r = classifyLink({ ...base, linkUrl: 'https://instagram.com/a/b/c/d/e' })
    expect(r?.severity).toBe('low')
  })

  it('acusa perfil inexistente, que responde 404', () => {
    const r = classifyLink({ ...base, linkUrl: 'https://instagram.com/naoexiste', status: 404 })
    expect(r?.severity).toBe('medium')
  })
})

describe('imagens', () => {
  it('acusa imagem acima de 500 KB como baixa', () => {
    const r = classifyLink({ ...base, isImage: true, contentLength: 600_000 })
    expect(r?.severity).toBe('low')
    expect(r?.category).toBe('image')
    expect(r?.description).toContain('586KB')
  })

  it('não acusa imagem no limite', () => {
    // 512000 é o limite; o teste trava o valor para a mudança ser deliberada.
    expect(classifyLink({ ...base, isImage: true, contentLength: 512_000 })).toBeNull()
  })

  it('imagem quebrada e imagem sem resposta são médias', () => {
    expect(classifyLink({ ...base, isImage: true, status: 404 })?.severity).toBe('medium')
    expect(classifyLink({ ...base, isImage: true, status: null, error: 'timeout' })?.severity).toBe('medium')
  })
})

describe('erros de servidor e páginas ausentes', () => {
  it('5xx é crítico', () => {
    expect(classifyLink({ ...base, status: 500 })?.severity).toBe('critical')
    expect(classifyLink({ ...base, status: 502 })?.severity).toBe('critical')
  })

  it('503 é tratado como bloqueio geográfico, não como erro', () => {
    expect(classifyLink({ ...base, status: 503 })).toBeNull()
  })

  it('404 em página interna é médio', () => {
    const r = classifyLink({ ...base, status: 404 })
    expect(r?.severity).toBe('medium')
  })

  it('404 em item de menu é crítico, e o título diz por quê', () => {
    const r = classifyLink({ ...base, status: 404, isMenuLink: true })
    expect(r?.severity).toBe('critical')
    expect(r?.title).toContain('item de menu')
  })

  it('404 na página principal é crítico', () => {
    const r = classifyLink({ ...base, status: 404, isMainPage: true })
    expect(r?.severity).toBe('critical')
    expect(r?.title).toContain('página principal')
  })

  it('410 recebe o mesmo tratamento de 404', () => {
    expect(classifyLink({ ...base, status: 410, isMenuLink: true })?.severity).toBe('critical')
  })
})

describe('tempo e redirecionamento', () => {
  it('acusa resposta acima de 5 segundos como baixa', () => {
    const r = classifyLink({ ...base, responseTimeMs: 6000 })
    expect(r?.severity).toBe('low')
    expect(r?.description).toContain('6.0s')
  })

  it('não acusa resposta em 5 segundos', () => {
    // O limiar era 3s e gerava falso positivo em dia de carga alta.
    expect(classifyLink({ ...base, responseTimeMs: 5000 })).toBeNull()
  })

  it('acusa cadeia acima de 5 redirects', () => {
    expect(classifyLink({ ...base, redirectCount: 6 })?.severity).toBe('low')
  })

  it('não acusa até 5 redirects', () => {
    // Encurtador mais UTM mais canonical é comportamento normal de marketing.
    expect(classifyLink({ ...base, redirectCount: 5 })).toBeNull()
  })
})

describe('erro de acesso', () => {
  it('timeout vira problema médio', () => {
    expect(classifyLink({ ...base, status: null, error: 'timeout' })?.severity).toBe('medium')
  })

  it('erro genérico em item de menu é crítico', () => {
    const r = classifyLink({ ...base, status: null, error: 'ECONNREFUSED', isMenuLink: true })
    expect(r?.severity).toBe('critical')
  })

  it('rede social bloqueada é ignorada', () => {
    expect(classifyLink({ ...base, status: 403, isBlocked: true })).toBeNull()
    expect(classifyLink({ ...base, linkUrl: 'https://facebook.com/x', isSocialMedia: true, status: 404 })).toBeNull()
  })
})

describe('reincidência', () => {
  it('marca no texto quando o problema já tinha aparecido antes', () => {
    const r = classifyLink({ ...base, status: 404, isRegression: true })
    expect(r?.description).toContain('Reincidente')
  })

  it('não marca quando é a primeira vez', () => {
    expect(classifyLink({ ...base, status: 404 })?.description).not.toContain('Reincidente')
  })
})
