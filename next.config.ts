import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Bật nén Gzip / Brotli cho toàn bộ response
  compress: true,

  // Tối ưu hóa React Rendering
  reactStrictMode: true,

  // Đảm bảo Next.js đóng gói các template .hbs khi build serverless
  outputFileTracingIncludes: {
    "/api/**/*": ["./templates/**/*"]
  },

  // Cấu hình Caching Headers cho API và Static Assets
  async headers() {
    return [
      {
        // Cache cho API tra cứu IPA (1 ngày trên browser, 7 ngày trên CDN / Edge)
        source: "/api/ipa",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=604800, max-age=86400, stale-while-revalidate=86400"
          }
        ]
      },
      {
        // Cache cho hình ảnh và font tĩnh
        source: "/:all*(svg|jpg|png|webp|woff2|ttf|ico)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable"
          }
        ]
      }
    ];
  }
};

export default nextConfig;
