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
  // Explicit (this is also the default for output: "export"): the JS
  // bundles emitted into out/ reference a .map file that isn't shipped,
  // so the browser's dev tools will fail to fetch it. Setting this
  // explicitly silences the cosmetic `ERR_CONNECTION_REFUSED` on the
  // .map request in production.
  productionBrowserSourceMaps: false,
  trailingSlash: true,
};

export default nextConfig;
