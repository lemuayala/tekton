import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { NextConfig } from 'next'
import { securityHeaders } from './security-headers'

const appDir = path.dirname(fileURLToPath(import.meta.url))

/**
 * Dos ediciones del mismo código (docs/adr/0006). La web no incluye las rutas `*.local.ts` ni `src/editions/local`: ni la API, ni la base de
 * datos, ni la clave de la IA llegan a publicarse. En Vercel es siempre la web, aunque falte la variable.
 */
const isWeb = process.env.TEKTON_EDITION === 'web' || Boolean(process.env.VERCEL)

const nextConfig: NextConfig = {
  pageExtensions: isWeb ? ['tsx', 'ts'] : ['local.ts', 'tsx', 'ts'],
  distDir: isWeb ? '.next-web' : '.next',
  typescript: { tsconfigPath: isWeb ? 'tsconfig.web.json' : 'tsconfig.json' },
  headers: async () =>
    // En desarrollo, React y la recarga automática necesitan permisos que la política no da.
    process.env.NODE_ENV === 'production' ? [{ source: '/:path*', headers: securityHeaders }] : [],
  // Pascal publica sus paquetes como TypeScript fuente: Next los compila (igual que en apps/editor de Pascal).
  transpilePackages: [
    'three',
    '@pascal-app/viewer',
    '@pascal-app/editor',
    '@pascal-app/nodes',
    '@tekton/assistant',
    '@tekton/domain',
    '@tekton/mcp',
    '@tekton/pascal-host',
    '@tekton/scene',
    '@tekton/storage',
    '@tekton/ui',
  ],
  // En el servidor los carga Node: el almacén usa node:sqlite, y el motor (core) tiene que ser la misma copia para los dos.
  serverExternalPackages: ['@pascal-app/core', '@pascal-app/mcp'],
  turbopack: { root: path.resolve(appDir, '../..') },
  // El editor pide sus íconos con next/image y los nuestros son SVG, que el optimizador rechaza. Las fotos de la
  // portada ya vienen en dos tamaños (docs/portada.md).
  images: { unoptimized: true },
  // La guía para agentes de este repo es la de la raíz (CLAUDE.md / AGENTS.md).
  agentRules: false,
  typedRoutes: true,
  poweredByHeader: false,
}

export default nextConfig
