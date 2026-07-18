/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable React strict mode for development best practices
  reactStrictMode: true,

  // Allow images from parliament.uk and related domains
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.parliament.uk',
      },
      {
        protocol: 'https',
        hostname: 'parliamentlive.tv',
      },
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
    ],
  },

  // Security headers
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
        ],
      },
    ]
  },

  // Redirect legacy routes
  async redirects() {
    return []
  },

  // Experimental features
  experimental: {
    typedRoutes: true,
  },
}

module.exports = nextConfig
