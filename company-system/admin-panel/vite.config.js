import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  define: {
    'process.env.NODE_ENV': JSON.stringify(mode)
  },
  server: {
    allowedHosts: ['localhost', '4e9a-197-164-47-73.ngrok-free.app']
  }
}))
