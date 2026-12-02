import type { ClassifiedIssue } from './classifier'
import type { LayoutSelector } from '@/types/database'
import { RENDER_CHECKS } from './render-config'
import { RENDER_FUNCTION_CODE } from './render-function'

const BROWSERLESS_URL = process.env.BROWSERLESS_URL?.replace(/\/+$/, '') ||
  'https://chrome.browserless.io'

interface RemoteInspection {
  bodyLooksEmpty: boolean
  images: Array<{ src: string; alt: string; selector: string }>
  overflow: {
    documentWidth: number
    viewportWidth: number
    elements: string[]
  } | null
  prices: Array<{
    value: string
    text: string
    selector: string
    evidenceIndex: number
  }>
  selectors: Array<LayoutSelector & { exists: boolean }>
}

interface RemoteResult {
  errors: Array<{ kind: 'pageerror' | 'console'; message: string; source: string }>
  inspection: RemoteInspection
  screenshot: string
  priceScreenshots: Record<string, string>
}

export interface LayoutCheckResult {
  issues: ClassifiedIssue[]
  screenshotBuffer: Buffer | null
  evidenceBuffers: Map<string, Buffer>
}

export async function checkLayout(
  pageUrl: string,
  selectors: LayoutSelector[]
): Promise<LayoutCheckResult> {
  const apiKey = process.env.BROWSERLESS_API_KEY
  const empty = {
    issues: [],
    screenshotBuffer: null,
    evidenceBuffers: new Map<string, Buffer>(),
  }
  if (!apiKey) return empty

  try {
    const response = await fetch(`${BROWSERLESS_URL}/function?token=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: RENDER_FUNCTION_CODE,
        context: { url: pageUrl, selectors },
      }),
      signal: AbortSignal.timeout(RENDER_CHECKS.navigationTimeoutMs + 12_000),
    })

    if (!response.ok) return empty

    const payload = await response.json() as RemoteResult | { data: RemoteResult }
    const result = 'data' in payload ? payload.data : payload
    if (!result?.inspection) return empty

    const issues: ClassifiedIssue[] = []
    const evidenceBuffers = new Map<string, Buffer>()

    if (result.inspection.bodyLooksEmpty) {
      issues.push({
        title: 'Página vazia ou sem conteúdo visível',
        description: 'A página não contém conteúdo visível suficiente. Isso pode indicar falha de JavaScript, CSS ou renderização.',
        category: 'layout',
        severity: 'critical',
        page_url: pageUrl,
        affected_url: `${pageUrl}#iris-empty-page`,
      })
    }

    for (const selector of result.inspection.selectors) {
      if (selector.exists) continue
      issues.push({
        title: `Elemento ausente: ${selector.label}`,
        description: `O elemento esperado "${selector.selector}" não foi encontrado após a página terminar de renderizar.`,
        category: 'layout',
        severity: selector.required ? 'critical' : 'medium',
        page_url: pageUrl,
        affected_url: `${pageUrl}#iris-selector-${stableId(selector.selector)}`,
      })
    }

    for (const error of result.errors) {
      const fingerprint = stableId(`${error.kind}:${error.message}:${error.source}`)
      issues.push({
        title: 'Código com erro (JavaScript)',
        description: `${error.kind === 'pageerror' ? 'Exceção não tratada' : 'Erro no console'}: ${cleanMessage(error.message)}${error.source ? `\nOrigem: ${cleanMessage(error.source, 260)}` : ''}`,
        category: 'console',
        severity: 'medium',
        page_url: pageUrl,
        affected_url: `${pageUrl}#iris-js-${fingerprint}`,
      })
    }

    for (const image of result.inspection.images) {
      issues.push({
        title: 'Imagem não aparece',
        description: `A imagem terminou de carregar sem dimensões válidas${image.alt ? ` (alt: "${cleanMessage(image.alt, 100)}")` : ''}.\nElemento: ${image.selector}`,
        category: 'render',
        severity: 'medium',
        page_url: pageUrl,
        affected_url: image.src,
      })
    }

    const overflow = result.inspection.overflow
    if (overflow) {
      issues.push({
        title: 'Layout estourando (scroll horizontal)',
        description: `A página renderizou com ${overflow.documentWidth}px em uma tela de ${overflow.viewportWidth}px. Elementos suspeitos: ${overflow.elements.join(', ')}.`,
        category: 'render',
        severity: 'low',
        page_url: pageUrl,
        affected_url: `${pageUrl}#iris-horizontal-overflow`,
      })
    }

    for (const price of result.inspection.prices) {
      const affectedUrl = `${pageUrl}#iris-price-${stableId(`${price.selector}:${price.value}`)}`
      issues.push({
        title: 'Preço duplicado no campo',
        description: `O mesmo valor (${price.value}) aparece duas ou mais vezes dentro do mesmo campo.\nTrecho: ${cleanMessage(price.text, 220)}`,
        category: 'content',
        severity: 'medium',
        page_url: pageUrl,
        affected_url: affectedUrl,
      })
      const encoded = result.priceScreenshots[String(price.evidenceIndex)]
      if (encoded) evidenceBuffers.set(affectedUrl, Buffer.from(encoded, 'base64'))
    }

    return {
      issues,
      screenshotBuffer: result.screenshot ? Buffer.from(result.screenshot, 'base64') : null,
      evidenceBuffers,
    }
  } catch {
    // Browserless is an optional enhancement. Its failure must not abort link checks.
    return empty
  }
}

export function screenshotPath(pageUrl: string, suffix = ''): string {
  try {
    const { hostname, pathname } = new URL(pageUrl)
    const slug = `${hostname}${pathname}`.replace(/[^a-z0-9]/gi, '-').slice(0, 60)
    return `layout/${slug}-${suffix ? `${suffix}-` : ''}${Date.now()}.jpg`
  } catch {
    return `layout/page-${suffix ? `${suffix}-` : ''}${Date.now()}.jpg`
  }
}

function stableId(value: string): string {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(36)
}

function cleanMessage(value: string, maxLength = 500): string {
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLength)
}
