'use client'

import { createContext, useContext, useEffect } from 'react'

// Dark-only. O light mode foi removido; mantemos o hook exportado
// para não quebrar imports existentes. `toggle` é no-op.
export type Theme = 'dark'

interface ThemeContextType {
  theme: Theme
  toggle: () => void
}

const ThemeContext = createContext<ThemeContextType>({ theme: 'dark', toggle: () => {} })

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const html = document.documentElement
    html.classList.remove('light')
    html.classList.add('dark')
    html.style.colorScheme = 'dark'
  }, [])

  return (
    <ThemeContext.Provider value={{ theme: 'dark', toggle: () => {} }}>
      {children}
    </ThemeContext.Provider>
  )
}

export const useTheme = () => useContext(ThemeContext)
