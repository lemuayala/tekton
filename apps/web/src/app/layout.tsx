import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import type { ReactNode } from 'react'
import './globals.css'

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  title: { default: 'Tekton', template: '%s · Tekton' },
  description: 'Diseñá tu casa en tu propio terreno y llevale una maqueta a tu arquitecto.',
}

export const viewport: Viewport = { themeColor: '#0c0a09', colorScheme: 'dark' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-AR" className={`dark ${geistSans.variable} ${geistMono.variable}`}>
      <body className="min-h-full bg-tk-bg font-sans text-tk-text antialiased">{children}</body>
    </html>
  )
}
