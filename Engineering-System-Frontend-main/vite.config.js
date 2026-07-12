import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
  plugins: [react(),
  tailwindcss(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    proxy: {
      '/avatars': {
        target: env.VITE_PROXY_TARGET || 'http://localhost:5000',
        changeOrigin: true,
        secure: false
      }
    },
    allowedHosts: ['localhost', '4e9a-197-164-47-73.ngrok-free.app']
  }

  };
});
