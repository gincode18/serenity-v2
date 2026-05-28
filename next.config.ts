import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Native modules + sqlite-vec's platform-specific .dylib/.so/.dll are
  // resolved at runtime via require.resolve. Without this, Turbopack tries
  // to bundle the binary and fails with "Module not found".
  serverExternalPackages: [
    "better-sqlite3",
    "sqlite-vec",
    "sqlite-vec-darwin-arm64",
    "sqlite-vec-darwin-x64",
    "sqlite-vec-linux-arm64",
    "sqlite-vec-linux-x64",
    "sqlite-vec-windows-x64",
  ],
  images: {
    // External image sources allowed in <Image>. Add hostnames here when
    // we introduce more remote sources.
    remotePatterns: [
      // Google Maps Place Photos (nearby_places.image_url)
      {
        protocol: "https",
        hostname: "maps.googleapis.com",
        pathname: "/maps/api/place/photo",
      },
      // YouTube thumbnails (used if/when we render a player preview)
      { protocol: "https", hostname: "i.ytimg.com" },
    ],
  },
};

export default nextConfig;
