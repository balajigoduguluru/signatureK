# DEVELOPMENT_GUIDE.md

## Design System Tokens
Colors: background #0B0B0B, surface #111111, gold #C9A86A, text #F8F6F1. Fonts: Playfair Display (headings), Inter (body). Full scale: docs/design/09_Design_System.md.

## Coding Standards
TypeScript strict, ESLint + Prettier enforced, functional components + hooks only, one component per file. Full list: docs/architecture/17_Coding_Standards.md.

## Naming Conventions
PascalCase components, camelCase functions/files, kebab-case folders, snake_case DB — full table: docs/architecture/18_Naming_Conventions.md.

## Git Workflow
Branches: type/short-description (e.g. feature/photographer-dashboard). Commits: Conventional Commits (feat:, fix:, chore:, docs:). Protected main branch, PR review before merge.

## Error Handling Pattern
Every async operation wrapped in try/catch, typed error responses from API routes, user-facing fallback UI — never a silent failure.


---

*© Signature K — Prepared by balajigoduguluru*
