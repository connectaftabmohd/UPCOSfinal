import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  const gaId = process.env.VITE_GA_MEASUREMENT_ID;
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'inject-ga-measurement-id',
        transformIndexHtml(html) {
          if (gaId && gaId !== 'G-XXXXXXXXXX') {
            return html.replace(/G-XXXXXXXXXX/g, gaId);
          }
          return html;
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      chunkSizeWarningLimit: 650,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('@supabase')) {
                return 'supabase-vendor';
              }
              if (id.includes('lucide-react')) {
                return 'icons-vendor';
              }
              if (id.includes('react-router') || id.includes('react-dom') || id.includes('/react/')) {
                return 'react-vendor';
              }
            }
            if (id.includes('src/data/mockData')) {
              return 'portal-content';
            }
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
