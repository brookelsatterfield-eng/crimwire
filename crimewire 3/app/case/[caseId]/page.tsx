'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import Nav from '@/components/Nav'

type Update = {
  id: string
  source: string
  title: string
  link: string
  publishedAt: string
  tags: string[]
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

export default function CasePage() {
  const params = useParams<{ caseId: string }>()
  const caseId = params?.caseId ? decodeURIComponent(params.caseId) : ''

  const [updates, setUpdates] = useState<Update[]>([])
  const [followed, setFollowed] = useState<string[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    try {
      const stored = localStorage.getItem('followedCases')
      if (stored) setFollowed(JSON.parse(stored))
    } catch {}
  }, [])

  const isFollowing = caseId ? followed.includes(caseId) : false

  function toggleFollow() {
    if (!caseId) return
    const updated = isFollowing ? followed.filter((x) => x !== caseId) : [...followed, caseId]
    setFollowed(updated)
    localStorage.setItem('followedCases', JSON.stringify(updated))
  }

  useEffect(() => {
    async function load() {
      try {
        setLoading(true)
        const res = await fetch('/api/updates', { cache: 'no-store' })
        const data = await res.json()
        setUpdates(Array.isArray(data?.updates) ? data.updates : [])
      } catch {
        setUpdates([])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const caseUpdates = useMemo(() => {
    if (!caseId) return []
    return updates
      .filter((u) => extractCaseTitle(u.title) === caseId)
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
  }, [updates, caseId])

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a', color: 'white' }}>
      <Nav />

      <div style={{ maxWidth: '900px', margin: '0 auto', padding: '32px 24px' }}>
        <Link href="/pulse" style={{ color: '#9ca3af', fontSize: '14px', textDecoration: 'none', display: 'inline-block', marginBottom: '24px' }}>
          ← Back to Pulse
        </Link>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
          <div>
            <h1 style={{ fontSize: '36px', fontWeight: 700, marginBottom: '8px' }}>{caseId || 'Loading…'}</h1>
            <p style={{ color: '#9ca3af' }}>
              {caseUpdates.length} update{caseUpdates.length !== 1 ? 's' : ''}
              {loading ? ' • Loading…' : ''}
            </p>
          </div>

          <button
            onClick={toggleFollow}
            style={{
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

        <div style={{ fontSize: '12px', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '16px' }}>
          Timeline
        </div>

        {caseUpdates.length === 0 ? (
          <div className="case-card" style={{ padding: '48px', textAlign: 'center' }}>
            <p style={{ color: '#9ca3af' }}>No updates found for this case yet.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {caseUpdates.map((u) => (
              <a
                key={u.id}
                href={u.link}
                target="_blank"
                rel="noopener noreferrer"
                className="case-card"
                style={{ display: 'block', padding: '20px', textDecoration: 'none' }}
              >
                <div style={{ fontSize: '14px', color: '#9ca3af', marginBottom: '8px' }}>
                  {u.source} • {new Date(u.publishedAt).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                </div>
                <h3 style={{ fontSize: '18px', fontWeight: 600, color: 'white', marginBottom: '12px' }}>{u.title}</h3>
                {u.tags?.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {u.tags.map((t) => (
                      <span
                        key={`${u.id}-${t}`}
                        style={{ fontSize: '12px', padding: '4px 8px', borderRadius: '6px', background: '#1a1a1a', border: '1px solid #333', color: '#9ca3af' }}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
