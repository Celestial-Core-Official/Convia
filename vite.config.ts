import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [
    react(),
    {
      name: "fix-vercel-dev-html",
      apply: "serve",
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (req.url === "/index.html" || req.url?.startsWith("/index.html?")) {
            req.url = "/";
          }
          next();
        });
      },
    },
  ],
  server: {
    allowedHosts: [".trycloudflare.com"],
  },
});
