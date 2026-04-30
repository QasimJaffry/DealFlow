import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@dealflow/shared", "@dealflow/ui"],
};

export default nextConfig;
