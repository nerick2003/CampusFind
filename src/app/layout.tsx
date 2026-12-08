import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { AuthProvider } from '@/contexts/auth-context'
import { ThemeToggle } from '@/components/layout/theme-toggle'
import { themeInitScript } from '@/lib/theme'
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
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#12211e' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className={`${bodyFont.variable} ${displayFont.variable} antialiased`}>
        <AuthProvider>{children}</AuthProvider>
        <ThemeToggle />
      </body>
    </html>
  )
}
