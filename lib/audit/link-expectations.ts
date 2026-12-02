import type { ClassifiedIssue } from './classifier'

export type ExpectedLinkType = 'whatsapp' | 'instagram' | 'youtube' | 'facebook' | 'custom'

export interface ExpectedLink {
  id: string
  type: ExpectedLinkType
  label: string
  expected_url: string
}

const TYPE_LABELS: Record<ExpectedLinkType, string> = {
  whatsapp:  'WhatsApp',
  instagram: 'Instagram',
  youtube:   'YouTube',
  facebook:  'Facebook',
  custom:    'Link',
}

// ─── Normalizers ─────────────────────────────────────────────────────────────

function normalizeWhatsApp(url: string): string {
  const waMe = url.match(/wa\.me\/\+?(\d+)/)
  if (waMe) return waMe[1]
  const api = url.match(/[?&]phone=\+?(\d+)/i)
  if (api) return api[1]
  return url.toLowerCase().replace(/\D/g, '')
}

function normalizeInstagram(url: string): string {
  const m = url.match(/instagram\.com\/([a-zA-Z0-9_.]+)/)
  return m ? m[1].toLowerCase() : url.toLowerCase().trim()
}

function normalizeYoutube(url: string): string {
  const handle = url.match(/youtube\.com\/@([^/?&#]+)/)
  if (handle) return handle[1].toLowerCase()
  const legacy = url.match(/youtube\.com\/(?:c|user)\/([^/?&#]+)/)
  if (legacy) return legacy[1].toLowerCase()
  const channelId = url.match(/youtube\.com\/channel\/([^/?&#]+)/)
  if (channelId) return channelId[1] // case-sensitive UCxxx IDs
  return url.toLowerCase().trim()
}

function normalizeFacebook(url: string): string {
  const m = url.match(/facebook\.com\/([^/?&#]+)/)
  return m ? m[1].toLowerCase() : url.toLowerCase().trim()
}

function normalizeCustom(url: string): string {
  return url.toLowerCase().replace(/\/+$/, '').trim()
}

function normalize(url: string, type: ExpectedLinkType): string {
  switch (type) {
    case 'whatsapp':  return normalizeWhatsApp(url)
    case 'instagram': return normalizeInstagram(url)
    case 'youtube':   return normalizeYoutube(url)
    case 'facebook':  return normalizeFacebook(url)
    case 'custom':    return normalizeCustom(url)
  }
}

// ─── Type detection ───────────────────────────────────────────────────────────

function urlMatchesType(url: string, type: ExpectedLinkType): boolean {
  const lower = url.toLowerCase()
  switch (type) {
    case 'whatsapp':  return lower.includes('wa.me') || lower.includes('whatsapp.com')
    case 'instagram': return lower.includes('instagram.com')
    case 'youtube':   return lower.includes('youtube.com') || lower.includes('youtu.be')
    case 'facebook':  return lower.includes('facebook.com') || lower.includes('fb.com') || lower.includes('fb.me')
    case 'custom':    return normalizeCustom(url) === normalizeCustom('')  // never auto-matches for custom
  }
}

// ─── Whitelist builder ────────────────────────────────────────────────────────

/**
 * Builds a Set of normalized forms of all expected links.
 * Used by the classifier to trust registered links and avoid false positives.
 */
export function buildExpectedWhitelist(expectedLinks: ExpectedLink[]): Set<string> {
  const set = new Set<string>()
  for (const el of expectedLinks) {
    set.add(normalize(el.expected_url, el.type))
  }
  return set
}

/**
 * Returns true if a found URL matches any registered expected link.
 */
export function isExpectedUrl(url: string, whitelist: Set<string>, expectedLinks: ExpectedLink[]): boolean {
  for (const el of expectedLinks) {
    if (urlMatchesType(url, el.type)) {
      if (whitelist.has(normalize(url, el.type))) return true
    }
  }
  // Also do a plain normalized comparison for custom links
  const plain = normalizeCustom(url)
  if (whitelist.has(plain)) return true
  return false
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * foundUrlMap: Map<url, page_url> — all URLs found during the audit with the page they came from.
 */
export function checkExpectations(
  expectedLinks: ExpectedLink[],
  foundUrlMap: Map<string, string>,
): ClassifiedIssue[] {
  const issues: ClassifiedIssue[] = []
  const foundEntries = Array.from(foundUrlMap.entries())

  for (const expected of expectedLinks) {
    const label = TYPE_LABELS[expected.type]

    // For "custom" type, we do an exact normalized URL match
    if (expected.type === 'custom') {
      const expectedNorm = normalizeCustom(expected.expected_url)
      const found = foundEntries.find(([url]) => normalizeCustom(url) === expectedNorm)
      if (!found) {
        issues.push({
          title: `Link ausente: ${expected.label}`,
          description: `O link "${expected.expected_url}" não foi encontrado em nenhuma página auditada.`,
          category: 'link',
          severity: 'medium',
          page_url: '',
          affected_url: expected.expected_url,
        })
      }
      continue
    }

    // Find all links of this type found on the site
    const ofType = foundEntries.filter(([url]) => urlMatchesType(url, expected.type))

    if (ofType.length === 0) {
      // No link of this type found at all
      issues.push({
        title: `${label} não encontrado: ${expected.label}`,
        description: `Nenhum link de ${label} foi encontrado nas páginas auditadas. URL esperada: ${expected.expected_url}`,
        category: 'link',
        severity: 'medium',
        page_url: '',
        affected_url: expected.expected_url,
      })
      continue
    }

    // Check if any of the found links matches the expected value
    const expectedNorm = normalize(expected.expected_url, expected.type)
    const correct = ofType.filter(([url]) => normalize(url, expected.type) === expectedNorm)

    if (correct.length === 0) {
      // Wrong links found — report each distinct wrong one (max 3 to avoid noise)
      const wrong = [...new Map(ofType.map(([url, page]) => [normalize(url, expected.type), [url, page]])).values()]
        .slice(0, 3)

      for (const [wrongUrl, pageUrl] of wrong) {
        issues.push({
          title: `${label} incorreto: ${expected.label}`,
          description: `Encontrado: ${wrongUrl} · Esperado: ${expected.expected_url}`,
          category: 'link',
          severity: 'critical',
          page_url: pageUrl,
          affected_url: wrongUrl,
        })
      }
    }
  }

  return issues
}
