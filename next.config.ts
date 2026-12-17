import type { NextConfig } from "next";

// Expose Vercel's build-time environment label to browser code. This is not a secret.
const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_DHOBIX_APP_ENV: process.env.VERCEL_ENV ?? "development",
  },
};

export default nextConfig;
