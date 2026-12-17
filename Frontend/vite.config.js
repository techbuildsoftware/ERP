import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
// import vercel from 'vite-plugin-vercel';
export default defineConfig({
  server: {
    host: "0.0.0.0",
    port: 5176,
  },
  plugins: [react(), tailwindcss()],
});
