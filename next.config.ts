import type { NextConfig } from "next";

const isCapacitorBuild = process.env.BUILD_TARGET === "capacitor";

const nextConfig: NextConfig = {
  // Use "export" for Capacitor (static files for Android/iOS)
  // Use "standalone" for web server deployment
  output: isCapacitorBuild ? "export" : "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  images: {
    unoptimized: isCapacitorBuild,
  },
  // Ensure trailing slashes for Capacitor compatibility
  trailingSlash: isCapacitorBuild ? true : undefined,
};

export default nextConfig;
