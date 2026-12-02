'use client'

import { useEffect, useState } from 'react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

function isStandalone() {
  if (typeof window === 'undefined') return false
  const navigatorWithStandalone = window.navigator as Navigator & { standalone?: boolean }
  return window.matchMedia('(display-mode: standalone)').matches || navigatorWithStandalone.standalone === true
}

function isIosDevice() {
  if (typeof window === 'undefined') return false
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent)
}

export default function PwaRegistration() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [showIosHelp, setShowIosHelp] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const [standalone, setStandalone] = useState(isStandalone)

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Push remains optional; registration failure must not affect the app.
    })
  }, [])

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as BeforeInstallPromptEvent)
    }

    const handleInstalled = () => {
      setStandalone(true)
      setInstallPrompt(null)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleInstalled)
    }
  }, [])

  if (standalone || dismissed) return null

  const shouldShowInstall = installPrompt || isIosDevice()
  if (!shouldShowInstall) return null

  async function installApp() {
    if (installPrompt) {
      await installPrompt.prompt()
      await installPrompt.userChoice.catch(() => null)
      setInstallPrompt(null)
      return
    }

    setShowIosHelp(true)
  }

  return (
    <div
      style={{
        position: 'fixed',
        left: 12,
        right: 12,
        bottom: 12,
        zIndex: 120,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 420,
          border: '1px solid var(--border)',
          borderRadius: 18,
          background: 'var(--bg-modal)',
          boxShadow: '0 18px 55px -22px rgba(5,6,5,0.7)',
          padding: 12,
          pointerEvents: 'auto',
        }}
      >
        {showIosHelp ? (
          <div style={{ display: 'grid', gap: 10 }}>
            <p style={{ margin: 0, color: 'var(--text-base)', fontSize: 13, fontWeight: 700 }}>
              Salvar Iris na tela inicial
            </p>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 12, lineHeight: 1.45 }}>
              No iPhone, toque em compartilhar no Safari e escolha “Adicionar à Tela de Início”.
            </p>
            <button
              type="button"
              onClick={() => setShowIosHelp(false)}
              style={{
                border: '1px solid var(--border)',
                borderRadius: 12,
                background: 'var(--bg-input)',
                color: 'var(--text-base)',
                padding: '10px 12px',
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              Entendi
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ margin: 0, color: 'var(--text-base)', fontSize: 13, fontWeight: 700 }}>
                Salvar Iris na tela inicial
              </p>
              <p style={{ margin: '2px 0 0', color: 'var(--text-muted)', fontSize: 11.5 }}>
                Acesse como app no celular.
              </p>
            </div>
            <button
              type="button"
              onClick={installApp}
              style={{
                border: 'none',
                borderRadius: 12,
                background: 'var(--violet-primary)',
                color: '#FFFFFF',
                padding: '10px 12px',
                fontSize: 12,
                fontWeight: 800,
                whiteSpace: 'nowrap',
              }}
            >
              Salvar
            </button>
            <button
              type="button"
              aria-label="Fechar"
              onClick={() => setDismissed(true)}
              style={{
                width: 34,
                height: 34,
                borderRadius: 12,
                border: '1px solid var(--border)',
                background: 'transparent',
                color: 'var(--text-muted)',
                fontSize: 18,
                lineHeight: 1,
              }}
            >
              ×
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
