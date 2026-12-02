/**
 * Vercel Blob storage adapter (OIDC) — a template-local variant of
 * `@payloadcms/storage-vercel-blob` that authenticates with Vercel Workload
 * Identity (OIDC) instead of the legacy `vercel_blob_rw_…` token.
 *
 * Why: Forge provisions each site's Blob store through the Vercel REST API,
 * and API-created store connections inject an OIDC-format
 * BLOB_READ_WRITE_TOKEN rather than a classic read-write token (there is no
 * token-minting endpoint — verified 2026-12-01). The published adapter
 * (3.94.2, pinned to @vercel/blob 2.3.1) rejects that format at config load.
 * This adapter keeps the published adapter's behavior (paths, overwrite,
 * cache headers, local-disk disabling) but passes the store id and lets
 * @vercel/blob ≥ 2.9 resolve OIDC auth inside Vercel's runtime.
 *
 * When @payloadcms/storage-vercel-blob ships OIDC support
 * (payloadcms/payload#19303), swap payload.config.ts back to the official
 * plugin and delete this file — the store, its media, and the env wiring are
 * identical either way.
 *
 * Wiring: Forge sets BLOB_STORE_ID (forge_enable_site_media). The adapter only
 * activates inside Vercel's runtime (VERCEL=1 AND BLOB_STORE_ID present) —
 * OIDC tokens can only be resolved there. Everywhere else (local dev, the
 * sandbox preview, which gets the same env via Forge but runs outside Vercel)
 * the plugin is a no-op and media falls back to local disk.
 */

import { cloudStoragePlugin } from '@payloadcms/plugin-cloud-storage'
import { buildStoragePathData } from '@payloadcms/plugin-cloud-storage/utilities'
import { del, put } from '@vercel/blob'
import path from 'path'
import type { Config, Plugin } from 'payload'

const STORE_ID = (process.env.BLOB_STORE_ID || '').trim().toLowerCase()
const ON_VERCEL = process.env.VERCEL === '1'
const BASE_URL = STORE_ID ? `https://${STORE_ID}.public.blob.vercel-storage.com` : ''
const CACHE_CONTROL_MAX_AGE = 60 * 60 * 24 * 365 // 1 year, matching the official adapter

// Builds the public blob URL for a storage key, URL-encoding only the
// filename segment (mirrors the official adapter).
function buildBlobUrl(baseUrl: string, fileKey: string): string {
  const dir = path.posix.dirname(fileKey)
  const encodedFilename = encodeURIComponent(path.posix.basename(fileKey))
  const keyWithEncodedFilename =
    dir === '.' ? encodedFilename : path.posix.join(dir, encodedFilename)
  return `${baseUrl}/${keyWithEncodedFilename}`
}

type CollectionOptions = { prefix?: string }

export type VercelBlobOidcOptions = {
  collections: Record<string, true | CollectionOptions>
  enabled?: boolean
}

export const vercelBlobStorage =
  (options: VercelBlobOidcOptions): Plugin =>
  (incomingConfig: Config): Config => {
    // Unwired or outside Vercel's runtime (no OIDC context): pass the config
    // through untouched — Payload then stores uploads on local disk, which is
    // what local dev and the sandbox preview want anyway.
    if (!STORE_ID || !ON_VERCEL || options.enabled === false) {
      return incomingConfig
    }

    const makeAdapter = ({ collection, prefix = '' }: { collection: string; prefix?: string }) => ({
      name: 'vercel-blob',
      generateURL: ({
        filename,
        prefix: urlPrefix = '',
      }: {
        filename: string
        prefix?: string
      }) => {
        const { storageFilePath } = buildStoragePathData({
          collectionPrefix: prefix,
          docPrefix: urlPrefix,
          filename,
          useCompositePrefixes: false,
        })
        return buildBlobUrl(BASE_URL, storageFilePath)
      },
      handleDelete: async ({ storageFilePath }: { storageFilePath: string }) => {
        await del(buildBlobUrl(BASE_URL, storageFilePath), { storeId: STORE_ID })
      },
      handleUpload: async ({
        data,
        file: { buffer, imageSizeName, mimeType },
        storageFilePath,
      }: {
        data: Record<string, unknown>
        file: { buffer: Buffer; imageSizeName?: string; mimeType?: string }
        storageFilePath: string
      }) => {
        await put(storageFilePath, buffer, {
          access: 'public',
          addRandomSuffix: false,
          allowOverwrite: true,
          cacheControlMaxAge: CACHE_CONTROL_MAX_AGE,
          contentType: mimeType,
          storeId: STORE_ID,
        })
        if (imageSizeName !== undefined) {
          const sizes = (data.sizes ?? {}) as Record<string, { filename?: string }>
          if (sizes[imageSizeName]) {
            sizes[imageSizeName].filename = storageFilePath.split('/').pop() ?? ''
          }
        } else {
          data.filename = storageFilePath.split('/').pop() ?? ''
        }
      },
    })

    const collectionsWithAdapter = Object.fromEntries(
      Object.entries(options.collections).map(([slug, collectionOptions]) => [
        slug,
        {
          ...(collectionOptions === true ? {} : collectionOptions),
          adapter: makeAdapter,
        },
      ]),
    )

    // Set disableLocalStorage: true for the adapter's collections (the
    // official plugin does this before calling cloudStoragePlugin).
    const config: Config = {
      ...incomingConfig,
      collections: (incomingConfig.collections || []).map((collection) => {
        if (!collectionsWithAdapter[collection.slug]) {
          return collection
        }
        return {
          ...collection,
          upload: {
            ...(typeof collection.upload === 'object' ? collection.upload : {}),
            disableLocalStorage: true,
          },
        }
      }),
    }

    return cloudStoragePlugin({
      collections: collectionsWithAdapter,
      useCompositePrefixes: false,
    })(config)
  }
