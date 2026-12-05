import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    agentUpgrade: "security",
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.pexels.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "upload.wikimedia.org" },
      { protocol: "https", hostname: "thumb.wikimedia.org" },
      { protocol: "https", hostname: "commons.wikimedia.org" },
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
  async redirects() {
    return [
      { source: "/cocokkan", destination: "/explore", permanent: true },
      { source: "/jelajah", destination: "/explore", permanent: true },
      { source: "/koleksi/:path*", destination: "/collections/:path*", permanent: true },
      { source: "/koleksi", destination: "/collections", permanent: true },
      { source: "/profil", destination: "/profile", permanent: true },
      { source: "/masuk", destination: "/login", permanent: true },
      { source: "/favorit", destination: "/favorites", permanent: true },
      { source: "/resep/:slug", destination: "/recipes/:slug", permanent: true },
    ];
  },
  async headers() {
    const noStore = [{ key: "Cache-Control", value: "no-store, max-age=0, must-revalidate" }];
    return [
      { source: "/generate", headers: noStore },
      { source: "/collections/:path*", headers: noStore },
      { source: "/profile", headers: noStore },
      { source: "/login", headers: noStore },
    ];
  },
};

export default nextConfig;
