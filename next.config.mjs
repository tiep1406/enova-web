import { withPayload } from '@payloadcms/next/withPayload'

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Cho phép tải ảnh lên từ form quản trị.
  experimental: { serverActions: { bodySizeLimit: '16mb' } },
  images: {
    localPatterns: [{ pathname: '/assets/**' }, { pathname: '/api/media/file/**' }],
    deviceSizes: [640, 828, 1080, 1920],
    imageSizes: [384],
    qualities: [75],
    minimumCacheTTL: 2592000,
  },
  async headers() {
    // CSS/JS gắn ?v=... và ảnh/font ít đổi nên cho trình duyệt cache lâu.
    return [
      {
        source: '/assets/:path(fonts|hero|extra|profile-images|icons)/:file*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=86400' }],
      },
    ]
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
