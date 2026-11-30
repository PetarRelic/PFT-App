# PFT App

Personal fitness trainer web app for weight loss: gym plans, meal suggestions and progress tracking. Web first (phone-first PWA), Android and maybe iOS later.

## Documents

- [Product spec v1.0](docs/specs/product-spec.md): stories, acceptance criteria, data model, NFRs, architecture
- [Rules spec](docs/specs/rules/README.md): calorie, macro, meal, gym and adjustment rules, one file per group
- [Walking skeleton spec (SKL)](docs/specs/skeleton.md): milestone 1 acceptance criteria
- [Accounts and onboarding spec (ACC, PRF, AUT, ONB)](docs/specs/accounts-onboarding.md): milestone 3 acceptance criteria, approved 29 Nov 2026
- [Gym plan and workout logging spec (CAT, GYM, WRK)](docs/specs/gym.md): milestone 4 acceptance criteria, approved 30 Nov 2026
- [Implementation plan](docs/plans/implementation-plan.md): phases, Gate 0, testing and deployment
- [API contract](contract/openapi.yaml) and [design tokens](design/tokens.json)

The Claude Docs are the editable source; the Markdown files here are snapshots from 28 Nov 2026.

- Product spec: https://claude.ai/artifact/2yD4JeBLbN3vzn2e3EGn5J
- Rules spec: https://claude.ai/artifact/4ZU1aBZAMvFqSkLY8vQH8q
- Implementation plan: https://claude.ai/artifact/48jPg7cbP2NzZSzcw8YV3H
- Mock-ups: https://claude.ai/artifact/G5MZn6DaW9JBsMu6gYP36F

## Working method

Specification Driven Development and Test Driven Development: spec first, then a failing test named with its story or rule ID, then code. Clean Code throughout.

## Repository layout

```
api/                 Java 25 API, Maven multi-module (Maven Wrapper pinned to 3.9.11)
  domain/            pure Java business rules, no framework imports (90% line coverage gate)
  application/       use cases and ports, plain Java
  adapters/          REST controllers and JDBC persistence
  app/               Spring Boot wiring and configuration (runnable jar)
web/                 React 19 + TypeScript + Vite + Tailwind CSS 4, i18n in en and sr-Latn
contract/            OpenAPI contract, written before controllers
design/              design tokens from the approved mock-ups
docs/                specs and plans
.github/workflows/   CI for every pull request and push to main
render.yaml          Render Blueprint (API on Docker, web as a static site)
compose.yaml         local PostgreSQL
```

## Run locally

You need Java 25, Node.js 22 or newer, and Docker Desktop (for the local database and the Testcontainers test).

```bash
docker compose up -d                 # PostgreSQL 17 on localhost:5433 (db, user and password: pft)

cd api
./mvnw verify                        # Windows: mvnw.cmd verify
./mvnw package -DskipTests
java -jar app/target/pft-api.jar     # API on http://localhost:8080/api/health
                                     # JWT_SECRET is optional locally: without it, logins end when the API restarts

cd web
npm install
npm run dev                          # app on http://localhost:5173, /api is proxied to the API
npm test                             # Vitest; also: npm run lint, npm run typecheck, npm run build
npx playwright install chromium      # once
npm run e2e                          # E2E-1 to E2E-5 at 390 and 1280 px; needs the database and the built API jar
```

The API tests use Testcontainers when Docker runs. Without Docker, point them at any PostgreSQL with
`PFT_TEST_DATABASE_URL`, `PFT_TEST_DATABASE_USERNAME` and `PFT_TEST_DATABASE_PASSWORD`.

## Deploy (Render + Neon, free plans)

1. In Neon, create a project with a database named `pft`, and copy its host, user and password.
2. In Render, choose New > Blueprint and pick this repository; it reads `render.yaml`.
3. Fill in the values Render asks for:
   - `pft-api`: `DATABASE_URL` = `jdbc:postgresql://<neon-host>/pft?sslmode=require`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `WEB_ALLOWED_ORIGINS` = the `pft-web` URL. Render generates `JWT_SECRET` itself.
   - `pft-web` needs nothing: it forwards `/api/*` to `pft-api` (AUT-6), so the login cookie stays on the web's own address.
4. Render deploys `main` after the CI checks pass. The free API sleeps when idle, so the first call can take about a minute.
