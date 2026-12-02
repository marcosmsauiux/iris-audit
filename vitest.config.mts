import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

/**
 * Os testes rodam em Node puro, sem ambiente de navegador.
 *
 * O que está coberto é a lógica pura: classificação de problemas, permissões,
 * progresso e extração de links. Componente de interface não entra aqui, e é
 * uma lacuna declarada no README em vez de disfarçada.
 */
export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('.', import.meta.url)) },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
})
