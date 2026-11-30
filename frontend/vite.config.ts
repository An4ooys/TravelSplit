import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { margoInterface } from './margo-vite.mjs';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'VITE_');
  const port = Number(env.VITE_PORT || '5173');
  const proxy = { '/api': { target: env.VITE_API_TARGET || 'http://127.0.0.1:8080', changeOrigin: true } };
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('VITE_PORT должен быть числом от 1 до 65535');
  }

  return {
    plugins: [react(), margoInterface()],
    server: {
      host: '127.0.0.1',
      port,
      strictPort: true,
      proxy,
    },
    preview: {
      proxy,
      host: '127.0.0.1',
      port,
      strictPort: true,
    },
  };
});
