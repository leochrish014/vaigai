import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  // The repo root has its own package-lock.json for the Python build's tools;
  // this app is its own workspace.
  outputFileTracingRoot: here,
  reactStrictMode: true,
  poweredByHeader: false,
};

export default nextConfig;
