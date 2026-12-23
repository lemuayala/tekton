import { vitestPreset } from '@tekton/config/vitest.preset'
import react from '@vitejs/plugin-react'
import { defineConfig, mergeConfig } from 'vitest/config'

export default mergeConfig(
  vitestPreset,
  defineConfig({ plugins: [react()], test: { environment: 'happy-dom' } }),
)
