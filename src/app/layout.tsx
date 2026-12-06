import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { AuthProvider } from '@/contexts/auth-context'
import './globals.css'

const bodyFont = localFont({
  src: '../fonts/dm-sans.woff2',
  variable: '--font-body',
  weight: '100 1000',
  display: 'swap',
})

const displayFont = localFont({
  src: '../fonts/fraunces.woff2',
  variable: '--font-display',
  weight: '100 900',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'CampusFind',
  description:
    'Campus lost-and-found management with ownership verification and AI assistance',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`${bodyFont.variable} ${displayFont.variable} antialiased`}>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  )
}
