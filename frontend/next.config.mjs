/** @type {import('next').NextConfig} */
const API_PROXY_TARGET = (process.env.API_PROXY_TARGET || 'http://localhost:5000').replace(/\/$/, '');

const nextConfig = {
  // The browser only ever talks to its own origin (/api/...). Next.js forwards
  // those calls to the Express backend, so the auth cookie stays first-party
  // and no cross-site cookie/CORS setup is needed between Vercel and Render.
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${API_PROXY_TARGET}/api/:path*` }];
  },
};

export default nextConfig;
