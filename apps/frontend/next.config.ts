import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@time-tracking/shared"],
  agentRules: false,
};

export default nextConfig;
