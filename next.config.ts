import type { NextConfig } from "next";

const config: NextConfig = {
  agentRules: false,
  outputFileTracingIncludes: { "/": ["./app/crowd.html"] },
};

export default config;
