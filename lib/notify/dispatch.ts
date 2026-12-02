import webpush, { type PushSubscription } from 'web-push'
import { createAdminClient } from '@/lib/supabase/server'
import {
  NOTIFICATION_EVENTS,
  type NotificationEventType,
} from './events'
import type { Role } from '@/types/database'

interface DispatchInput {
  userId?: string
  role?: Role
  type: NotificationEventType
  title: string
  body: string
  url: string
  /** Reserved for an explicit user-initiated test notification. */
  bypassPreference?: boolean
}

interface StoredSubscription {
  id: string
  user_id: string
  endpoint: string
  keys: { p256dh: string; auth: string }
}

export interface DispatchResult {
  targetedUsers: number
  sent: number
  removed: number
  skipped: boolean
}

export async function dispatchNotification(
  input: DispatchInput
): Promise<DispatchResult> {
  const publicKey = process.env.VAPID_PUBLIC_KEY?.trim()
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim()
  const subject = process.env.VAPID_SUBJECT?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    'mailto:admin@iris.local'

  if (!publicKey || !privateKey) {
    return { targetedUsers: 0, sent: 0, removed: 0, skipped: true }
  }

  const event = NOTIFICATION_EVENTS[input.type]
  const supabase = createAdminClient()
  let profilesQuery = supabase.from('profiles').select('id, role')
  if (input.userId) profilesQuery = profilesQuery.eq('id', input.userId)
  if (input.role) profilesQuery = profilesQuery.eq('role', input.role)
  const { data: profiles } = await profilesQuery

  const eligibleIds = (profiles ?? [])
    .filter(profile => event.roles.includes(profile.role as never))
    .map(profile => profile.id as string)
  if (eligibleIds.length === 0) {
    return { targetedUsers: 0, sent: 0, removed: 0, skipped: false }
  }

  const [{ data: preferences }, { data: subscriptions }] = await Promise.all([
    supabase.from('notification_preferences')
      .select('user_id, enabled')
      .in('user_id', eligibleIds)
      .eq('event_type', input.type),
    supabase.from('push_subscriptions')
      .select('id, user_id, endpoint, keys')
      .in('user_id', eligibleIds),
  ])

  const preferencesByUser = new Map(
    (preferences ?? []).map(item => [item.user_id as string, item.enabled as boolean])
  )
  const enabledIds = new Set(eligibleIds.filter(userId =>
    input.bypassPreference ||
    (preferencesByUser.get(userId) ?? event.defaultEnabled)
  ))
  const targets = (subscriptions ?? [])
    .filter(item => enabledIds.has(item.user_id as string)) as StoredSubscription[]

  webpush.setVapidDetails(subject, publicKey, privateKey)

  let sent = 0
  let removed = 0
  await Promise.all(targets.map(async subscription => {
    const pushSubscription: PushSubscription = {
      endpoint: subscription.endpoint,
      keys: subscription.keys,
    }
    try {
      await webpush.sendNotification(pushSubscription, JSON.stringify({
        title: input.title,
        body: input.body,
        url: input.url,
        type: input.type,
        icon: '/icon.svg',
        badge: '/icon.svg',
      }), {
        TTL: 60 * 60 * 6,
        urgency: input.type === 'audit_critical' ? 'high' : 'normal',
        topic: input.type.replace(/_/g, '-').slice(0, 32),
      })
      sent += 1
    } catch (error) {
      const statusCode = (error as { statusCode?: number }).statusCode
      if (statusCode === 404 || statusCode === 410) {
        await supabase.from('push_subscriptions').delete().eq('id', subscription.id)
        removed += 1
      }
    }
  }))

  return {
    targetedUsers: enabledIds.size,
    sent,
    removed,
    skipped: false,
  }
}
