import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permet les aperçus proxifiés Arena, sans exposer localhost au navigateur.
  allowedDevOrigins: ["*.e2b.app", "127.0.0.1"],
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }];
  },
};
export default nextConfig;
