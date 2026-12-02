import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient, createClient } from '@/lib/supabase/server'

const BROWSERLESS_URL = process.env.BROWSERLESS_URL?.replace(/\/+$/, '') ||
  'https://chrome.browserless.io'

interface EvidenceContext {
  section: string
  alt: string
  tag: string
  found: boolean
}

interface RemoteEvidenceResult {
  screenshot: string
  context: EvidenceContext
}

const DEFAULT_CONTEXT: EvidenceContext = {
  section: 'desconhecida',
  alt: '',
  tag: '',
  found: false,
}

const EVIDENCE_FUNCTION_CODE = `
export default async ({ page, context }) => {
  await page.setDefaultNavigationTimeout(20000);
  await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 });
  await page.goto(context.pageUrl, { waitUntil: 'networkidle2' });

  let elementContext = { section: 'desconhecida', alt: '', tag: '', found: false };
  let clip = null;

  if (context.affectedUrl) {
    const handle = await page.evaluateHandle(affectedUrl => {
      const fileName = String(affectedUrl).split('/').pop() || '';
      const images = Array.from(document.querySelectorAll('img'));
      const links = Array.from(document.querySelectorAll('a'));
      return images.find(image => image.src === affectedUrl || image.src.includes(fileName))
        || links.find(link => link.href === affectedUrl || link.href.includes(fileName))
        || null;
    }, context.affectedUrl);

    const element = handle.asElement();
    if (element) {
      elementContext = await page.evaluate(target => {
        const rect = target.getBoundingClientRect();
        const alt = target.alt || target.textContent?.trim() || '';
        const tag = target.tagName.toLowerCase();
        let node = target;
        let section = 'corpo';

        while (node && node !== document.body) {
          const name = node.tagName?.toLowerCase();
          const id = typeof node.id === 'string' ? node.id.toLowerCase() : '';
          const className = typeof node.className === 'string' ? node.className.toLowerCase() : '';
          if (name === 'header' || id.includes('header') || className.includes('header')) { section = 'cabecalho (header)'; break; }
          if (name === 'footer' || id.includes('footer') || className.includes('footer')) { section = 'rodape (footer)'; break; }
          if (name === 'nav' || className.includes('nav') || className.includes('menu')) { section = 'menu de navegacao'; break; }
          if (className.includes('hero') || className.includes('banner')) { section = 'banner / hero'; break; }
          if (name === 'aside' || className.includes('sidebar') || className.includes('widget')) { section = 'barra lateral'; break; }
          node = node.parentElement;
        }

        return {
          section,
          alt,
          tag,
          found: true,
          top: rect.top + window.scrollY,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        };
      }, element);

      await page.evaluate(target => target.scrollIntoView({ block: 'center' }), element);
      await new Promise(resolve => setTimeout(resolve, 400));

      const box = await element.boundingBox();
      if (box) {
        const pad = 60;
        clip = {
          x: Math.max(0, box.x - pad),
          y: Math.max(0, box.y - pad),
          width: Math.min(1280, box.width + pad * 2),
          height: Math.min(800, box.height + pad * 2),
        };

        await page.evaluate(target => {
          target.style.outline = '3px solid #77FE02';
          target.style.outlineOffset = '4px';
          target.style.boxShadow = '0 0 0 6px rgba(119,254,2,0.25)';
        }, element);
      }
    }
  }

  const screenshot = await page.screenshot({
    type: 'png',
    ...(clip ? { clip } : {}),
  });

  return {
    data: {
      screenshot: Buffer.from(screenshot).toString('base64'),
      context: elementContext,
    },
    type: 'application/json',
  };
};`

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ issueId: string }> }
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { issueId } = await params
  const { data: issue } = await supabase.from('issues').select('*').eq('id', issueId).single()
  if (!issue) return NextResponse.json({ error: 'Issue not found' }, { status: 404 })

  const apiKey = process.env.BROWSERLESS_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'Browserless not configured' }, { status: 500 })

  const pageUrl = issue.page_url
  const affectedUrl = issue.affected_url
  if (!pageUrl) return NextResponse.json({ error: 'No page_url on issue' }, { status: 400 })

  try {
    const res = await fetch(`${BROWSERLESS_URL}/function?token=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: EVIDENCE_FUNCTION_CODE,
        context: { pageUrl, affectedUrl },
      }),
      signal: AbortSignal.timeout(32_000),
    })

    if (!res.ok) {
      const text = await res.text()
      return NextResponse.json({ error: `Browserless error: ${text}` }, { status: 500 })
    }

    const payload = await res.json() as RemoteEvidenceResult | { data: RemoteEvidenceResult }
    const result = 'data' in payload ? payload.data : payload
    if (!result?.screenshot) {
      return NextResponse.json({ error: 'No screenshot data from Browserless' }, { status: 500 })
    }

    const imgBuffer = Buffer.from(result.screenshot, 'base64')
    const elementContext = result.context ?? DEFAULT_CONTEXT
    const admin = createAdminClient()
    const path = `evidence/${issueId}.png`

    const { error: uploadError } = await admin.storage
      .from('screenshots')
      .upload(path, imgBuffer, { contentType: 'image/png', upsert: true })

    if (uploadError) return NextResponse.json({ error: uploadError.message }, { status: 500 })

    const { data: pub } = admin.storage.from('screenshots').getPublicUrl(path)
    const evidenceUrl = pub.publicUrl

    let description = issue.description ?? 'Imagem retornou HTTP 404.'
    if (elementContext.found) {
      const altPart = elementContext.alt ? ` com alt="${elementContext.alt}"` : ''
      description = `${description}\n\nLocalizacao: ${elementContext.section}${altPart}.`
    }

    const { data: updated, error: updateError } = await admin
      .from('issues')
      .update({ evidence_url: evidenceUrl, description })
      .eq('id', issueId)
      .select()
      .single()

    if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 })

    return NextResponse.json({ ok: true, evidence_url: evidenceUrl, description, context: elementContext, issue: updated })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
