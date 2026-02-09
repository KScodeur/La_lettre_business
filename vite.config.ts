import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 5173,
        strictPort: true,
        host: '0.0.0.0',
        allowedHosts: ['app.business-newsletter.com', 'localhost:5173'],
      },
      plugins: [react()],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      },
      esbuild: {
        // Ignorer les erreurs TypeScript lors du build
        logOverride: { 'this-is-undefined-in-esm': 'silent' }
      },
      build: {
        // Désactiver la vérification TypeScript stricte
        rollupOptions: {
          onwarn(warning, warn) {
            // Ignorer certains warnings
            if (warning.code === 'THIS_IS_UNDEFINED') return;
            warn(warning);
          }
        }
      }
    };
});
