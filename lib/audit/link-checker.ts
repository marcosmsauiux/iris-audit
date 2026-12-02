export interface ExtractedLink {
  href: string
  isImage: boolean
  isMenuLink: boolean
  isStylesheet: boolean
  isScript: boolean
  isVideo: boolean
  isIframe: boolean
}

export interface LinkResult {
  url: string
  status: number | null
  ok: boolean
  responseTimeMs: number
  redirectCount: number
  contentLength: number | null
  isSocialMedia: boolean
  isBlocked: boolean
  isSkipped: boolean
  error?: string
}

// ─── Constants ──────────────────────────────────────────────────────────────

const TIMEOUT_MS     = 8000   // 5s era muito agressivo — falso positivo em servidores lentos
const MAX_CONCURRENT = 20

// Rotate UAs to avoid being blocked as a generic bot
const USER_AGENTS = [
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
]

function randomUA() {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)]
}

// Domains that block crawlers but are always valid — skip HTTP, validate pattern only.
// instagram.com is intentionally NOT here: we do a real GET to verify the profile exists.
// wa.me is NOT here either: we do a real GET (wa.me returns 200 for any number, so
// pattern validation in classifier.ts is the real check — but HTTP still runs for logging).
const SOCIAL_MEDIA_DOMAINS = new Set([
  'facebook.com', 'fb.com', 'fb.me',
  'twitter.com', 'x.com',
  'linkedin.com',
  'tiktok.com',
  'youtube.com', 'youtu.be',
  'pinterest.com',
])

// Domains to skip entirely (analytics, fonts, CDN scripts — never user-facing links)
const SKIP_DOMAINS = new Set([
  'google-analytics.com', 'googletagmanager.com',
  'fonts.googleapis.com', 'fonts.gstatic.com',
  'ajax.googleapis.com',
  'cloudflare.com', 'cloudflareinsights.com',
  'pixel.facebook.com', 'connect.facebook.net',
  'hotjar.com', 'clarity.ms',
  'gravatar.com',
])

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

function isSocialMedia(url: string): boolean {
  return SOCIAL_MEDIA_DOMAINS.has(getDomain(url))
}

function shouldSkip(url: string): boolean {
  return SKIP_DOMAINS.has(getDomain(url))
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

// ─── Single link check (with GET fallback & retry) ───────────────────────────

async function checkLinkOnce(url: string): Promise<LinkResult> {
  const start = Date.now()
  const ua    = randomUA()

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

    // Try HEAD first
    let res = await fetch(url, {
      method: 'HEAD',
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': ua,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
      },
    })

    // Some servers return 405 (Method Not Allowed) for HEAD — retry with GET
    if (res.status === 405 || res.status === 0) {
      clearTimeout(timer)
      const controller2 = new AbortController()
      const timer2 = setTimeout(() => controller2.abort(), TIMEOUT_MS)
      res = await fetch(url, {
        method: 'GET',
        signal: controller2.signal,
        redirect: 'follow',
        headers: { 'User-Agent': ua, 'Range': 'bytes=0-0' }, // minimal body
      })
      clearTimeout(timer2)
    } else {
      clearTimeout(timer)
    }

    const redirectCount = res.url !== url ? 1 : 0

    // Detect redirect chains by comparing initial vs final URL path depth
    let actualRedirects = redirectCount
    if (res.url !== url) {
      try {
        const orig = new URL(url)
        const final = new URL(res.url)
        // Rough heuristic: different hostname = likely multiple hops
        if (orig.hostname !== final.hostname) actualRedirects = 2
      } catch { /* noop */ }
    }

    const contentLength = res.headers.get('content-length')
      ? parseInt(res.headers.get('content-length')!, 10)
      : null

    // 403/429/503 = bot protection or geo-block — treat as "blocked" not broken
    const isBlocked = res.status === 403 || res.status === 429 || res.status === 503

    return {
      url,
      status: res.status,
      ok: res.ok || isBlocked, // blocked ≠ broken
      responseTimeMs: Date.now() - start,
      redirectCount: actualRedirects,
      contentLength,
      isSocialMedia: false,
      isBlocked,
      isSkipped: false,
    }
  } catch (err: unknown) {
    const isTimeout = (err as Error)?.name === 'AbortError'
    return {
      url,
      status: null,
      ok: false,
      responseTimeMs: Date.now() - start,
      redirectCount: 0,
      contentLength: null,
      isSocialMedia: false,
      isBlocked: false,
      isSkipped: false,
      error: isTimeout ? 'timeout' : String(err),
    }
  }
}

