import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const modulePath = id.replace(/\\\\/g, "/");
          if (!modulePath.includes("/node_modules/")) return;
          if (/\\/node_modules\\/(react|react-dom|scheduler)\\//.test(modulePath)) return "react-vendor";
          if (modulePath.includes("/node_modules/@supabase/")) return "supabase-vendor";
          if (modulePath.includes("/node_modules/@tanstack/")) return "query-vendor";
          if (modulePath.includes("/node_modules/@radix-ui/")) return "ui-vendor";
          if (modulePath.includes("/node_modules/lucide-react/")) return "icons-vendor";
          if (modulePath.includes("/node_modules/date-fns/")) return "date-vendor";
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime", "@tanstack/react-query", "@tanstack/query-core"],
  },
}));
