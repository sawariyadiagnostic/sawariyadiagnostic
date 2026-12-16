import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  base: "./",
  server: {
    host: "0.0.0.0",
    port: 3000,
  },
  plugins: [
    react(),
  ],
  build: {
    rollupOptions: {
      output: {
         manualChunks: (id) => {
           if (id.includes('framer-motion')) return 'framer-motion';
           if (id.includes('@calcom')) return 'cal-embed';
           if (id.includes('fuse.js')) return 'search-fuse';
         },
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
