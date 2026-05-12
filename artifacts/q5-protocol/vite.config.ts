import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";

const rawPort = process.env.PORT;

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const basePath = process.env.BASE_PATH;

if (!basePath) {
  throw new Error(
    "BASE_PATH environment variable is required but was not provided.",
  );
}

export default defineConfig({
  base: basePath,
  plugins: [
    react(),
    tailwindcss(),
    runtimeErrorOverlay(),
    ...(process.env.NODE_ENV !== "production" &&
    process.env.REPL_ID !== undefined
      ? [
          await import("@replit/vite-plugin-cartographer").then((m) =>
            m.cartographer({
              root: path.resolve(import.meta.dirname, ".."),
            }),
          ),
          await import("@replit/vite-plugin-dev-banner").then((m) =>
            m.devBanner(),
          ),
        ]
      : []),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      "@assets": path.resolve(import.meta.dirname, "..", "..", "attached_assets"),
    },
    dedupe: ["react", "react-dom", "wagmi", "viem"],
  },
  root: path.resolve(import.meta.dirname),
  optimizeDeps: {
    include: [
      "react", "react-dom", "wagmi", "viem", "framer-motion",
      "recharts", "wouter", "sonner", "@tanstack/react-query",
      "lucide-react", "clsx", "tailwind-merge", "class-variance-authority",
      "qrcode.react", "date-fns",
    ],
  },
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
    target: "es2020",
    sourcemap: process.env.NODE_ENV !== "production",
    minify: "esbuild",
    rollupOptions: {
      output: {
        manualChunks: {
          "vendor-react":     ["react", "react-dom"],
          "vendor-motion":    ["framer-motion"],
          "vendor-charts":    ["recharts"],
          "vendor-web3-core": ["viem"],
          "vendor-web3-ui":   ["wagmi"],
          "vendor-qr":        ["qrcode.react"],
          "vendor-query":     ["@tanstack/react-query"],
        },
      },
    },
    chunkSizeWarningLimit: 600,
  },
  server: {
    port,
    strictPort: true,
    host: "0.0.0.0",
    allowedHosts: true,
    fs: {
      strict: true,
    },
    warmup: {
      clientFiles: [
        "./src/pages/Vault.tsx",
        "./src/pages/Wallet.tsx",
        "./src/pages/Bridge.tsx",
        "./src/pages/Governance.tsx",
        "./src/pages/Intelligence.tsx",
        "./src/components/Sidebar.tsx",
        "./src/components/BottomTabBar.tsx",
        "./src/components/wallet/WalletDashboard.tsx",
        "./src/components/wallet/AuthScreen.tsx",
        "./src/lib/walletContext.tsx",
        "./src/hooks/usePrices.ts",
      ],
    },
  },
  preview: {
    port,
    host: "0.0.0.0",
    allowedHosts: true,
  },
});
