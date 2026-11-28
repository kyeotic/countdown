import { defineConfig } from 'vite'
import solidPlugin from 'vite-plugin-solid'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const __dirname = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  root: './src/',
  publicDir: './public',
  server: {
    port: 3000,
  },
  build: {
    target: 'esnext',
    outDir: '../../dist',
    // outDir: './dist',
    emptyOutDir: true,
    rollupOptions: {
      input: path.join(__dirname, 'src/index.html'),
    },
  },
  plugins: [solidPlugin()],
})
