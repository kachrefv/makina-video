import type { NextConfig } from "next";

const isElectron = process.env.MAKINA_ELECTRON === "1";

const nextConfig: NextConfig = {
  ...(isElectron ? { output: "export", trailingSlash: true } : {}),
  images: { unoptimized: true },
  devIndicators: false,
};

export default nextConfig;
