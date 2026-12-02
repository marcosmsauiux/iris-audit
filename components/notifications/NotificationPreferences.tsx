'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import { Bell, BellOff, Check, Send, Smartphone } from 'lucide-react'
import type { NotificationEventType } from '@/lib/notify/events'

interface EventPreference {
  type: NotificationEventType
  group: 'Auditoria' | 'Projetos'
  label: string
  description: string
  enabled: boolean
}

type PushState = 'loading' | 'unsupported' | 'disabled' | 'enabled'

export default function NotificationPreferences() {
  const [events, setEvents] = useState<EventPreference[]>([])
  const [pushState, setPushState] = useState<PushState>('loading')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const response = await fetch('/api/notifications/preferences')
        if (!response.ok) throw new Error('Não foi possível carregar as preferências.')
        const data = await response.json()
        if (active) setEvents(data.events ?? [])

        if (!('serviceWorker' in navigator) || !('PushManager' in window) ||
            !('Notification' in window)) {
          if (active) setPushState('unsupported')
          return
        }
        const registration = await navigator.serviceWorker.ready
        const subscription = await registration.pushManager.getSubscription()
        if (active) setPushState(subscription ? 'enabled' : 'disabled')
      } catch (error) {
        if (active) {
          setMessage(error instanceof Error ? error.message : 'Falha ao carregar.')
          setPushState('disabled')
        }
      }
    }
    void load()
    return () => { active = false }
  }, [])

  async function enablePush() {
    setBusy(true)
    setMessage(null)
    try {
      if (await Notification.requestPermission() !== 'granted') {
        throw new Error('A permissão de notificações não foi concedida.')
      }
      const keyResponse = await fetch('/api/push/subscription')
      const keyData = await keyResponse.json()
      if (!keyResponse.ok || !keyData.publicKey) {
        throw new Error('As chaves VAPID ainda não estão configuradas.')
      }
      const registration = await navigator.serviceWorker.ready
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToArrayBuffer(keyData.publicKey),
      })
      const saveResponse = await fetch('/api/push/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subscription),
      })
      if (!saveResponse.ok) {
        const body = await saveResponse.json()
        throw new Error(body.error || 'Não foi possível salvar este dispositivo.')
      }
      setPushState('enabled')
      setMessage('Notificações ativadas neste dispositivo.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Falha ao ativar notificações.')
    } finally {
      setBusy(false)
    }
  }

  async function disablePush() {
    setBusy(true)
    setMessage(null)
    try {
      const registration = await navigator.serviceWorker.ready
      const subscription = await registration.pushManager.getSubscription()
      if (subscription) {
        await fetch('/api/push/subscription', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        })
        await subscription.unsubscribe()
      }
      setPushState('disabled')
      setMessage('Notificações desativadas neste dispositivo.')
    } catch {
      setMessage('Não foi possível desativar este dispositivo.')
    } finally {
      setBusy(false)
    }
  }

  async function toggleEvent(type: NotificationEventType, enabled: boolean) {
    const previous = events
    setEvents(current => current.map(event =>
      event.type === type ? { ...event, enabled } : event
    ))
    const response = await fetch('/api/notifications/preferences', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, enabled }),
    })
    if (!response.ok) {
      setEvents(previous)
      setMessage('Não foi possível salvar essa preferência.')
    }
  }

  async function sendTest() {
    setBusy(true)
    setMessage(null)
    try {
      const response = await fetch('/api/notifications/test', { method: 'POST' })
      const result = await response.json()
      if (!response.ok || result.sent < 1) {
        throw new Error('Nenhuma notificação foi enviada. Verifique as chaves VAPID.')
      }
      setMessage('Notificação de teste enviada.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Falha no teste.')
    } finally {
      setBusy(false)
    }
  }

  const groups = ['Auditoria', 'Projetos'] as const

  return (
    <div style={{ padding: '28px clamp(18px, 4vw, 48px) 48px', maxWidth: 920, margin: '0 auto' }}>
      <div style={{ marginBottom: 24 }}>
        <p style={{ color: 'var(--violet-primary)', fontFamily: 'Inter, sans-serif', fontSize: 10, letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 8 }}>Configurações</p>
        <h1 style={{ color: 'var(--text-base)', fontSize: 28, fontWeight: 700, margin: 0 }}>Notificações</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 8 }}>Escolha o que o Iris pode avisar neste dispositivo.</p>
      </div>

      <section style={cardStyle}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
          <div style={iconStyle}><Smartphone size={19} /></div>
          <div style={{ flex: 1 }}>
            <h2 style={sectionTitle}>Este dispositivo</h2>
            <p style={sectionDescription}>
              {pushState === 'enabled'
                ? 'Pronto para receber alertas, mesmo com o Iris fechado.'
                : pushState === 'unsupported'
                  ? 'Este navegador não oferece suporte a Web Push.'
                  : 'Ative para receber alertas no celular ou computador.'}
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
              {pushState === 'enabled' ? (
                <>
                  <button type="button" disabled={busy} onClick={sendTest} style={primaryButton}><Send size={14} /> Enviar teste</button>
                  <button type="button" disabled={busy} onClick={disablePush} style={secondaryButton}><BellOff size={14} /> Desativar neste dispositivo</button>
                </>
              ) : (
                <button type="button" disabled={busy || pushState === 'unsupported' || pushState === 'loading'} onClick={enablePush} style={primaryButton}><Bell size={14} /> Ativar notificações</button>
              )}
            </div>
            <p style={{ color: 'var(--text-faint)', fontSize: 11, marginTop: 12 }}>
              No iPhone ou iPad, instale o Iris na Tela de Início antes de ativar (iOS 16.4 ou superior).
            </p>
          </div>
          {pushState === 'enabled' && <Check size={19} color="var(--low)" />}
        </div>
      </section>

      {groups.map(group => {
        const grouped = events.filter(event => event.group === group)
        if (!grouped.length) return null
        return (
          <section key={group} style={{ ...cardStyle, marginTop: 14 }}>
            <h2 style={{ ...sectionTitle, marginBottom: 4 }}>{group}</h2>
            {grouped.map((event, index) => (
              <div key={event.type} style={{ display: 'flex', gap: 16, alignItems: 'center', padding: '16px 0', borderTop: index ? '1px solid var(--border)' : 'none' }}>
                <div style={{ flex: 1 }}>
                  <p style={{ color: 'var(--text-base)', fontSize: 13, fontWeight: 600 }}>{event.label}</p>
                  <p style={{ color: 'var(--text-muted)', fontSize: 11.5, marginTop: 4 }}>{event.description}</p>
                </div>
                <button type="button" role="switch" aria-checked={event.enabled} aria-label={`${event.label}: ${event.enabled ? 'ativado' : 'desativado'}`} onClick={() => void toggleEvent(event.type, !event.enabled)} style={switchStyle(event.enabled)}>
                  <span style={switchKnobStyle(event.enabled)} />
                </button>
              </div>
            ))}
          </section>
        )
      })}

      {message && <p role="status" style={{ marginTop: 14, color: 'var(--text-muted)', fontSize: 12 }}>{message}</p>}
    </div>
  )
}

