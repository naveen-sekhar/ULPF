import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: process.env.GITHUB_ACTIONS ? '/ULPF/' : '/',
  server: { port: 5173, proxy: { '/api': 'http://localhost:8000' } },
})
