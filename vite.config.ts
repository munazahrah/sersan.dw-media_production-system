import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    proxy: {
      '/sersan.dw-media/api': {
        target: env.PHP_API_TARGET || 'http://localhost/sersan.dw-media',
        changeOrigin: true,
        secure: false,
        rewrite: (p) => p.replace(/^\/sersan\.dw-media/, ''),
      },
      '/api': {
        target: env.PHP_API_TARGET || 'http://localhost/sersan.dw-media',
        changeOrigin: true,
        secure: false,
      },
    },
    },
  };
});