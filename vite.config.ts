import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Base is set for flexible static hosting (GitHub Pages / Vercel / Netlify).
export default defineConfig({
  plugins: [react()],
  base: "./",
  server: {
    port: 5173,
    host: true,
  },
});
