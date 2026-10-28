# Signature K

Signature K is a premium luxury album design and printing platform for photographers and families across India.

## Repository layout

- [`signature-k/`](signature-k/) — the Next.js application, Supabase migrations, tests, and application documentation.
- [`docs/`](docs/) — product, architecture, design, security, deployment, and testing documentation.
- [`prompts/`](prompts/) — module-specific implementation prompts.

## Local development

```bash
cd signature-k
npm install
npm run dev
```

For required environment variables and setup details, see [`docs/documentation/42_Installation_Guide.md`](docs/documentation/42_Installation_Guide.md).

## Quality checks

Run these commands from the application directory:

```bash
npm run lint
npm run test -- --run
npm run build
```

---

*© Signature K — Prepared by balajigoduguluru*
