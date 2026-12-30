/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: '/cards',
  output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  // Compile vendored UI imports so the existing Radix import optimizer can split its barrel.
  transpilePackages: ['@chirag127/oriz-ui', '@chirag127/oriz-ai-settings'],
  experimental: {
    optimizePackageImports: ['@base-ui/react', 'radix-ui', 'lucide-react'],
  },
};

export default nextConfig;
