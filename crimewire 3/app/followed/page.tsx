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
  latestAt: string | null
  newCount: number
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

function safeTimeAgo(iso: string) {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return 'Unknown'
  const diffMs = Date.now() - d.getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}

export default function FollowedPage() {
  const [updates, setUpdates] = useState<Update[]>([])
  const [loading, setLoading] = useState(false)
  const [followedCases, setFollowedCases] = useState<string[]>([])
  const [lastSeenByCase, setLastSeenByCase] = useState<Record<string, string>>({})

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
      const fc = localStorage.getItem('followedCases')
      const seen = localStorage.getItem('lastSeenByCase')
      if (fc) setFollowedCases(JSON.parse(fc))
      if (seen) setLastSeenByCase(JSON.parse(seen))
    } catch {}
  }, [])

  function toggleFollow(caseId: string) {
    const updated = followedCases.includes(caseId)
      ? followedCases.filter((x) => x !== caseId)
      : [...followedCases, caseId]
    setFollowedCases(updated)
    localStorage.setItem('followedCases', JSON.stringify(updated))
  }

  const followedClusters: CaseCluster[] = useMemo(() => {
    if (!updates.length || !followedCases.length) return []

    const map: Record<string, Update[]> = {}
    for (const u of updates) {
      const key = extractCaseTitle(u.title)
      if (!map[key]) map[key] = []
      map[key].push(u)
    }

    const clusters: CaseCluster[] = followedCases.map((caseId) => {
      const items = (map[caseId] || []).slice().sort((a, b) => {
        return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      })

      const lastSeen = lastSeenByCase[caseId]
      const newCount = lastSeen
        ? items.filter((u) => new Date(u.publishedAt).getTime() > new Date(lastSeen).getTime()).length
        : items.length

      return { caseId, title: caseId, updates: items, latestAt: items[0]?.publishedAt ?? null, newCount }
    })

    clusters.sort((a, b) => {
      const at = a.latestAt ? new Date(a.latestAt).getTime() : -1
      const bt = b.latestAt ? new Date(b.latestAt).getTime() : -1
      return bt - at
    })

    return clusters
  }, [updates, followedCases, lastSeenByCase])

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a', color: 'white' }}>
      <Nav />

      <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '32px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
          <div>
            <h1 style={{ fontSize: '32px', fontWeight: 700, marginBottom: '8px' }}>Followed</h1>
            <p style={{ color: '#9ca3af' }}>Your cases, organized. New updates highlighted.</p>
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

        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {followedClusters.length === 0 ? (
            <div className="case-card" style={{ padding: '48px', textAlign: 'center' }}>
              <p style={{ color: '#9ca3af', fontSize: '18px', marginBottom: '12px' }}>
                {followedCases.length === 0
                  ? "You're not following any cases yet."
                  : 'No updates for your followed cases.'}
              </p>
              {followedCases.length === 0 && (
                <Link href="/pulse" style={{ color: '#ef4444', fontWeight: 500, textDecoration: 'none' }}>
                  Go to Pulse and follow some cases →
                </Link>
              )}
            </div>
          ) : (
            followedClusters.map((c) => {
              const href = `/case/${encodeURIComponent(c.caseId)}`

              return (
                <div key={c.caseId} className="case-card" style={{ padding: '24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                        <Link href={href} style={{ textDecoration: 'none' }}>
                          <h2 style={{ fontSize: '24px', fontWeight: 700, color: 'white' }}>{c.title}</h2>
                        </Link>
                        {c.newCount > 0 && (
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
                            NEW {c.newCount}
                          </span>
                        )}
                      </div>
                      <p style={{ color: '#9ca3af', fontSize: '14px' }}>
                        {c.updates.length} update{c.updates.length !== 1 ? 's' : ''}
                        {c.latestAt ? ` • Last update ${safeTimeAgo(c.latestAt)}` : ' • No updates yet'}
                      </p>
                    </div>

                    <button
                      onClick={() => toggleFollow(c.caseId)}
                      style={{
                        padding: '10px 16px',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontWeight: 600,
                        border: '1px solid #7f1d1d',
                        cursor: 'pointer',
                        backgroundColor: '#1a1a1a',
                        color: '#ef4444',
                      }}
                    >
                      FOLLOWING
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {c.updates.slice(0, 3).map((u) => (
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

                  {c.updates.length > 3 && (
                    <Link
                      href={href}
                      style={{ display: 'inline-block', marginTop: '16px', color: '#ef4444', fontSize: '14px', fontWeight: 500, textDecoration: 'none' }}
                    >
                      + {c.updates.length - 3} more updates →
                    </Link>
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
