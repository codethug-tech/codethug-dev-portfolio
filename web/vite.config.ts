import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // Relative asset paths so the built dist/ works from the domain root
  // (codethug.dev) or any sub-path (Cloudflare Pages, GitHub Pages).
  base: './',
  plugins: [react()],
  server: { host: true, port: 5173 },
  build: { chunkSizeWarningLimit: 1600 },
})
