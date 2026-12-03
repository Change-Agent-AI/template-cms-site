import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { vercelBlobStorage } from './lib/storage/vercelBlob'

import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Users } from './collections/Users'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// Forge wires the site's database as DATABASE_URL (pooled) and
// DATABASE_URL_UNPOOLED (direct, for migrations). Locally we accept
// DATABASE_URI too so standard Payload setups work unmodified.
const connectionString = process.env.DATABASE_URL || process.env.DATABASE_URI || ''

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Users, Media, Pages],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    // Schema changes land via committed migrations (`payload migrate`), which
    // both the deploy build and the sandbox preview run before the server
    // starts. Live schema push on init would add a fragile multi-minute
    // introspection round-trip to Neon on every dev-server boot.
    push: false,
    pool: {
      connectionString,
    },
  }),
  sharp,
  plugins: [
    // Media lives in the site's Vercel Blob store when Forge has wired
    // BLOB_STORE_ID (forge_enable_site_media). Without it — local dev, the
    // sandbox preview — media falls back to local disk: OIDC auth only
    // resolves inside Vercel's runtime. See src/lib/storage/vercelBlob.ts.
    vercelBlobStorage({
      collections: {
        media: true,
      },
    }),
  ],
})
