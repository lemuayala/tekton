import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { NextConfig } from 'next'

const appDir = path.dirname(fileURLToPath(import.meta.url))

const nextConfig: NextConfig = {
  // Pascal publica sus paquetes como TypeScript fuente: Next los compila (igual que en apps/editor de Pascal).
  transpilePackages: [
    'three',
    '@pascal-app/core',
    '@pascal-app/viewer',
    '@pascal-app/editor',
    '@pascal-app/nodes',
    '@tekton/domain',
    '@tekton/mcp',
    '@tekton/pascal-host',
    '@tekton/scene',
    '@tekton/storage',
    '@tekton/ui',
  ],
  // El almacén SQLite corre solo en el servidor, con node:sqlite.
  serverExternalPackages: ['@pascal-app/mcp'],
  turbopack: { root: path.resolve(appDir, '../..') },
  // Los íconos son SVG propios y la app corre local: no hace falta el optimizador de imágenes.
  images: { unoptimized: true },
  // La guía para agentes de este repo es la de la raíz (CLAUDE.md / AGENTS.md).
  agentRules: false,
  typedRoutes: true,
  poweredByHeader: false,
}

export default nextConfig
