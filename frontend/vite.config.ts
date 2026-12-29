/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'
import { coloresDeRespaldo } from './build-plugins/coloresDeRespaldo'

export default defineConfig({
  plugins: [react(), tailwindcss(), coloresDeRespaldo()],
  build: {
    // Chrome 109 es el ultimo que corre en Windows 7, y hay PCs del hospital con ese sistema.
    cssTarget: ['chrome109', 'safari16.4', 'firefox128'],
    // lightningcss agrega a cada color oklch() su equivalente hexadecimal; esbuild no lo hace en variables.
    cssMinify: 'lightningcss',
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5141',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    globals: true,
  },
})
