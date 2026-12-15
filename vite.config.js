import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

// El sistema puede usar dos "backends" con la misma interfaz:
//  - demo (predeterminado): datos ficticios guardados en el navegador.
//  - firebase: Firebase Auth + Firestore reales (VITE_BACKEND=firebase en .env.local).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), '')
  const backend = env.VITE_BACKEND === 'firebase' ? 'firebase' : 'demo'
  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@backend': fileURLToPath(new URL(`./src/backend/${backend}.js`, import.meta.url)),
      },
    },
  }
})
