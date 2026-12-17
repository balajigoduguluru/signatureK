import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    exclude: ['tests/e2e/**', 'node_modules/**', '.next/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'lcov'],
      reportsDirectory: './coverage',
      include: ['src/lib/**/*.ts', 'src/schemas/**/*.ts', 'src/config/**/*.ts'],
      exclude: [
        'src/lib/supabase/**',
        'src/lib/api/**',
        'src/lib/hooks/**',
        'src/lib/i18n/**',
        '**/*.d.ts',
      ],
      thresholds: {
        lines: 65,
        functions: 65,
        statements: 65,
      },
    },
  },
  resolve: {
    alias: {
      '@': new URL('./src', import.meta.url).pathname,
    },
  },
});
