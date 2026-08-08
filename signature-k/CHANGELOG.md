# Changelog

## [Unreleased]
### Added
- Created `CHANGELOG.md` to track changes during the Refinement Pass (Stage C).

### Changed
- Audited `src/app/api` routes for Consistency, Security, Dead Code, and Performance.
- Verified that API routes wrap async calls in `try/catch` and utilize `handleApiError` for error response standardisation.
- Confirmed there are no hardcoded secrets or sensitive information in the API layer.
- Ran ESLint across the codebase and found minor unused variables (`NextRequest` imports).
- Fixed response typings in `src/app/api/portfolio/route.ts` to adhere to coding standards (`ApiResponse<T>`).
