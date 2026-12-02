import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

// Forge's preview health check polls __forge_health (rewritten here) and
// compares the `site` field against the expected preview marker, so the
// sandbox supervisor exports FORGE_PREVIEW_SITE for this response. Standalone
// deployments report site: null. In dev the first hit compiles the route, so
// callers poll with a generous timeout.
export async function GET() {
  return NextResponse.json({
    ok: true,
    service: 'forge-cms-site',
    site: process.env.FORGE_PREVIEW_SITE || null,
  })
}
