import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Una sola base de prueba: los archivos corren de a uno.
    fileParallelism: false,
    testTimeout: 15000,
  },
});
