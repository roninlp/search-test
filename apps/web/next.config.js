/** @type {import('next').NextConfig} */
const nextConfig = {
  // Next.js 16 Cache Components: enables `use cache`, `cacheLife`, `cacheTag`
  // and Partial Prerendering for this app.
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
