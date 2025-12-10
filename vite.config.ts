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
  // --- AÑADIR ESTA SECCIÓN ---
  // Le dice a Vite que cargue las variables de entorno desde la carpeta raíz del proyecto
  envDir: '..', 
})