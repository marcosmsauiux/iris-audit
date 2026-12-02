import { createClient } from '@/lib/supabase/server'
import { notFound, redirect } from 'next/navigation'
import { can } from '@/lib/permissions'
import SiteHubClient from './SiteHubClient'
import type { SiteUrl, SiteExpectedLink, SiteUrlLayout } from '@/types/database'

interface Props { params: Promise<{ siteId: string }> }

export const dynamic = 'force-dynamic'

export default async function SiteDetailPage({ params }: Props) {
  const { siteId } = await params
  const supabase   = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile }  = await supabase.from('profiles').select('*').eq('id', user!.id).single()

  if (!can(profile, 'sites')) redirect('/dashboard')

  const { data: site } = await supabase.from('sites').select('*').eq('id', siteId).single()
  if (!site) notFound()

  const isAdmin = profile?.role === 'admin'

  const [{ data: issues }, { data: audits }] = await Promise.all([
    supabase.from('issues').select('*').eq('site_id', siteId).order('detected_at', { ascending: false }),
    supabase.from('audits').select('*').eq('site_id', siteId).order('started_at', { ascending: false }).limit(20),
  ])

  // Dados da aba "URLs & parâmetros" — só admin
  let urls: SiteUrl[] = []
  let expectedLinks: SiteExpectedLink[] = []
  let layoutParams: Record<string, SiteUrlLayout> = {}

  if (isAdmin) {
    const [{ data: u }, { data: el }] = await Promise.all([
      supabase.from('site_urls').select('*').eq('site_id', siteId).order('created_at', { ascending: true }),
      supabase.from('site_expected_links').select('*').eq('site_id', siteId).order('created_at', { ascending: true }),
    ])
    urls = (u ?? []) as SiteUrl[]
    expectedLinks = (el ?? []) as SiteExpectedLink[]
    const urlIds = urls.map(x => x.id)
    const { data: layoutRows } = urlIds.length > 0
      ? await supabase.from('site_url_layout').select('*').in('site_url_id', urlIds)
      : { data: [] }
    layoutParams = Object.fromEntries((layoutRows ?? []).map((r: SiteUrlLayout) => [r.site_url_id, r]))
  }

  return (
    <SiteHubClient
      site={site}
      issues={issues ?? []}
      audits={audits ?? []}
      isAdmin={isAdmin}
      urls={urls}
      expectedLinks={expectedLinks}
      layoutParams={layoutParams}
    />
  )
}
