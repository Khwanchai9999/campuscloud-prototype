# CampusCloud Interactive Prototype — From Classroom to Career

Frontend-only interactive prototype (React 19 + TypeScript + Tailwind + Vite). All data is fictional demo data kept in `localStorage` (`campuscloud.v1`). Every simulated operation is labelled in the UI.

## Run
```
npm install
npm run dev        # development
npm run build      # production build -> dist/ (HashRouter, relative base: can be opened from any static host)
npm run typecheck
npm test             # Playwright (needs Google Chrome installed); builds and serves on port 4317
```
Demo accounts are on the login page (Student / Instructor / Company / Admin). Use the role switcher in the top bar, and **Profile menu → Reset demo data** (or Admin → Data → Backup/reset) to restore the seed.

## Pages (23)
Public: Landing, Login · Student: Dashboard, My Deployments, Deploy Wizard (5 steps), Deployment Details (5 tabs), Assignments, Portfolio (+wizard, external import, Project Inbox), Skill Passport, Career Explorer (Recommended / Internships / Companies / Skill Gap / Roadmap / Saved + simulated assistant) · Instructor: Dashboard, Courses, Assignments, Assessment Center, Hybrid Import (8 steps, real CSV/XLSX parsing) · Admin: System Overview, Users, Infrastructure (9 tabs), Data Management (includes Import history and Data quality tabs), AI Research Center · Company: Dashboard, Talent Explorer, Candidate Profile · Shared: Settings, Global Search (Ctrl+K), Notifications.

## Cross-role workflows verified
1. GitHub repo → simulated build → Deployment → Project Inbox → Portfolio → skill evidence → Career recommendations.
2. Instructor publishes assignment → student submits → instructor grades by criteria / verifies skills → student's score, notification and Skill Passport evidence update.
3. Teams/LMS CSV import → matching, duplicate/missing/unmatched review → private records + notifications.
4. Admin AI research request (static library) → review → approve into Career / Skill / Company / Openings catalogs.
5. Company opening + Talent Explorer (opted-in students, shared projects only) → contact request → student accepts/declines and chooses whether to share email.
6. Archive project / deployment.

## Responsible-AI rules implemented
Portfolio defaults to Private · no GPA ranking or display · AI suggestions never certify a skill (student confirms, instructor verifies) · match score = profile compatibility, not hiring probability · historical internships are never shown as openings · "no evidence" is never presented as "no ability".

## Limitations (prototype)
No real backend, auth, GitHub OAuth, Teams/Graph, build runner, DNS/SSL, AI, scraping or payments. Permissions are simulated client-side. Uploaded files ≤300 KB are stored as data URLs, larger ones keep metadata only. Deployment supports GitHub repositories only (no ZIP / folder / VPS). The example domain `apps.it.example.edu` is fictional. Pages are code-split; the shared entry chunk is about 400 kB (126 kB gzip).

## Backend integration points
`AuthenticationService` (SSO/OIDC), `GitHubService` (GitHub App), `BuildService`, `DeploymentService`, `StorageService`, `DomainService`, `NotificationService`, `AIResearchService`, `TeamsImportService`. Today these are mocked by `src/lib/store.tsx` (state + persistence), `src/lib/build.ts` (timer-driven build), `src/lib/engine.ts` (deterministic recommendation engine) and `src/lib/seed.ts`.

## Technical debt
- **Performance:** Lighthouse mobile on the landing page is 69 (target 85); accepted for this prototype. Total blocking time is the main cost (about 3 s under simulated mobile throttling). Candidates: split the shared entry chunk (store, seed data, UI kit), load seed data on demand, and defer or simplify the landing page's animated sections.
- **Lint:** the project has no ESLint configuration, so linting is not part of the checks.
