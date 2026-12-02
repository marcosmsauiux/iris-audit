import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const PREDEFINED = [
  { key: 'nav',      label: 'Menu de navegação',      selector: 'nav, .nav-menu, .main-navigation, #site-navigation, .menu-principal, header ul, .navbar',      defaultRequired: true  },
  { key: 'whatsapp', label: 'Botão WhatsApp',          selector: 'a[href*="whatsapp"], a[href*="wa.me"], .whatsapp-button, .wp-whatsapp, .flotante-whatsapp',    defaultRequired: true  },
  { key: 'hero',     label: 'Hero / Banner principal', selector: '.hero, .banner, #hero, .wp-block-cover, .elementor-section, .site-hero, .home-banner',         defaultRequired: true  },
  { key: 'logo',     label: 'Logo do site',            selector: '.site-logo, .custom-logo, .logo, header img, .site-branding img, .navbar-brand img',           defaultRequired: true  },
  { key: 'footer',   label: 'Rodapé',                  selector: 'footer, .site-footer, #colophon, .footer-area',                                                defaultRequired: false },
  { key: 'form',     label: 'Formulário de contato',   selector: 'form, .wpcf7-form, .contact-form, #contact-form, .elementor-form',                            defaultRequired: false },
  { key: 'cta',      label: 'Botão CTA principal',     selector: '.cta, .btn-cta, .elementor-button, a.button, .wp-block-button__link, .call-to-action',        defaultRequired: false },
  { key: 'phone',    label: 'Telefone / contato',      selector: 'a[href*="tel:"], .phone, .telefone, .contact-phone',                                           defaultRequired: false },
]

function keywordSelectors(kw: string): string {
  const k = kw.toLowerCase().replace(/\s+/g, '-')
  return `#${k}, .${k}, [class*="${k}"], [id*="${k}"], section[class*="${k}"], div[class*="${k}"]`
}

function preciseSelector(
  results: Array<{ attributes?: Array<{ name: string; value: string }> }>,
  kw: string
): string {
  const first = results[0]
  if (!first) return keywordSelectors(kw)
  const attrs = first.attributes ?? []
  const id    = attrs.find(a => a.name === 'id')?.value
  const cls   = attrs.find(a => a.name === 'class')?.value?.trim().split(/\s+/)[0]
  if (id)  return `#${id}`
  if (cls) return `.${cls}`
  return keywordSelectors(kw)
}

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { url, customKeywords = [] }: { url: string; customKeywords?: string[] } = await req.json()
  if (!url) return NextResponse.json({ error: 'URL required' }, { status: 400 })

  const apiKey = process.env.BROWSERLESS_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'Browserless not configured' }, { status: 500 })

  const elements = [
    ...PREDEFINED.map(el => ({ selector: el.selector })),
    ...customKeywords.map((kw: string) => ({ selector: keywordSelectors(kw) })),
  ]

  try {
    const res = await fetch(`https://chrome.browserless.io/scrape?token=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, elements }),
    })

    if (!res.ok) {
      const text = await res.text()
      return NextResponse.json({ error: `Browserless error: ${text}` }, { status: 500 })
    }

    const data = await res.json()
    const scraped: Array<{ results: Array<{ attributes?: Array<{ name: string; value: string }> }> }> = data.data ?? []

    const found = PREDEFINED
      .map((el, i) => ({ el, results: scraped[i]?.results ?? [] }))
      .filter(({ results }) => results.length > 0)
      .map(({ el }) => ({
        key:      el.key,
        label:    el.label,
        selector: el.selector,
        severity: el.defaultRequired ? 'critical' : 'medium',
        required: el.defaultRequired,
      }))

    const customFound = customKeywords
      .map((kw: string, i: number) => {
        const results = scraped[PREDEFINED.length + i]?.results ?? []
        if (results.length === 0) return null
        return {
          label:    kw.charAt(0).toUpperCase() + kw.slice(1),
          selector: preciseSelector(results, kw),
          severity: 'medium',
          required: false,
        }
      })
      .filter(Boolean)

    return NextResponse.json({ found, customFound, total: found.length + customFound.length })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
