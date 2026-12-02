import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

// Forge's preview health check hits this route. In dev the first hit compiles
// the route, so callers should poll with a generous timeout.
export async function GET() {
  return NextResponse.json({ ok: true, service: 'forge-cms-site' })
}
