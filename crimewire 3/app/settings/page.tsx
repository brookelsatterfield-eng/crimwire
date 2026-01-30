'use client'

import { useEffect, useState } from 'react'
import Nav from '@/components/Nav'

type Prefs = {
  breakingAlerts: boolean
  digestTime: string
  states: string[]
}

const DEFAULT_PREFS: Prefs = {
  breakingAlerts: true,
  digestTime: '19:00',
  states: [],
}

const ALL_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD',
  'MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC',
  'SD','TN','TX','UT','VT','VA','WA','WV','WI','WY'
]

export default function SettingsPage() {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS)
  const [stateInput, setStateInput] = useState('')

  useEffect(() => {
    try {
      const stored = localStorage.getItem('crimeWirePrefs')
      if (stored) setPrefs({ ...DEFAULT_PREFS, ...JSON.parse(stored) })
    } catch {}
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem('crimeWirePrefs', JSON.stringify(prefs))
    } catch {}
  }, [prefs])

  const filteredStates = stateInput.trim()
    ? ALL_STATES.filter((s) => s.includes(stateInput.trim().toUpperCase()))
    : ALL_STATES

  function toggleState(code: string) {
    setPrefs((p) => ({
      ...p,
      states: p.states.includes(code) ? p.states.filter((s) => s !== code) : [...p.states, code],
    }))
  }

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a', color: 'white' }}>
      <Nav />

      <div style={{ maxWidth: '800px', margin: '0 auto', padding: '32px 24px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: 700, marginBottom: '8px' }}>Settings</h1>
        <p style={{ color: '#9ca3af', marginBottom: '32px' }}>Preferences saved on this device only.</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Alerts Section */}
          <div className="case-card" style={{ padding: '24px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '24px' }}>Alerts</h2>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '16px', borderBottom: '1px solid #262626' }}>
              <div>
                <div style={{ fontWeight: 500, marginBottom: '4px' }}>Breaking alerts</div>
                <div style={{ fontSize: '14px', color: '#9ca3af' }}>Get notified for major case developments</div>
              </div>
              <button
                onClick={() => setPrefs((p) => ({ ...p, breakingAlerts: !p.breakingAlerts }))}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: prefs.breakingAlerts ? '#dc2626' : '#262626',
                  color: 'white',
                }}
              >
                {prefs.breakingAlerts ? 'ON' : 'OFF'}
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '16px' }}>
              <div>
                <div style={{ fontWeight: 500, marginBottom: '4px' }}>Daily digest time</div>
                <div style={{ fontSize: '14px', color: '#9ca3af' }}>When to send your daily summary</div>
              </div>
              <input
                type="time"
                value={prefs.digestTime}
                onChange={(e) => setPrefs((p) => ({ ...p, digestTime: e.target.value }))}
                style={{
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #333',
                  background: '#111',
                  color: 'white',
                }}
              />
            </div>
          </div>

          {/* States Section */}
          <div className="case-card" style={{ padding: '24px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '8px' }}>States</h2>
            <p style={{ fontSize: '14px', color: '#9ca3af', marginBottom: '16px' }}>
              Select states to prioritize local case coverage.
            </p>

            <input
              value={stateInput}
              onChange={(e) => setStateInput(e.target.value)}
              placeholder="Search (e.g., TN, CA, NY)"
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '8px',
                border: '1px solid #333',
                background: '#111',
                color: 'white',
                marginBottom: '16px',
              }}
            />

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {filteredStates.map((code) => {
                const selected = prefs.states.includes(code)
                return (
                  <button
                    key={code}
                    onClick={() => toggleState(code)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      fontSize: '14px',
                      fontWeight: 500,
                      border: selected ? 'none' : '1px solid #333',
                      cursor: 'pointer',
                      backgroundColor: selected ? '#dc2626' : 'transparent',
                      color: selected ? 'white' : '#9ca3af',
                    }}
                  >
                    {code}
                  </button>
                )
              })}
            </div>

            {prefs.states.length > 0 && (
              <p style={{ marginTop: '16px', fontSize: '14px', color: '#9ca3af' }}>
                Selected: <span style={{ color: 'white' }}>{prefs.states.join(', ')}</span>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
