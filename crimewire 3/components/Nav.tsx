'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const navItems = [
  { href: '/pulse', label: 'Pulse' },
  { href: '/followed', label: 'Followed' },
  { href: '/settings', label: 'Settings' },
]

export default function Nav() {
  const pathname = usePathname()

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        borderBottom: '1px solid #262626',
        background: 'rgba(10, 10, 10, 0.8)',
        backdropFilter: 'blur(12px)',
      }}
    >
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '16px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '32px' }}>
            <Link href="/pulse" style={{ textDecoration: 'none' }}>
              <span style={{ fontSize: '24px', fontWeight: 800, color: 'white' }}>
                CRIME<span style={{ color: '#dc2626' }}>WIRE</span>
              </span>
            </Link>

            <nav style={{ display: 'flex', gap: '4px' }}>
              {navItems.map((item) => {
                const isActive = pathname === item.href || pathname?.startsWith(item.href + '/')
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '8px',
                      fontSize: '14px',
                      fontWeight: 500,
                      textDecoration: 'none',
                      transition: 'all 0.2s',
                      backgroundColor: isActive ? '#dc2626' : 'transparent',
                      color: isActive ? 'white' : '#9ca3af',
                    }}
                  >
                    {item.label}
                  </Link>
                )
              })}
            </nav>
          </div>
        </div>
      </div>
    </header>
  )
}
