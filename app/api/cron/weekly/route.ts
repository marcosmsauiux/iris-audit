import { NextResponse } from 'next/server'
import { waitUntil } from '@vercel/functions'
import { createAdminClient } from '@/lib/supabase/server'
import { runAudit } from '@/lib/audit/crawler'

// O worker roda uma auditoria completa, auto-limitada a 240s no crawler.
export const maxDuration = 300

const STALE_RUNNING_MS = 15 * 60 * 1000

function isStaleRunningAudit(startedAt: string | null): boolean {
  if (!startedAt) return true
  return Date.now() - new Date(startedAt).getTime() > STALE_RUNNING_MS
}

function isAuthorized(request: Request): boolean {
  const secret = (process.env.CRON_SECRET ?? '').trim()
  // Sem secret configurado, a rota nunca executa aberta.
  if (!secret) return false
  const header = request.headers.get('authorization') ?? ''
  return header === `Bearer ${secret}`
}

function rootUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  if (explicit) return explicit.replace(/\/+$/, '')
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`
  return 'http://localhost:3000'
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const siteId = searchParams.get('site')
  const auditId = searchParams.get('audit')
  const supabase = createAdminClient()

  // ---- Modo worker: roda UM site cujo registro de audit já foi criado ----
  if (siteId) {
    if (!auditId) {
      return NextResponse.json({ error: 'Missing audit id' }, { status: 400 })
    }
    waitUntil(runAudit(auditId, siteId, true))
    return NextResponse.json({ auditId, siteId, started: true })
  }

  // ---- Modo orquestrador: fan-out para todos os sites ativos ----
  const { data: sites, error: sitesErr } = await supabase
    .from('sites')
    .select('id')
    .eq('active', true)

  if (sitesErr) {
    return NextResponse.json({ error: sitesErr.message }, { status: 500 })
  }

  const secret = (process.env.CRON_SECRET ?? '').trim()
  const root = rootUrl()
  const triggered: { siteId: string; auditId: string }[] = []
  const skipped: string[] = []
  const errors: { siteId: string; error: string }[] = []

  for (const site of sites ?? []) {
    // Dedupe: não dispara se já há auditoria em andamento para o site.
    const { data: running } = await supabase
      .from('audits')
      .select('id, started_at')
      .eq('site_id', site.id)
      .eq('status', 'running')
      .order('started_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (running) {
      if (!isStaleRunningAudit(running.started_at)) {
        skipped.push(site.id)
        continue
      }

      await supabase
        .from('audits')
        .update({
          status: 'failed',
          finished_at: new Date().toISOString(),
          error_message: 'Auditoria anterior ficou presa em execucao e foi encerrada automaticamente.',
        })
        .eq('id', running.id)
    }

    // Insert rápido no orquestrador → erros ficam visíveis no resumo.
    const { data: audit, error: insErr } = await supabase
      .from('audits')
      .insert({ site_id: site.id, triggered_by: null, status: 'running' })
      .select('id')
      .single()

    if (insErr || !audit) {
      errors.push({ siteId: site.id, error: insErr?.message ?? 'insert falhou' })
      continue
    }

    // Fan-out: cada site roda no seu próprio ciclo de função (respeita o teto de 60s do Hobby).
    // waitUntil garante o envio do fetch antes do orquestrador encerrar.
    waitUntil(
      fetch(`${root}/api/cron/weekly?site=${site.id}&audit=${audit.id}`, {
        headers: { authorization: `Bearer ${secret}` },
      }).catch(() => {})
    )

    triggered.push({ siteId: site.id, auditId: audit.id })
  }

  return NextResponse.json({ triggered, skipped, errors })
}
