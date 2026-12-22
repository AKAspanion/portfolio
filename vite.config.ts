import { fileURLToPath, URL } from 'node:url';

import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';
import vuetify from 'vite-plugin-vuetify';

import { adsense } from './build/adsense.ts';
import { markdown } from './build/markdown.ts';
import { prerender } from './build/prerender.ts';

export default defineConfig({
  plugins: [
    vue(),
    vuetify({ autoImport: true }),
    adsense(),
    markdown(),
    prerender(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
