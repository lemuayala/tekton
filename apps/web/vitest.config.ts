import { fileURLToPath } from 'node:url'
import { vitestPreset } from '@tekton/config/vitest.preset'
import { defineConfig, mergeConfig } from 'vitest/config'

export default mergeConfig(
  vitestPreset,
  defineConfig({
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    test: { environment: 'node' },
  }),
)
