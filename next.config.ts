import type { NextConfig } from "next";
import { GOOGLE_MAPS_URL } from "./lib/site";

// Expose Vercel's build-time environment label to browser code. This is not a secret.
const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_DHOBIX_APP_ENV: process.env.VERCEL_ENV ?? "development",
  },
  // These URLs were indexed by Google but were never pages in this site. Each one now
  // permanently redirects to the homepage section that holds the same content.
  async redirects() {
    return [
      { source: "/how-it-works", destination: "/#how", statusCode: 301 },
      { source: "/faq", destination: "/#faq", statusCode: 301 },
      { source: "/services", destination: "/#services", statusCode: 301 },
      { source: "/about", destination: "/#why", statusCode: 301 },
      { source: "/contact", destination: "/#contact", statusCode: 301 },
      { source: "/reviews", destination: GOOGLE_MAPS_URL, statusCode: 301 },
    ];
  },
  async headers() {
    const securityHeaders = [
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
      {
        key: "Content-Security-Policy-Report-Only",
        value: [
          "default-src 'self'",
          "base-uri 'self'",
          "object-src 'none'",
          "frame-ancestors 'none'",
          "form-action 'self'",
          "script-src 'self' 'unsafe-inline'",
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data: blob: https:",
          "font-src 'self' data:",
          "connect-src 'self' https: wss:",
          "frame-src 'self'",
          "upgrade-insecure-requests",
        ].join("; "),
      },
    ];
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
