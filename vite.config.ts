import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  // envDir ya no se define: el .env vive en la raíz de este repo, que es el
  // valor por defecto. Antes apuntaba a '..' porque el frontend era una
  // subcarpeta del monorepo.
})