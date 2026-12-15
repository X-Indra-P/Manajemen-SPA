import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // jsPDF dijalankan di server (Route Handler) sehingga tidak perlu di-bundle.
  serverExternalPackages: ["jspdf", "jspdf-autotable"],
  turbopack: {
    ...(process.env.VERCEL ? {} : { root: __dirname }),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
