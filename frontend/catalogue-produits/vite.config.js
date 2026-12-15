// Importe le plugin qui active la prise en charge de React dans Vite.
import react from '@vitejs/plugin-react'
// Importe l'utilitaire qui construit la configuration Vite.
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
// Exporte la configuration de l'application et de son environnement de test.
export default defineConfig({
  // Configure Vitest pour exécuter les tests avec un DOM simulé.
  test: { environment: 'jsdom', globals: true, setupFiles: './src/test/setup.js' },
  // Active la transformation et les fonctionnalités React de Vite.
  plugins: [react()],
})
