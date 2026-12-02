import type { Metadata, Viewport } from 'next'
import './globals.css'
import { ThemeProvider } from '@/components/iris/ThemeProvider'
import PwaRegistration from '@/components/iris/PwaRegistration'

export const metadata: Metadata = {
  title: 'Iris: Auditoria Visual em Tempo Real',
  description: 'Auditoria contínua de sites e acompanhamento de projetos',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'Iris',
    statusBarStyle: 'black-translucent',
  },
  icons: {
    icon: '/icon.svg',
    apple: '/apple-touch-icon.png',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="h-full dark" suppressHydrationWarning>
      <body className="h-full">
        <ThemeProvider>
          <PwaRegistration />
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
