import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import os from 'node:os'

// Phones can't reach "localhost" — hand the QR the LAN address instead.
function lanUrl() {
  if (process.env.VITE_JOIN_URL) return process.env.VITE_JOIN_URL
  for (const list of Object.values(os.networkInterfaces())) {
    for (const net of list ?? []) {
      if (net.family === 'IPv4' && !net.internal) {
        return `http://${net.address}:${process.env.PORT ?? 5173}`
      }
    }
  }
  return null
}

export default defineConfig({
  plugins: [react()],
  server: { host: true },
  define: {
    __JOIN_URL__: JSON.stringify(lanUrl()),
  },
})
