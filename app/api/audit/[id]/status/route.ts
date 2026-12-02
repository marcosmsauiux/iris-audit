import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: audit } = await supabase
    .from('audits')
    .select('*')
    .eq('id', id)
    .single()

  if (!audit) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { count } = await supabase
    .from('issues')
    .select('*', { count: 'exact', head: true })
    .eq('audit_id', id)

  return NextResponse.json({ ...audit, issues_found: count ?? 0 })
}
