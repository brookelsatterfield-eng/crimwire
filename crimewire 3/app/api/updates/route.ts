import fs from 'fs/promises'
import path from 'path'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  const filePath = path.join(process.cwd(), 'data', 'updates.json')

  try {
    const raw = await fs.readFile(filePath, 'utf8')
    const updates = JSON.parse(raw)
    return NextResponse.json({ updates })
  } catch {
    return NextResponse.json({ updates: [] })
  }
}
