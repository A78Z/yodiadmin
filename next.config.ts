import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_STOREFRONT_URL: process.env.VERCEL_ENV === "production" ? "https://yodikstore.com" : "https://yodi-storecom-git-refonte-a78zs-projects.vercel.app", NEXT_PUBLIC_GALLERY_PREVIEW: process.env.VERCEL_ENV === "preview" && process.env.VERCEL_GIT_COMMIT_REF === "refonte" ? "1" : "0" },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  poweredByHeader: false,
  // Ancienne adresse de l'admin : même page sur la nouvelle (308). Les API ne sont pas redirigées.
  async redirects() {
    return [{ source: "/:path((?!api/|_next/).*)", has: [{ type: "host", value: "admin.yodi-k.com" }], destination: "https://admin.yodikstore.com/:path", permanent: true }];
  },
};

export default nextConfig;
