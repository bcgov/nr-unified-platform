# nr-unified-platform

Shared platform code for the Site Remediation Services (SRS) applications **CATS** and **SITE** (Jira SRS-1828).

| Path | What |
|---|---|
| [packages/platform-nav](packages/platform-nav) | `@bcgov/srs-platform-nav`: the unified platform header and nav config |
| [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) | Phase A (shared nav package, one domain) and Phase B (shell + Module Federation) |
| [docs/ARCHITECTURE_OPTIONS.md](docs/ARCHITECTURE_OPTIONS.md) | Options considered |
| [docs/PHASE_B_ARCHITECTURE.md](docs/PHASE_B_ARCHITECTURE.md) | Phase B target architecture (Mermaid diagrams) and questions for the B4 spike |
| [docs/adr](docs/adr) | Decision records |

## Develop

Node 26 LTS (see `.nvmrc`; 22.22.2+ also works, older 22.x breaks jsdom 31) and npm 10.9+.

```sh
npm install
npm run lint && npm run typecheck
npm run build
npm test          # run after build: one suite checks the dist bundles
npm run dev -w @bcgov/srs-platform-nav   # playground
```

## Release

Add a changeset to any PR that changes a package (`npm run changeset`). Merging to `main` opens a "Version packages" PR; merging that publishes to GitHub Packages. See [ADR 0001](docs/adr/0001-package-home-and-registry.md).
