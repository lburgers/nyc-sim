import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  webpack: (config) => {
    // Handle WASM files for DuckDB
    config.experiments = {
      ...config.experiments,
      asyncWebAssembly: true,
      layers: true,
    };

    // Web Workers are natively supported in Next.js 15
    // No additional configuration needed

    return config;
  },
};

export default nextConfig;
