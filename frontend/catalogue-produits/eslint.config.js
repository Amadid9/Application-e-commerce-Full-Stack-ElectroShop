// Importe les règles JavaScript recommandées fournies par ESLint.
import js from '@eslint/js'
// Importe les définitions de variables globales des environnements connus.
import globals from 'globals'
// Importe les règles de lint adaptées aux hooks React.
import reactHooks from 'eslint-plugin-react-hooks'
// Importe les règles qui vérifient les composants compatibles avec Fast Refresh.
import reactRefresh from 'eslint-plugin-react-refresh'
// Importe les utilitaires de configuration ESLint.
import { defineConfig, globalIgnores } from 'eslint/config'

// Exporte la configuration ESLint du projet.
export default defineConfig([
  // Ignore le dossier de sortie généré par la compilation.
  globalIgnores(['dist']),
  // Configure les règles à appliquer aux fichiers JavaScript et JSX.
  {
    // Limite cette configuration aux sources JavaScript et JSX.
    files: ['**/*.{js,jsx}'],
    // Combine les règles JavaScript, React Hooks et Fast Refresh.
    extends: [
      // Active les règles recommandées du langage JavaScript.
      js.configs.recommended,
      // Active les règles recommandées pour les hooks React.
      reactHooks.configs.flat.recommended,
      // Active les règles de compatibilité Fast Refresh de Vite.
      reactRefresh.configs.vite,
    ],
    // Déclare les options de langage nécessaires à l'analyse.
    languageOptions: {
      // Rend disponibles les variables globales du navigateur.
      globals: globals.browser,
      // Active l'analyse de la syntaxe JSX.
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
])
