import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import {
  eventsForRole,
  NOTIFICATION_EVENTS,
  type NotificationEventType,
} from '@/lib/notify/events'
import type { Role } from '@/types/database'

async function context() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { supabase, user: null, role: null }
  const { data: profile } = await supabase.from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()
  return { supabase, user, role: (profile?.role ?? null) as Role | null }
}

export async function GET() {
  const { supabase, user, role } = await context()
  if (!user || !role) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data, error } = await supabase.from('notification_preferences')
    .select('event_type, enabled')
    .eq('user_id', user.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const stored = new Map(
    (data ?? []).map(item => [item.event_type as NotificationEventType, item.enabled as boolean])
  )
  return NextResponse.json({
    events: eventsForRole(role).map(event => ({
      ...event,
      enabled: stored.get(event.type) ?? event.defaultEnabled,
    })),
  })
}

export async function PUT(request: Request) {
  const { supabase, user, role } = await context()
  if (!user || !role) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json() as {
    type?: NotificationEventType
    enabled?: boolean
  }
  const event = body.type ? NOTIFICATION_EVENTS[body.type] : null
  if (!body.type || !event || typeof body.enabled !== 'boolean' ||
      !event.roles.includes(role as never)) {
    return NextResponse.json({ error: 'Preferência inválida' }, { status: 400 })
  }

  const { error } = await supabase.from('notification_preferences').upsert({
    user_id: user.id,
    event_type: body.type,
    enabled: body.enabled,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id,event_type' })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
