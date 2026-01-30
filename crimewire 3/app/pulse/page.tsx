'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Nav from '@/components/Nav'

type Update = {
  id: string
  source: string
  title: string
  link: string
  publishedAt: string
  tags: string[]
}

type CaseCluster = {
  caseId: string
  title: string
  updates: Update[]
  hasNew: boolean
}

function extractCaseTitle(title: string): string {
  const lower = title.toLowerCase()
  if (lower.includes('kohberger')) return 'Bryan Kohberger'
  if (lower.includes('idaho') && (lower.includes('murder') || lower.includes('student'))) return 'Idaho Murders'
  if (lower.includes('murdaugh')) return 'Alex Murdaugh'
  if (lower.includes('delphi')) return 'Delphi Murders'
  if (lower.includes('gilgo') || lower.includes('heuermann')) return 'Gilgo Beach'
  if (lower.includes('lori vallow') || lower.includes('daybell')) return 'Lori Vallow Daybell'
  return title.split(' ').slice(0, 5).join(' ')
}

function isWithin24Hours(dateStr: string): boolean {
  const date = new Date(dateStr)
  if (isNaN(date.getTime())) return false
  return Date.now() - date.getTime() < 24 * 60 * 60 * 1000
}

export default function PulsePage() {
  const [updates, setUpdates] = useState<Update[]>([])
  const [followed, setFollowed] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const fetchUpdates = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/updates', { cache: 'no-store' })
      const data = await res.json()
      setUpdates(Array.isArray(data?.updates) ? data.updates : [])
    } catch (e) {
      console.error(e)
      setUpdates([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUpdates()
    const interval = setInterval(fetchUpdates, 600_000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    try {
      const stored = localStorage.getItem('followedCases')
      if (stored) setFollowed(JSON.parse(stored))
    } catch {}
  }, [])

  function toggleFollow(id: string) {
    const updated = followed.includes(id)
      ? followed.filter((x) => x !== id)
      : [...followed, id]
    setFollowed(updated)
    localStorage.setItem('followedCases', JSON.stringify(updated))
  }

  const clusteredCases: CaseCluster[] = useMemo(() => {
    const map: Record<string, Update[]> = {}
    updates.forEach((u) => {
      const key = extractCaseTitle(u.title)
      if (!map[key]) map[key] = []
      map[key].push(u)
    })

    return Object.entries(map)
      .map(([key, items]) => {
        const sorted = items.sort(
          (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
        )
        return {
          caseId: key,
          title: key,
          updates: sorted,
          hasNew: sorted.some((u) => isWithin24Hours(u.publishedAt)),
        }
      })
      .sort((a, b) => {
        const aTime = new Date(a.updates[0]?.publishedAt || 0).getTime()
        const bTime = new Date(b.updates[0]?.publishedAt || 0).getTime()
        return bTime - aTime
      })
      .slice(0, 25)
  }, [updates])

  const filteredCases = searchQuery
    ? clusteredCases.filter((c) => c.title.toLowerCase().includes(searchQuery.toLowerCase()))
    : clusteredCases

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a', color: 'white' }}>
      <Nav />

      <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '32px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
          <div>
            <h1 style={{ fontSize: '32px', fontWeight: 700, marginBottom: '8px' }}>Pulse</h1>
            <p style={{ color: '#9ca3af' }}>Breaking case updates, auto-clustered</p>
          </div>
          <button
            onClick={fetchUpdates}
            disabled={loading}
            style={{
              padding: '10px 20px',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: 600,
              border: 'none',
              cursor: loading ? 'not-allowed' : 'pointer',
              backgroundColor: loading ? '#7f1d1d' : '#dc2626',
              color: 'white',
            }}
          >
            {loading ? 'REFRESHING...' : 'REFRESH'}
          </button>
        </div>

        <input
          type="text"
          placeholder="Search cases... (Kohberger, Murdaugh, Delphi...)"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            width: '100%',
            padding: '16px',
            borderRadius: '12px',
            fontSize: '14px',
            border: '1px solid #333',
            background: '#111',
            color: 'white',
            marginBottom: '32px',
          }}
        />

        {loading && updates.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px 0' }}>
            <div style={{
              width: '48px',
              height: '48px',
              border: '4px solid #dc2626',
              borderTopColor: 'transparent',
              borderRadius: '50%',
              margin: '0 auto 16px',
              animation: 'spin 1s linear infinite'
            }} />
            <p style={{ color: '#9ca3af' }}>Loading updates...</p>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        ) : filteredCases.length === 0 ? (
          <div className="case-card" style={{ padding: '48px', textAlign: 'center' }}>
            <p style={{ color: '#9ca3af', fontSize: '18px' }}>
              {searchQuery ? 'No cases found matching your search.' : 'No updates yet.'}
            </p>
            {!searchQuery && (
              <p style={{ color: '#6b7280', marginTop: '8px', fontSize: '14px' }}>
                Run: <code style={{ background: '#1a1a1a', padding: '4px 8px', borderRadius: '4px' }}>curl -X POST http://localhost:3000/api/ingest</code>
              </p>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {filteredCases.map((caseItem) => {
              const isFollowing = followed.includes(caseItem.caseId)
              const latest = caseItem.updates[0]

              return (
                <div key={caseItem.caseId} className="case-card" style={{ padding: '24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                        <Link href={`/case/${encodeURIComponent(caseItem.caseId)}`} style={{ textDecoration: 'none' }}>
                          <h2 style={{ fontSize: '24px', fontWeight: 700, color: 'white' }}>
                            {caseItem.title}
                          </h2>
                        </Link>
                        {caseItem.hasNew && (
                          <span
                            className="animate-pulse-badge"
                            style={{
                              padding: '4px 8px',
                              borderRadius: '4px',
                              fontSize: '12px',
                              fontWeight: 700,
                              backgroundColor: '#dc2626',
                              color: 'white',
                            }}
                          >
                            NEW
                          </span>
                        )}
                      </div>
                      <p style={{ color: '#9ca3af', fontSize: '14px' }}>
                        {caseItem.updates.length} update{caseItem.updates.length !== 1 ? 's' : ''} •
                        Last: {new Date(latest?.publishedAt).toLocaleDateString()}
                      </p>
                    </div>

                    <button
                      onClick={() => toggleFollow(caseItem.caseId)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '10px 16px',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontWeight: 600,
                        border: isFollowing ? '1px solid #7f1d1d' : 'none',
                        cursor: 'pointer',
                        backgroundColor: isFollowing ? '#1a1a1a' : '#dc2626',
                        color: isFollowing ? '#ef4444' : 'white',
                      }}
                    >
                      {isFollowing ? 'FOLLOWING' : 'FOLLOW'}
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {caseItem.updates.slice(0, 4).map((u) => (
                      <a
                        key={u.id}
                        href={u.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: 'block',
                          padding: '12px',
                          borderLeft: '2px solid transparent',
                          textDecoration: 'none',
                          transition: 'all 0.2s',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderLeftColor = '#dc2626'
                          e.currentTarget.style.paddingLeft = '16px'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderLeftColor = 'transparent'
                          e.currentTarget.style.paddingLeft = '12px'
                        }}
                      >
                        <p style={{ color: 'white', fontSize: '14px', fontWeight: 500, marginBottom: '4px' }}>
                          {u.title}
                        </p>
                        <p style={{ color: '#6b7280', fontSize: '12px' }}>
                          {u.source} • {new Date(u.publishedAt).toLocaleDateString()}
                        </p>
                      </a>
                    ))}
                  </div>

                  {caseItem.updates.length > 4 && (
                    <Link
                      href={`/case/${encodeURIComponent(caseItem.caseId)}`}
                      style={{
                        display: 'inline-block',
                        marginTop: '16px',
                        color: '#ef4444',
                        fontSize: '14px',
                        fontWeight: 500,
                        textDecoration: 'none'
                      }}
                    >
                      + {caseItem.updates.length - 4} more updates →
                    </Link>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
