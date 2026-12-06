import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// The dev server forwards /api/* to the FastAPI backend, so the browser
// only talks to Vite and no CORS setup is needed.
// Default: an API on localhost:8000 (local Compose or an SSH tunnel).
// Override: API_TARGET=http://<host>:8000 npm run dev
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "./src") },
  },
  server: {
    proxy: {
      "/api": process.env.API_TARGET || "http://localhost:8000",
    },
  },
});
