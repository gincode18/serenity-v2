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
};

export default nextConfig;
