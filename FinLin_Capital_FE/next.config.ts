import type { NextConfig } from "next";

// Check both NODE_ENV and NEXT_PUBLIC_NODE_ENV for production
const isProduction = 
  process.env.NEXT_PUBLIC_NODE_ENV === 'production' ||
  process.env.NODE_ENV === 'production';

const nextConfig: NextConfig = {
  // Remove all console logs in production
  ...(isProduction && {
    compiler: {
      // Remove all console statements in production (log, warn, error, info, debug)
      removeConsole: true,
    },
  }),

  // Production optimizations
  ...(isProduction && {
    // Enable compression
    compress: true,
    // Optimize images
    images: {
      formats: ['image/avif', 'image/webp'],
      deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
      imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    },
    // Production build optimizations (SWC minification is enabled by default in Next.js 15)
    // Reduce bundle size
    experimental: {
      optimizePackageImports: [
        '@heroicons/react',
        '@headlessui/react',
        'chart.js',
        'react-chartjs-2',
      ],
    },
  }),
  
  // Turbopack configuration
  turbopack: {
    rules: {
      '*.svg': {
        loaders: ['@svgr/webpack'],
        as: '*.js', // or '*.tsx' if using TypeScript
      },
    },
  },
  
  // Proxy API requests to backend to avoid CORS issues
  async rewrites() {
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';
    return [
      {
        source: '/api/v1/:path*',
        destination: `${backendUrl}/api/v1/:path*`,
      },
    ];
  },
  
  // Security headers
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload'
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block'
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin'
          },
        ],
      },
    ];
  },
  
  // Production-only optimizations
  ...(isProduction && {
    // Disable source maps completely in production for security
    productionBrowserSourceMaps: false,
    // Disable webpack source maps for both server and client
    webpack: (config, { dev }) => {
      if (!dev) {
        // Disable source maps in production (both server and client)
        config.devtool = false;
      }
      return config;
    },
    // Optimize output
    output: 'standalone',
  }),
};

export default nextConfig;
