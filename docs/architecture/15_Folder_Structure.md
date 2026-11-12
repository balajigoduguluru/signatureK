# 15 — Folder Structure

```text
signatureK/                         # Repository root
├── signature-k/                    # Next.js application root
│   ├── src/
│   │   ├── app/                    # App Router pages and API routes
│   │   ├── components/             # Reusable UI components
│   │   ├── lib/                    # Domain, API, Supabase, utility code
│   │   ├── styles/                 # Shared style layers and tokens
│   │   ├── types/                  # TypeScript data and API types
│   │   └── middleware.ts           # Auth, security headers, rate limiting
│   ├── public/                     # Static assets
│   ├── supabase/migrations/        # Database migrations and seed data
│   ├── tests/                      # Application tests
│   ├── package.json                # Application scripts and dependencies
│   └── next.config.ts              # Next.js configuration
├── docs/                           # Project documentation
├── prompts/                        # Module-specific implementation prompts
├── README.md                       # Repository overview and commands
├── CLAUDE.md                       # Project instructions
└── DEVELOPMENT_GUIDE.md            # Development conventions
```

All application code and tooling configuration belong in `signature-k/`. The repository root holds shared documentation, prompts, and contributor guidance only.

---

*© Signature K — Prepared by balajigoduguluru*
