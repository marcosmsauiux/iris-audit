import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { runAudit } from '@/lib/audit/crawler'
import { waitUntil } from '@vercel/functions'

export const maxDuration = 300

const STALE_RUNNING_MS = 15 * 60 * 1000

function auditEnvError(): string | null {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()) return 'NEXT_PUBLIC_SUPABASE_URL nao configurada.'
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) return 'SUPABASE_SERVICE_ROLE_KEY nao configurada.'
  return null
}

function isStaleRunningAudit(startedAt: string | null): boolean {
  if (!startedAt) return true
  return Date.now() - new Date(startedAt).getTime() > STALE_RUNNING_MS
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('profiles').select('role').eq('id', user.id).single()

  if (profile?.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await request.json().catch(() => null) as { siteId?: string } | null
  const siteId = body?.siteId

  if (!siteId) {
    return NextResponse.json({ error: 'siteId e obrigatorio.' }, { status: 400 })
  }

  const envError = auditEnvError()
  if (envError) {
    return NextResponse.json({ error: envError }, { status: 500 })
  }

  const { data: site } = await supabase
    .from('sites')
    .select('id')
    .eq('id', siteId)
    .maybeSingle()

  if (!site) {
    return NextResponse.json({ error: 'Site nao encontrado.' }, { status: 404 })
  }

  const { data: running } = await supabase
    .from('audits')
    .select('id, started_at')
    .eq('site_id', siteId)
    .eq('status', 'running')
    .order('started_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (running) {
    if (!isStaleRunningAudit(running.started_at)) {
      return NextResponse.json({
        auditId: running.id,
        alreadyRunning: true,
        message: 'Auditoria ja em andamento para este site.',
      }, { status: 202 })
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

  const { data: audit, error } = await supabase
    .from('audits')
    .insert({ site_id: siteId, triggered_by: user.id, status: 'running' })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const auditJob = runAudit(audit.id, siteId).catch(error => {
    console.error('Erro inesperado ao executar auditoria:', error)
  })
  waitUntil(auditJob)

  return NextResponse.json({ auditId: audit.id })
}
