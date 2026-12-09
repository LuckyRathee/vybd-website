import type { NextConfig } from "next";

// Product photos are served from the Supabase storage bucket.
const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname : null;

const nextConfig: NextConfig = {
  // Self-contained server bundle for the EC2 host (scripts/deploy-ec2.sh). Vercel builds without it.
  output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,
  agentRules: false,
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: supabaseHost
      ? [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/product-images/**", search: "" }]
      : [],
  },
  experimental: {
    // Photo uploads go through Server Actions: 5 MB per photo plus form overhead.
    serverActions: { bodySizeLimit: "6mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
