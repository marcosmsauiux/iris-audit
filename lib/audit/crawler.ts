import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { extractLinks, checkLinks } from './link-checker'
import { classifyLink, ClassifiedIssue } from './classifier'
import { checkExpectations, buildExpectedWhitelist, isExpectedUrl, ExpectedLink } from './link-expectations'
import { checkLayout, screenshotPath } from './layout-checker'
import type { SiteUrl, SiteUrlLayout, LayoutSelector } from '@/types/database'
import { dispatchNotification } from '@/lib/notify/dispatch'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AdminClient = SupabaseClient<any, any, any>

// A rota declara maxDuration = 300s. O crawler para 60s antes disso para que
// o resultado parcial ainda seja gravado, em vez de a plataforma matar o
// processo no meio de uma escrita. Um site grande é auditado ao longo de
// várias execuções.
const GLOBAL_TIMEOUT_MS = 240_000

function getAdminClient(): AdminClient {
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').replace(/^﻿/, '').trim()
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  if (!url) throw new Error('NEXT_PUBLIC_SUPABASE_URL nao configurada.')
  if (!key) throw new Error('SUPABASE_SERVICE_ROLE_KEY nao configurada.')
  return createClient(url, key)
}

export async function runAudit(auditId: string, siteId: string, scheduled = false) {
  const deadline = Date.now() + GLOBAL_TIMEOUT_MS
  let supabase: AdminClient | null = null

  try {
    supabase = getAdminClient()

    const { data: siteUrls, error: urlsErr } = await supabase
      .from('site_urls')
      .select('*')
      .eq('site_id', siteId)
      .eq('active', true)

    if (urlsErr) throw new Error(`Erro ao buscar URLs: ${urlsErr.message}`)

    const urls: SiteUrl[] = siteUrls ?? []

    if (urls.length === 0) {
      await supabase.from('audits').update({
        status: 'completed',
        finished_at: new Date().toISOString(),
        total_urls: 0, total_links: 0, total_issues: 0,
        error_message: 'Nenhuma URL cadastrada para este site. Cadastre as URLs em /admin/urls.',
      }).eq('id', auditId)
      return
    }

    await supabase.from('audits').update({ total_urls: urls.length }).eq('id', auditId)

    const regressionSet     = await _loadRegressionSet(supabase, siteId, auditId)
    const suppressions      = await _loadSuppressions(supabase, siteId)
    const expectedLinks     = await _loadExpectedLinks(supabase, siteId)
    const expectedWhitelist = buildExpectedWhitelist(expectedLinks)
    const layoutParams      = await _loadLayoutParams(supabase, urls.map(u => u.id))

    const allIssues: ClassifiedIssue[] = []
    // url → first page where it was found (for expectation reporting)
    const foundUrlMap = new Map<string, string>()
    let totalLinks = 0
    let timedOut = false

    for (const siteUrl of urls) {
      if (Date.now() > deadline) { timedOut = true; break }

      const isMainPage = _isMainPage(siteUrl)
      let html: string | null = null

      try {
        const controller = new AbortController()
        const timer = setTimeout(() => controller.abort(), 8000)
        const res = await fetch(siteUrl.url, {
          signal: controller.signal,
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; IrisAudit/1.0)', Accept: 'text/html,*/*' },
          redirect: 'follow',
        })
        clearTimeout(timer)

        if (res.status >= 500) {
          allIssues.push({ title: `Erro de servidor: ${siteUrl.label ?? _shortPath(siteUrl.url)}`, description: `HTTP ${res.status}`, category: 'link', severity: 'critical', page_url: siteUrl.url, affected_url: siteUrl.url })
          continue
        }
        if (res.status === 404 || res.status === 410) {
          allIssues.push({ title: `Página não encontrada: ${siteUrl.label ?? _shortPath(siteUrl.url)}`, description: `HTTP ${res.status}`, category: 'link', severity: 'critical', page_url: siteUrl.url, affected_url: siteUrl.url })
          continue
        }
        html = await res.text()
      } catch {
        allIssues.push({ title: `Página inacessível: ${siteUrl.label ?? _shortPath(siteUrl.url)}`, description: 'Timeout ou erro de rede.', category: 'link', severity: 'critical', page_url: siteUrl.url, affected_url: siteUrl.url })
        continue
      }

      if (!html) continue

      const links = extractLinks(html, siteUrl.url)
      totalLinks += links.length

      // Update running total so polling shows progress
      await supabase.from('audits').update({ total_links: totalLinks }).eq('id', auditId)

      // Skip link checking if we're running out of time
      if (Date.now() > deadline) { timedOut = true; break }

      const results = await checkLinks(links.map(l => l.href))

      // Persist all link results for the "links verificados" report
      if (results.length > 0) {
        const { error: linkResultsErr } = await supabase.from('audit_link_results').insert(
          results.map((r, i) => ({
            audit_id:        auditId,
            page_url:        siteUrl.url,
            url:             r.url,
            status:          r.status,
            ok:              r.ok,
            response_time_ms: r.responseTimeMs,
            is_image:        links[i]?.isImage ?? false,
            is_menu:         links[i]?.isMenuLink ?? false,
            is_social:       r.isSocialMedia,
            is_skipped:      r.isSkipped,
            error:           r.error ?? null,
          }))
        )
        if (linkResultsErr) {
          throw new Error(`Erro ao salvar links verificados: ${linkResultsErr.message}`)
        }
      }

      // Track all found URLs for expectation comparison
      for (const r of results) {
        if (!r.isSkipped && !foundUrlMap.has(r.url)) {
          foundUrlMap.set(r.url, siteUrl.url)
        }
      }

      for (let i = 0; i < results.length; i++) {
        if (suppressions.has(results[i].url)) continue
        // Link cadastrado como esperado = confiado — não passa pelo classifier
        if (isExpectedUrl(results[i].url, expectedWhitelist, expectedLinks)) continue

        const issue = classifyLink({
          pageUrl:        siteUrl.url,
          linkUrl:        results[i].url,
          status:         results[i].status,
          isMainPage,
          isMenuLink:     links[i]?.isMenuLink     ?? false,
          responseTimeMs: results[i].responseTimeMs,
          redirectCount:  results[i].redirectCount,
          contentLength:  results[i].contentLength,
          isImage:        links[i]?.isImage        ?? false,
          isStylesheet:   links[i]?.isStylesheet   ?? false,
          isScript:       links[i]?.isScript       ?? false,
          isVideo:        links[i]?.isVideo        ?? false,
          isIframe:       links[i]?.isIframe       ?? false,
          isSocialMedia:  results[i].isSocialMedia,
          isBlocked:      results[i].isBlocked,
          error:          results[i].error,
          isRegression:   regressionSet.has(results[i].url),
        })
        if (issue) allIssues.push(issue)
      }

      // ── Layout visual check (Playwright via Browserless) ────────────────
      if (process.env.BROWSERLESS_API_KEY && Date.now() < deadline - 35_000) {
        const layout = layoutParams.get(siteUrl.id)
        const selectors: LayoutSelector[] = layout?.selectors ?? []

        const { issues: layoutIssues, screenshotBuffer, evidenceBuffers } =
          await checkLayout(siteUrl.url, selectors)

        // Upload screenshot e salva como last_audit_screenshot
        let auditScreenshotUrl: string | null = null
        if (screenshotBuffer) {
          const path = screenshotPath(siteUrl.url)
          const { data: uploaded } = await supabase.storage
            .from('screenshots')
            .upload(path, screenshotBuffer, { contentType: 'image/jpeg', upsert: true })
          if (uploaded) {
            const { data: pub } = supabase.storage.from('screenshots').getPublicUrl(uploaded.path)
            auditScreenshotUrl = pub.publicUrl ?? null

            // Persiste no registro de layout (cria se não existir)
            if (layout) {
              await supabase.from('site_url_layout')
                .update({ last_audit_screenshot: auditScreenshotUrl })
                .eq('id', layout.id)
            } else {
              await supabase.from('site_url_layout')
                .insert({ site_url_id: siteUrl.id, last_audit_screenshot: auditScreenshotUrl, selectors: [] })
            }
          }
        }

        // Issues de layout levam o screenshot como evidência
        for (const issue of layoutIssues) {
          if (suppressions.has(issue.affected_url)) continue

          let evidenceUrl = auditScreenshotUrl
          const evidenceBuffer = evidenceBuffers.get(issue.affected_url)
          if (evidenceBuffer) {
            const evidencePath = screenshotPath(siteUrl.url, `evidence-${issue.category}`)
            const { data: evidenceUpload } = await supabase.storage
              .from('screenshots')
              .upload(evidencePath, evidenceBuffer, {
                contentType: 'image/jpeg',
                upsert: true,
              })
            if (evidenceUpload) {
              evidenceUrl = supabase.storage
                .from('screenshots')
                .getPublicUrl(evidenceUpload.path).data.publicUrl
            }
          }

          allIssues.push({ ...issue, evidence_url: evidenceUrl })
        }
      }
    }

    // ── Expectation checks (gabarito de links) ────────────────
    if (expectedLinks.length > 0 && !timedOut) {
      const expectationIssues = checkExpectations(expectedLinks, foundUrlMap)
      allIssues.push(...expectationIssues)
    }

    // Deduplicate by affected_url — keep highest severity
    const seen = new Map<string, ClassifiedIssue>()
    for (const issue of allIssues) {
      const existing = seen.get(issue.affected_url)
      if (!existing || _severityRank(issue.severity) > _severityRank(existing.severity)) {
        seen.set(issue.affected_url, issue)
      }
    }
    const unique = Array.from(seen.values())

    if (unique.length > 0) {
      const { error: issuesErr } = await supabase.from('issues').insert(
        unique.map(i => ({ ...i, audit_id: auditId, site_id: siteId, status: 'todo' }))
      )
      if (issuesErr) {
        throw new Error(`Erro ao salvar issues: ${issuesErr.message}`)
      }
    }

    const criticalCount = unique.filter(issue =>
      issue.severity === 'critical' && !regressionSet.has(issue.affected_url)
    ).length
    if (criticalCount > 0) {
      const { data: site } = await supabase.from('sites').select('name').eq('id', siteId).maybeSingle()
      await dispatchNotification({
        role: 'admin',
        type: 'audit_critical',
        title: `${criticalCount} ${criticalCount === 1 ? 'erro crítico encontrado' : 'erros críticos encontrados'}`,
        body: `${site?.name ?? 'Um site'} precisa de atenção.`,
        url: `/audit/${auditId}/results`,
      }).catch(() => {})
    }

    await supabase.from('audits').update({
      status: 'completed',
      finished_at: new Date().toISOString(),
      total_links: totalLinks,
      total_issues: unique.length,
      error_message: timedOut ? 'Tempo limite atingido — análise parcial (URLs restantes puladas).' : null,
    }).eq('id', auditId)

    if (scheduled) {
      await dispatchNotification({
        role: 'admin',
        type: 'audit_weekly_completed',
        title: 'Auditoria semanal concluída',
        body: `${unique.length} ${unique.length === 1 ? 'ocorrência encontrada' : 'ocorrências encontradas'} nesta análise.`,
        url: `/audit/${auditId}/results`,
      }).catch(() => {})
    }

  } catch (err) {
    console.error('Falha ao executar auditoria:', err)
    if (!supabase) return
    await supabase.from('audits').update({
      status: 'failed',
      finished_at: new Date().toISOString(),
      error_message: String(err),
    }).eq('id', auditId)
  }
}

// ─── Helpers ──────────────────────────────────────────────

async function _loadRegressionSet(supabase: AdminClient, siteId: string, currentAuditId: string): Promise<Set<string>> {
  const { data } = await supabase
    .from('audits').select('id').eq('site_id', siteId).eq('status', 'completed')
    .neq('id', currentAuditId).order('finished_at', { ascending: false }).limit(1).maybeSingle()
  if (!data || !('id' in data)) return new Set()
  const { data: issues } = await supabase.from('issues').select('affected_url').eq('audit_id', (data as { id: string }).id).not('affected_url', 'is', null)
  return new Set((issues ?? []).map((i: { affected_url: string }) => i.affected_url).filter(Boolean))
}

async function _loadExpectedLinks(supabase: AdminClient, siteId: string): Promise<ExpectedLink[]> {
  const { data } = await supabase
    .from('site_expected_links')
    .select('id, type, label, expected_url')
    .eq('site_id', siteId)
    .eq('active', true)
  return (data ?? []) as ExpectedLink[]
}

async function _loadLayoutParams(supabase: AdminClient, siteUrlIds: string[]): Promise<Map<string, SiteUrlLayout>> {
  if (siteUrlIds.length === 0) return new Map()
  const { data } = await supabase
    .from('site_url_layout')
    .select('*')
    .in('site_url_id', siteUrlIds)
  const map = new Map<string, SiteUrlLayout>()
  for (const row of (data ?? []) as SiteUrlLayout[]) {
    map.set(row.site_url_id, row)
  }
  return map
}

async function _loadSuppressions(supabase: AdminClient, siteId: string): Promise<Set<string>> {
  const { data } = await supabase.from('audit_suppressions').select('affected_url').eq('site_id', siteId)
  return new Set((data ?? []).map((s: { affected_url: string }) => s.affected_url).filter(Boolean))
}

function _isMainPage(siteUrl: SiteUrl): boolean {
  if (siteUrl.is_blog_sample) return false
  try {
    const depth = new URL(siteUrl.url).pathname.replace(/\/$/, '').split('/').length - 1
    return depth <= 1
  } catch { return false }
}

function _severityRank(s: string): number {
  return s === 'critical' ? 3 : s === 'medium' ? 2 : 1
}

function _shortPath(url: string): string {
  try {
    const { pathname, hostname } = new URL(url)
    return pathname.length > 1 ? pathname : hostname
  } catch { return url.slice(0, 60) }
}