// ─── Public: check one link with retry ──────────────────────────────────────

export async function checkLink(url: string): Promise<LinkResult> {
  if (shouldSkip(url)) {
    return { url, status: null, ok: true, responseTimeMs: 0, redirectCount: 0,
      contentLength: null, isSocialMedia: false, isBlocked: false, isSkipped: true }
  }

  if (isSocialMedia(url)) {
    return {
      url, status: null, ok: true, responseTimeMs: 0, redirectCount: 0,
      contentLength: null, isSocialMedia: true, isBlocked: false, isSkipped: false,
    }
  }

  const first = await checkLinkOnce(url)

  // Retry once on transient failures (timeout or network error, not HTTP errors like 404)
  // CDN hiccups and momentary timeouts won't survive two consecutive failures.
  const isTransient = first.status === null && (first.error === 'timeout' || (first.error ?? '').startsWith('TypeError'))
  if (!isTransient) return first

  await sleep(1500)
  return checkLinkOnce(url)
}

// ─── Public: check many links in batches ────────────────────────────────────

export async function checkLinks(urls: string[]): Promise<LinkResult[]> {
  const results: LinkResult[] = []
  for (let i = 0; i < urls.length; i += MAX_CONCURRENT) {
    const batch = urls.slice(i, i + MAX_CONCURRENT)
    const batchResults = await Promise.all(batch.map(checkLink))
    results.push(...batchResults)
  }
  return results
}

// ─── Public: extract all links from HTML ────────────────────────────────────

