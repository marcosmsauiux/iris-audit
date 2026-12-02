import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/projetos/api'

export async function POST(req: Request) {
  const auth = await requireAdmin()
  if (!auth.ok) return auth.res
  const { supabase } = auth

  const body = await req.json()
  if (!body.name?.trim()) return NextResponse.json({ error: 'Nome obrigatório' }, { status: 400 })

  const { count } = await supabase.from('workspaces').select('*', { count: 'exact', head: true })
  const { data, error } = await supabase
    .from('workspaces')
    .insert({
      name: body.name.trim(),
      color: body.color || '#77FE02',
      sort_order: count ?? 0,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
