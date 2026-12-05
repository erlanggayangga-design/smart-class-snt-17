import type { NextConfig } from "next";

const isVercel = process.env.VERCEL === "1";

const nextConfig: NextConfig = {
  images: { unoptimized: true },
  serverExternalPackages: [
    "@electric-sql/pglite",
    "pglite-prisma-adapter",
    "pg",
    "@prisma/adapter-pg",
  ],
  outputFileTracingExcludes: {
    "*": isVercel
      ? ["./data/pgdata/**", "./node_modules/@electric-sql/pglite/**"]
      : ["./data/pgdata/**"],
  },
};

export default nextConfig;
