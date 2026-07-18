import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: {
    default: 'Public Chamber — Your Voice in Parliament',
    template: '%s | Public Chamber',
  },
  description:
    'A real-time civic platform connecting the British public with Parliament. Vote on bills, follow live debates, and hold MPs accountable.',
  keywords: [
    'UK Parliament',
    'democracy',
    'civic engagement',
    'bills',
    'voting',
    'Hansard',
    'MPs',
  ],
  authors: [{ name: 'Public Chamber' }],
  openGraph: {
    type: 'website',
    locale: 'en_GB',
    url: 'https://publicchamber.uk',
    siteName: 'Public Chamber',
    title: 'Public Chamber — Your Voice in Parliament',
    description:
      'A real-time civic platform connecting the British public with Parliament.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Public Chamber — Your Voice in Parliament',
    description:
      'A real-time civic platform connecting the British public with Parliament.',
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en-GB">
      <body className={inter.className}>
        <div className="min-h-screen bg-background">
          {children}
        </div>
      </body>
    </html>
  )
}
