import './globals.css'
import type { Metadata, Viewport } from 'next'
import Nav from '@/components/Nav'
import Snowfall from '@/components/Snowfall'
import { I18nProvider } from '@/components/I18nProvider'

export const metadata: Metadata = {
  title: 'HESHAN OFC • Official All-In-One Media & AI Platform',
  description:
    'Download 4K videos, 320kbps music, movies, and enhance photos with zero-log privacy on app.heshanofc.site.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'HESHAN OFC',
  },
  icons: {
    icon: '/icon-192.png',
    apple: '/icon-512.png',
  },
}

export const viewport: Viewport = {
  themeColor: '#07080d',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <I18nProvider>
          <div className="orbs" aria-hidden>
            <i />
            <i />
            <i />
          </div>
          <Snowfall />
          <Nav />
          <main>{children}</main>
          <footer>
            <div style={{ marginBottom: 6, fontWeight: 700, color: '#cbd5e1' }}>
              app.heshanofc.site • Official Platform
            </div>
            <div>
              © {new Date().getFullYear()} HESHAN OFC • DL WEB 2026 👑
            </div>
          </footer>
        </I18nProvider>
      </body>
    </html>
  )
}
