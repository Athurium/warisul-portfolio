import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  // Static export for Cloudflare Pages. No Node.js server runtime required.
  // The site is fully prerendered; <Script strategy="afterInteractive"> still
  // works because Next.js bundles it into the client JS.
  images: {
    // No raster <Image> usage in the project — all visuals are CSS shapes,
    // canvases, and generated DOM. Setting unoptimized avoids the
    // build-time optimizer attempt on the static export.
    unoptimized: true,
  },
  trailingSlash: true,
};

export default nextConfig;
