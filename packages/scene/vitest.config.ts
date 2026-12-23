import { vitestPreset } from '@tekton/config/vitest.preset'
import { defineConfig, mergeConfig } from 'vitest/config'

export default mergeConfig(vitestPreset, defineConfig({ test: { environment: 'node' } }))
