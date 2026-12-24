import type { NextConfig } from "next";

/** Set BASE_PATH (e.g. "/cosmic-concept") when the site is served from a sub-path, as on GitHub Pages. */
const base = process.env.BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  basePath: base || undefined,
  env: { NEXT_PUBLIC_BASE_PATH: base },
  images: { unoptimized: true },
  reactStrictMode: true,
  poweredByHeader: false,
};

export default nextConfig;
