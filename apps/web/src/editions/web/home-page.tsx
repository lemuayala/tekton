import type { Metadata } from 'next'
import { BrowserProjects } from './browser-projects'
import share from './landing/images/compartir.jpg'
import { Landing } from './landing/landing'

const title = 'Tekton · Diseñá tu casa en tu propio terreno'
const description =
  'Dibujá tu casa en 3D sobre tu lote, mirá cómo le da el sol y llevale a tu arquitecto una maqueta que pueda corregir. Gratis y sin cuenta.'

export const metadata: Metadata = {
  metadataBase: new URL('https://tekton-ar.vercel.app'),
  title: { absolute: title },
  description,
  alternates: { canonical: '/' },
  openGraph: {
    title,
    description,
    url: '/',
    siteName: 'Tekton',
    locale: 'es_AR',
    type: 'website',
    images: [
      { url: share.src, width: share.width, height: share.height, alt: 'Una casa diseñada en Tekton' },
    ],
  },
  twitter: { card: 'summary_large_image' },
}

export default function HomePage() {
  return (
    <Landing>
      <BrowserProjects />
    </Landing>
  )
}
