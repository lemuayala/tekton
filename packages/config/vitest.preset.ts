import type { ViteUserConfig } from 'vitest/config'

/** Configuración común de Vitest para todos los paquetes. Cada paquete la extiende. */
export const vitestPreset: ViteUserConfig = {
  test: {
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**'],
      exclude: ['src/**/*.test.*', 'src/**/index.ts'],
    },
  },
}
