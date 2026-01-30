import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'CrimeWire',
  description: 'True crime case tracking and updates',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
