import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Forge's preview health check polls /__forge_health (the static preview
  // server's path). Next excludes _-prefixed route segments as private
  // folders, so the template serves the check at /forge-health and rewrites
  // the poll path onto it.
  async rewrites() {
    return [{ source: '/__forge_health', destination: '/forge-health' }]
  },
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
