import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Wi-Fi'dagi telefon ham ochadi. Port doimiy: 5173 atrofidagilar boshqa loyihalar bilan to'qnashadi.
  server: { host: true, port: 5190 },
  build: { target: 'es2022' },
})
