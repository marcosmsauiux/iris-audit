import type { IssueSeverity, IssueCategory } from '@/types/database'

export interface ClassifiedIssue {
  title: string
  description: string
  category: IssueCategory
  severity: IssueSeverity
  page_url: string
  affected_url: string
  evidence_url?: string | null
}

export function classifyLink(params: {
  pageUrl: string
  linkUrl: string
  status: number | null
  isMainPage: boolean
  isMenuLink?: boolean
  responseTimeMs: number
  redirectCount: number
  contentLength?: number | null
  isImage?: boolean
  isStylesheet?: boolean
  isScript?: boolean
  isVideo?: boolean
  isIframe?: boolean
  isSocialMedia?: boolean
  isBlocked?: boolean
  error?: string
  isRegression?: boolean
}): ClassifiedIssue | null {
  const {
    pageUrl, linkUrl, status, isMainPage, isMenuLink,
    responseTimeMs, redirectCount, contentLength,
    isImage, isStylesheet, isScript, isVideo, isIframe,
    isSocialMedia, isBlocked, error, isRegression,
  } = params

  const regressionTag = isRegression ? ' 🔁 Reincidente' : ''

  // ─── WhatsApp — pattern validation (antes do bail-out de social media) ───
  // wa.me e api.whatsapp.com sempre retornam 200 independente do número,
  // então só o padrão da URL determina se o link é válido.
  if (_isWhatsApp(linkUrl)) {
    if (!_isValidWhatsApp(linkUrl)) {
      return {
        title: `Link WhatsApp inválido`,
        description: `URL não segue o padrão wa.me/[número] ou api.whatsapp.com/send?phone=[número]: ${linkUrl}${regressionTag}`,
        category: 'link',
        severity: 'critical',
        page_url: pageUrl,
        affected_url: linkUrl,
      }
    }
    return null // padrão válido → sem issue
  }

  // ─── Stylesheet (CSS) ────────────────────────────────────────────────────
  if (isStylesheet) {
    if (isBlocked) return null
    if (error === 'timeout' || (status === null && error)) {
      return {
        title: `CSS inacessível: ${_shortUrl(linkUrl)}`,
        description: `Arquivo CSS não respondeu — página pode estar sem estilo.${regressionTag}`,
        category: 'layout', severity: 'critical', page_url: pageUrl, affected_url: linkUrl,
      }
    }
    if (status && status >= 400) {
      return {
        title: `CSS quebrado: ${_shortUrl(linkUrl)}`,
        description: `Arquivo CSS retornou HTTP ${status} — layout da página pode estar quebrado.${regressionTag}`,
        category: 'layout', severity: 'critical', page_url: pageUrl, affected_url: linkUrl,
      }
    }
    return null
  }

  // ─── Script (JS) ─────────────────────────────────────────────────────────
  if (isScript) {
    if (isBlocked) return null
    if (status && status >= 400) {
      return {
        title: `Script quebrado: ${_shortUrl(linkUrl)}`,
        description: `Arquivo JS retornou HTTP ${status} — funcionalidades da página podem estar comprometidas.${regressionTag}`,
        category: 'layout', severity: 'medium', page_url: pageUrl, affected_url: linkUrl,
      }
    }
    return null
  }

  // ─── Video ───────────────────────────────────────────────────────────────
  if (isVideo) {
    if (isBlocked) return null
    if (error === 'timeout' || (status && status >= 400)) {
      return {
        title: `Vídeo quebrado: ${_shortUrl(linkUrl)}`,
        description: `Arquivo de vídeo ${status ? `retornou HTTP ${status}` : 'não respondeu'}.${regressionTag}`,
        category: 'image', severity: 'medium', page_url: pageUrl, affected_url: linkUrl,
      }
    }
    return null
  }

  // ─── Iframe ──────────────────────────────────────────────────────────────
  if (isIframe) {
    if (isBlocked) return null
    if (status && status >= 400) {
      return {
        title: `Iframe inacessível: ${_shortUrl(linkUrl)}`,
        description: `Iframe retornou HTTP ${status} — conteúdo embedado não está carregando.${regressionTag}`,
        category: 'layout', severity: 'medium', page_url: pageUrl, affected_url: linkUrl,
      }
    }
    return null
  }

  // ─── Instagram — verifica padrão + se o perfil existe (HTTP real) ────────
  // instagram.com agora recebe GET real: 200 = perfil existe, 404 = não existe.
  if (linkUrl.includes('instagram.com')) {
    // Aceita: perfis (/username), posts (/p/...), reels (/reel/...), tv (/tv/...), stories (/stories/...)
    const validInstagram = !!(
      linkUrl.match(/instagram\.com\/[a-zA-Z0-9_.]{1,30}\/?(\?.*)?$/) ||
      linkUrl.match(/instagram\.com\/(p|reel|tv|stories)\/[A-Za-z0-9_-]+/)
    )
    if (!validInstagram) {
      return {
        title: `Link Instagram inválido`,
        description: `URL do Instagram não segue o padrão esperado: ${linkUrl}${regressionTag}`,
        category: 'link',
        severity: 'low',
        page_url: pageUrl,
        affected_url: linkUrl,
      }
    }
    if (status === 404) {
      return {
        title: `Perfil Instagram não encontrado`,
        description: `O perfil retornou 404 — verifique se o nome de usuário está correto: ${linkUrl}${regressionTag}`,
        category: 'link',
        severity: 'medium',
        page_url: pageUrl,
        affected_url: linkUrl,
      }
    }
    return null
  }

  // Blocked (403/429) or other social media (facebook, twitter…) = skip
  if (isBlocked || isSocialMedia) return null

  // ─── Images ──────────────────────────────────────────────
  if (isImage) {
    if (contentLength && contentLength > 512000) {
      return {
        title: `Imagem pesada: ${_shortUrl(linkUrl)}`,
        description: `Imagem com ${Math.round(contentLength / 1024)}KB — acima de 500KB.${regressionTag}`,
        category: 'image',
        severity: 'low',
        page_url: pageUrl,
        affected_url: linkUrl,
      }
    }
    if (status && status >= 400) {
      return {
        title: `Imagem quebrada: ${_shortUrl(linkUrl)}`,
        description: `Imagem retornou HTTP ${status}.${regressionTag}`,
        category: 'image',
        severity: 'medium',
        page_url: pageUrl,
        affected_url: linkUrl,
      }
    }
    if (error === 'timeout') {
      return {
        title: `Imagem inacessível: ${_shortUrl(linkUrl)}`,
        description: `Imagem não respondeu em 12 segundos.${regressionTag}`,
        category: 'image',
        severity: 'medium',
        page_url: pageUrl,
        affected_url: linkUrl,
      }
    }
    return null
  }

  // ─── Server error (5xx exceto 503 que é tratado como geo-block) ──────────
  if (status && status >= 500 && status !== 503) {
    return {
      title: `Erro de servidor: ${_shortUrl(linkUrl)}`,
      description: `Página retornou HTTP ${status} (erro interno do servidor).${regressionTag}`,
      category: 'link',
      severity: 'critical',
      page_url: pageUrl,
      affected_url: linkUrl,
    }
  }

  // ─── 404 / 410 ───────────────────────────────────────────
  if (status === 404 || status === 410) {
    // Menu links and main-page links are always critical
    const effectiveSeverity: IssueSeverity = (isMainPage || isMenuLink) ? 'critical' : 'medium'
    const context = isMenuLink ? ' (item de menu)' : isMainPage ? ' (página principal)' : ''
    return {
      title: `Link quebrado${context}: ${_shortUrl(linkUrl)}`,
      description: `Link retornou HTTP ${status}.${regressionTag}`,
      category: 'link',
      severity: effectiveSeverity,
      page_url: pageUrl,
      affected_url: linkUrl,
    }
  }

  // ─── Timeout ─────────────────────────────────────────────
  if (error === 'timeout') {
    return {
      title: `Link com timeout: ${_shortUrl(linkUrl)}`,
      description: `Link não respondeu em 12 segundos.${regressionTag}`,
      category: 'link',
      severity: 'medium',
      page_url: pageUrl,
      affected_url: linkUrl,
    }
  }

  // ─── Generic fetch error ──────────────────────────────────
  if (status === null && error && error !== 'timeout') {
    return {
      title: `Link inacessível: ${_shortUrl(linkUrl)}`,
      description: `Erro ao acessar: ${error.slice(0, 120)}${regressionTag}`,
      category: 'link',
      severity: isMenuLink ? 'critical' : 'medium',
      page_url: pageUrl,
      affected_url: linkUrl,
    }
  }

  // ─── Slow response (>5s, non-timeout) ────────────────────
  // 3s era muito agressivo — falso positivo em dias de carga alta
  if (responseTimeMs > 5000 && status !== null && status < 400) {
    return {
      title: `Link lento: ${_shortUrl(linkUrl)}`,
      description: `Resposta em ${(responseTimeMs / 1000).toFixed(1)}s — acima de 5 segundos.${regressionTag}`,
      category: 'link',
      severity: 'low',
      page_url: pageUrl,
      affected_url: linkUrl,
    }
  }

  // ─── Redirect chain ───────────────────────────────────────
  // >3 flagava links de marketing com encurtador + UTM + canonical (comportamento normal)
  if (redirectCount > 5) {
    return {
      title: `Cadeia de redirects: ${_shortUrl(linkUrl)}`,
      description: `Link passou por ${redirectCount}+ redirecionamentos.${regressionTag}`,
      category: 'link',
      severity: 'low',
      page_url: pageUrl,
      affected_url: linkUrl,
    }
  }

  return null
}

// ─── Helpers ──────────────────────────────────────────────

function _isWhatsApp(url: string): boolean {
  return url.includes('wa.me') || url.includes('api.whatsapp.com') || url.includes('whatsapp.com')
}

function _isValidWhatsApp(url: string): boolean {
  return !!(
    url.match(/wa\.me\/\+?\d{8,15}/) ||
    url.match(/api\.whatsapp\.com\/send\/?\?phone=\+?\d{8,15}/) ||
    url.match(/whatsapp\.com\/channel\//)
  )
}

function _shortUrl(url: string): string {
  try {
    const u = new URL(url)
    const path = u.pathname
    return path.length > 45 ? path.slice(0, 45) + '…' : path || u.hostname
  } catch {
    return url.slice(0, 50)
  }
}
