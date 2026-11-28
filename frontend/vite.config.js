import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Durante el desarrollo, las llamadas a /api se envían al backend.
    proxy: { '/api': 'http://localhost:3001' },
  },
});
