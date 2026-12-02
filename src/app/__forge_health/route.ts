import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

// Forge's preview health check polls __forge_health on the preview port (the
// same path the static preview server serves); /forge-health is the
// human-friendly alias. In dev the first hit compiles the route, so callers
// poll with a generous timeout.
async function health() {
  return NextResponse.json({ ok: true, service: 'forge-cms-site' })
}

export { health as GET }
