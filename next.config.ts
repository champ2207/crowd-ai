import type { NextConfig } from "next";

const config: NextConfig = {
  outputFileTracingIncludes: { "/": ["./app/crowd.html"] },
};

export default config;
