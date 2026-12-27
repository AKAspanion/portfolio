import { defineConfig } from 'vitest/config';

// The security rules' tests, which need the Firestore and Storage emulators:
// `pnpm run test:rules` starts them.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['rules/__tests__/**/*.spec.ts'],
  },
});