export function extractLinks(html: string, baseUrl: string): ExtractedLink[] {
  const links: ExtractedLink[] = []
  const seen = new Set<string>()

  // Find all nav/header sections to tag menu links
  const menuLinks = new Set<string>()
  const menuBlockRe = /<(?:nav|header)[^>]*>([\s\S]*?)<\/(?:nav|header)>/gi
  let menuBlock: RegExpExecArray | null
  while ((menuBlock = menuBlockRe.exec(html)) !== null) {
    const hrefRe = /href=["']([^"'#][^"']*?)["']/gi
    let hm: RegExpExecArray | null
    while ((hm = hrefRe.exec(menuBlock[1])) !== null) {
      const href = resolveUrl(hm[1], baseUrl)
      if (href) menuLinks.add(href)
    }
  }

  type LinkOpts = { isImage?: boolean; isStylesheet?: boolean; isScript?: boolean; isVideo?: boolean; isIframe?: boolean }

  function addLink(href: string | null, opts: LinkOpts = {}) {
    if (!href || seen.has(href)) return
    seen.add(href)
    links.push({
      href,
      isImage:      opts.isImage      ?? false,
      isStylesheet: opts.isStylesheet ?? false,
      isScript:     opts.isScript     ?? false,
      isVideo:      opts.isVideo      ?? false,
      isIframe:     opts.isIframe     ?? false,
      isMenuLink:   menuLinks.has(href),
    })
  }

  // <a href>
  const anchorRe = /<a\s+[^>]*href=["']([^"']+)["'][^>]*>/gi
  let m: RegExpExecArray | null
  while ((m = anchorRe.exec(html)) !== null) addLink(resolveUrl(m[1], baseUrl))

  // <img src>
  const imgSrcRe = /<img\s+[^>]*src=["']([^"']+)["'][^>]*>/gi
  while ((m = imgSrcRe.exec(html)) !== null) addLink(resolveUrl(m[1], baseUrl), { isImage: true })

  // <img data-src> and <img data-lazy-src> (WordPress lazy load)
  const dataSrcRe = /<img\s+[^>]*data-(?:lazy-)?src=["']([^"']+)["'][^>]*>/gi
  while ((m = dataSrcRe.exec(html)) !== null) addLink(resolveUrl(m[1], baseUrl), { isImage: true })

  // <img srcset>
  const srcsetRe = /<img\s+[^>]*srcset=["']([^"']+)["'][^>]*>/gi
  while ((m = srcsetRe.exec(html)) !== null) {
    const parts = m[1].split(',').map(p => p.trim().split(/\s+/)[0])
    for (const part of parts) addLink(resolveUrl(part, baseUrl), { isImage: true })
  }

  // <source srcset> (picture elements)
  const sourceSrcsetRe = /<source\s+[^>]*srcset=["']([^"']+)["'][^>]*>/gi
  while ((m = sourceSrcsetRe.exec(html)) !== null) {
    const parts = m[1].split(',').map(p => p.trim().split(/\s+/)[0])
    for (const part of parts) addLink(resolveUrl(part, baseUrl), { isImage: true })
  }

  // <link rel="stylesheet"> — CSS quebrado = layout quebrado
  const linkTagRe = /<link\s+[^>]*>/gi
  while ((m = linkTagRe.exec(html)) !== null) {
    if (/rel=["']stylesheet["']/i.test(m[0])) {
      const hm = m[0].match(/href=["']([^"']+)["']/)
      if (hm) addLink(resolveUrl(hm[1], baseUrl), { isStylesheet: true })
    }
  }

  // <script src>
  const scriptRe = /<script\s+[^>]*src=["']([^"']+)["'][^>]*>/gi
  while ((m = scriptRe.exec(html)) !== null) addLink(resolveUrl(m[1], baseUrl), { isScript: true })

  // <video src> e <video poster>
  const videoRe = /<video\s+[^>]*>/gi
  while ((m = videoRe.exec(html)) !== null) {
    const tag = m[0]
    const srcM = tag.match(/\bsrc=["']([^"']+)["']/)
    if (srcM) addLink(resolveUrl(srcM[1], baseUrl), { isVideo: true })
    const posterM = tag.match(/\bposter=["']([^"']+)["']/)
    if (posterM) addLink(resolveUrl(posterM[1], baseUrl), { isImage: true })
  }

  // <source src> dentro de <video> (sem srcset — vídeo puro)
  const videoSourceRe = /<source\s+[^>]*src=["']([^"']+)["'][^>]*type=["']video/gi
  while ((m = videoSourceRe.exec(html)) !== null) {
    const srcM = m[0].match(/src=["']([^"']+)["']/)
    if (srcM) addLink(resolveUrl(srcM[1], baseUrl), { isVideo: true })
  }

  // <iframe src>
  const iframeRe = /<iframe\s+[^>]*src=["']([^"']+)["'][^>]*>/gi
  while ((m = iframeRe.exec(html)) !== null) addLink(resolveUrl(m[1], baseUrl), { isIframe: true })

  return links
}

// ─── Decode HTML entities in attribute values ────────────────────────────────

function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&#0*38;/g, '&')   // &#038; or &#38; → &
    .replace(/&amp;/gi, '&')
    .replace(/&#0*60;/g, '<').replace(/&lt;/gi, '<')
    .replace(/&#0*62;/g, '>').replace(/&gt;/gi, '>')
    .replace(/&#0*34;/g, '"').replace(/&quot;/gi, '"')
}

// ─── Resolve relative URL against base ──────────────────────────────────────

function resolveUrl(href: string, base: string): string | null {
  if (!href) return null
  const trimmed = decodeHtmlEntities(href.trim())
  if (
    trimmed.startsWith('#') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('tel:') ||
    trimmed.startsWith('javascript:') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('void')
  ) return null

  try {
    const resolved = new URL(trimmed, base).href
    // Skip non-http(s) protocols
    if (!resolved.startsWith('http://') && !resolved.startsWith('https://')) return null
    return resolved
  } catch {
    return null
  }
}
