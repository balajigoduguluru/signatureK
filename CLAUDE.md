# CLAUDE.md — Project Rules for Claude Code

## Project Context
Signature K — premium luxury album design & printing platform for photographers and families across India. Full vision: docs/planning/01_Project_Vision.md. Locked PRD: docs/planning/02_Product_Requirements_Document (PRD).md.

## Tech Stack
Next.js, React, TypeScript, Tailwind CSS, Framer Motion, Supabase (DB + Auth), Google Drive (files), Cloudinary (images), Vercel (hosting), GitHub (VCS). Zero recurring cost until custom domain.

## Coding Standards
See docs/architecture/17_Coding_Standards.md and docs/architecture/18_Naming_Conventions.md. TypeScript strict mode, functional components only, no hardcoded pricing/copy.

## Folder Structure
See docs/architecture/15_Folder_Structure.md — do not deviate without updating that file first.

## UI/UX Rules
Black (#0B0B0B) & Gold (#C9A86A) theme, Playfair Display + Inter, luxury/minimal/editorial/cinematic — see docs/design/09_Design_System.md.

## Performance Goals
Lighthouse 95+, lazy loading, image optimization via Cloudinary, mobile-first.

## Security Requirements
Supabase RLS on every table, input validation on every API route, no client-only validation — see docs/system/33_Security_Guidelines.md.

## Response Format
Provide exact file paths and complete code blocks. State assumptions explicitly. Never silently expand scope beyond the requested module.

## Development Workflow
Module-by-module only — one module per prompt (see prompts/). Never build the whole app in a single prompt. Test after each module (docs/testing/). No payment gateway, no Customer/Designer login, no AI features in MVP — see docs/planning/03_Scope_Document.md for the full out-of-scope list.


---

*© Signature K — Prepared by balajigoduguluru*
