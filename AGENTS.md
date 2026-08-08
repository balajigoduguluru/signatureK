# Signature K — Project-Wide Agent Rules

When assisting with the Signature K project, adhere to these rules at all times:

## Planning & Scope
1. **Feature List**: No module is built without a corresponding entry in `04_Feature_List.md`.
2. **Scope**: Scope is locked per `03_Scope_Document.md`. Additions require an explicit update to that file first.
3. **Routing**: No new page/route ships without updating `27_Routing.md`.

## Database & Data
4. **Schema Changes**: No schema change ships without updating `19_Database_Schema.md` and `21_Data_Dictionary.md` in the same change.
5. **Data-Driven**: All pricing/content must be data-driven (DB/CMS), never hardcoded in components.

## Architecture & Coding Standards
6. **TypeScript**: TypeScript strict mode enabled project-wide; no implicit `any`.
7. **Components**: Functional components + hooks only, no class components. One component per file; co-locate styles via Tailwind utility classes.
8. **API Routes**: All API routes must validate input and return typed responses.
9. **Error Handling**: Every async operation wrapped in try/catch, typed error responses from API routes, user-facing fallback UI — never a silent failure.
10. **Design System**: Follow `09_Design_System.md` for tokens (Colors, Fonts).

## Testing & Security
11. **Testing**: Every module must pass the relevant cases in `36_Test_Cases.md` before merge.
12. **Security**: Security checklist in `33_Security_Guidelines.md` is mandatory for any route touching user data.
