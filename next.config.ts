import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["pdf-parse"],
  // The isolated PDF process resolves these packages at runtime.
  outputFileTracingIncludes: { "/api/uploads": ["./node_modules/pdf-parse/**/*", "./node_modules/pdfjs-dist/**/*", "./node_modules/@napi-rs/canvas*/**/*"] },
};
export default nextConfig;
