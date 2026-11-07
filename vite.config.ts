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
  server: {
    host: true, // Escucha en todas las interfaces de red (0.0.0.0)
    //allowedHosts: true, // Permite que devtunnels (o cualquier host externo) se conecte
    //allowedHosts: ['.devtunnels.ms']
  },
})