function urlBase64ToArrayBuffer(value: string): ArrayBuffer {
  const padding = '='.repeat((4 - value.length % 4) % 4)
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(base64), character => character.charCodeAt(0)).buffer
}

const cardStyle: CSSProperties = { padding: 20, borderRadius: 16, border: '1px solid var(--border)', background: 'var(--bg-card)' }
const iconStyle: CSSProperties = { width: 38, height: 38, borderRadius: 11, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--violet-primary)', background: 'var(--accent-soft)', border: '1px solid var(--accent-border)', flexShrink: 0 }
const sectionTitle: CSSProperties = { color: 'var(--text-base)', fontSize: 14, fontWeight: 700, margin: 0 }
const sectionDescription: CSSProperties = { color: 'var(--text-muted)', fontSize: 12, marginTop: 5 }
const primaryButton: CSSProperties = { display: 'inline-flex', gap: 7, alignItems: 'center', border: 'none', borderRadius: 9, padding: '9px 13px', background: 'var(--accent)', color: 'var(--accent-contrast)', fontSize: 11.5, fontWeight: 600, cursor: 'pointer' }
const secondaryButton: CSSProperties = { ...primaryButton, background: 'var(--bg-input)', color: 'var(--text-muted)', border: '1px solid var(--border)' }
const switchStyle = (enabled: boolean): CSSProperties => ({ width: 44, height: 24, borderRadius: 99, padding: 2, border: `1px solid ${enabled ? 'var(--accent-border)' : 'var(--border)'}`, background: enabled ? 'var(--accent)' : 'var(--bg-input)', cursor: 'pointer', transition: 'all .18s ease' })
const switchKnobStyle = (enabled: boolean): CSSProperties => ({ display: 'block', width: 18, height: 18, borderRadius: '50%', background: '#FFFFFF', transform: enabled ? 'translateX(18px)' : 'translateX(0)', transition: 'transform .18s ease' })
