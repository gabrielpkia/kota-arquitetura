/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export', // HTML estático em /out — publicação direta na Netlify
  // GitHub Pages: NEXT_PUBLIC_BASE_PATH=/nome-do-repositorio. Netlify: deixe vazio.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || '',
  images: { unoptimized: true },
  trailingSlash: true,
  reactStrictMode: true,
  poweredByHeader: false,
};
export default nextConfig;
