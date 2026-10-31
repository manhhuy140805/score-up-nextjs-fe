import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Đồng bộ biến môi trường Firebase cho Client Browser (loại bỏ hoàn toàn tiền tố NEXT_PUBLIC_)
  env: {
    FIREBASE_API_KEY: process.env.FIREBASE_API_KEY,
    FIREBASE_AUTH_DOMAIN: process.env.FIREBASE_AUTH_DOMAIN,
    FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
    FIREBASE_STORAGE_BUCKET: process.env.FIREBASE_STORAGE_BUCKET,
    FIREBASE_MESSAGING_SENDER_ID: process.env.FIREBASE_MESSAGING_SENDER_ID,
    FIREBASE_APP_ID: process.env.FIREBASE_APP_ID,
    FIREBASE_MEASUREMENT_ID: process.env.FIREBASE_MEASUREMENT_ID,
  },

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
