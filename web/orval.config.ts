import { defineConfig } from 'orval';

// Generates the typed API client and Zod schemas from the API's OpenAPI spec.
// The API must be running (`pnpm start:dev` in ../api) when you run
// `pnpm api:generate`. Override the spec location with OPENAPI_URL.
const input = process.env.OPENAPI_URL ?? 'http://localhost:3001/docs-json';

export default defineConfig({
  api: {
    input: { target: input },
    output: {
      mode: 'tags-split',
      target: 'src/lib/api/generated/endpoints',
      schemas: 'src/lib/api/generated/model',
      client: 'fetch',
      clean: true,
      override: {
        mutator: {
          path: 'src/lib/api/fetcher.ts',
          name: 'apiFetch',
        },
      },
    },
  },
  zod: {
    input: { target: input },
    output: {
      mode: 'tags-split',
      target: 'src/lib/api/generated/zod',
      client: 'zod',
      fileExtension: '.zod.ts',
      clean: true,
    },
  },
});
