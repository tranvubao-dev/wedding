import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { WEDDING_CONFIG } from './src/config';
import { renderShareMetadata, validateShareImage } from './scripts/share-metadata';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'wedding-share-metadata',
        configResolved(config) {
          validateShareImage(WEDDING_CONFIG.sharing, config.publicDir);
        },
        transformIndexHtml(html) {
          return html.replace(
            '<!-- WEDDING_SHARE_METADATA -->',
            renderShareMetadata(WEDDING_CONFIG.sharing),
          );
        },
      },
    ],
    // Relative assets work on both custom root domains and /wedding/ paths.
    base: './',
    build: {
      rollupOptions: {
        output: {
          manualChunks: { supabase: ['@supabase/supabase-js'] },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify: file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
