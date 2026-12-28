import { fileURLToPath } from 'node:url';

import { configDefaults, defineConfig, mergeConfig } from 'vitest/config';

import viteConfig from './vite.config.ts';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      // rules/ needs the Firebase emulators: see vitest.rules.config.ts.
      exclude: [...configDefaults.exclude, 'e2e/**', 'rules/**'],
      root: fileURLToPath(new URL('./', import.meta.url)),
      server: { deps: { inline: ['vuetify'] } },
    },
  }),
);
