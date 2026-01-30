import { NextResponse } from 'next/server'
import fs from 'fs/promises'
import path from 'path'
import Parser from 'rss-parser'

export const dynamic = 'force-dynamic'

type Feed = { name: string; url: string; tags?: string[] }
type Update = {
  id: string
  source: string
  title: string
  link: string
  publishedAt: string
  tags: string[]
}

function dataPath(file: string) {
  return path.join(process.cwd(), 'data', file)
}

function makeId(input: string) {
  let h = 0
  for (let i = 0; i < input.length; i++) h = (h * 31 + input.charCodeAt(i)) >>> 0
  return `u_${h.toString(16)}`
}

async function readJSON<T>(file: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(dataPath(file), 'utf-8')
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

async function writeJSON(file: string, data: unknown) {
  const dir = path.dirname(dataPath(file))
  await fs.mkdir(dir, { recursive: true })
  await fs.writeFile(dataPath(file), JSON.stringify(data, null, 2), 'utf-8')
}

export async function POST() {
  try {
    const parser = new Parser()
    const feeds = await readJSON<Feed[]>('feeds.json', [])
    const existing = await readJSON<Update[]>('updates.json', [])

    const seen = new Set(existing.map((u) => u.id))
    const newUpdates: Update[] = []

    for (const feed of feeds) {
      try {
        const parsed = await parser.parseURL(feed.url)
        const items = parsed.items || []

        for (const it of items) {
          const title = (it.title || '').trim()
          const link = (it.link || '').trim()
          if (!title || !link) continue

          const publishedAt = (it.isoDate && new Date(it.isoDate).toISOString()) || new Date().toISOString()
          const id = makeId(`${feed.name}|${title}|${link}|${publishedAt}`)

          if (seen.has(id)) continue
          seen.add(id)

          newUpdates.push({ id, source: feed.name, title, link, publishedAt, tags: feed.tags || [] })
        }
      } catch (err) {
        console.error(`Failed to fetch ${feed.name}:`, err)
      }
    }

    const merged = [...newUpdates, ...existing].sort(
      (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    )

    const trimmed = merged.slice(0, 500)
    await writeJSON('updates.json', trimmed)

    return NextResponse.json({ ok: true, added: newUpdates.length, total: trimmed.length })
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : String(e)
    return NextResponse.json({ error: 'Ingest failed', detail: message }, { status: 500 })
  }
}
