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
evals/               phrases and results of the AI food logging accuracy check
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

## AI food logging

A paid extra, off for everyone until switched on ([spec](docs/specs/ai-food-logging.md)). Without a key the app works as before and only this feature says it is not available.

**Keys.** Never put a key in the repo, in `notes/` or in a chat.

- Local (`pft-local`): copy `.env.example` to `.env` in the repository root and set `ANTHROPIC_API_KEY=` to the key. Git ignores `.env`. Restart the API.
- Production (`pft-production`): Render > `pft-api` > Environment > Add Environment Variable, key `ANTHROPIC_API_KEY`. Render does not ask for new `sync: false` values on a service that already exists, so add it by hand.

**Switch it on for an account (ENT-3).** Run this on the database (Neon > SQL Editor in production), then reload the app:

```sql
INSERT INTO user_entitlement (user_id, entitlement)
SELECT id, 'AI_FOOD_LOG' FROM user_account WHERE email = 'name@example.com'
ON CONFLICT DO NOTHING;
```

To switch it off: `DELETE FROM user_entitlement WHERE user_id = (SELECT id FROM user_account WHERE email = 'name@example.com');`

**Accuracy check.** Sends the 30 phrases in `evals/ail-phrases.yaml` to the real model with the local key, costs about a cent and adds a line to `evals/results.csv`. The bar is 27 of 30. It never runs in CI.

```bash
cd api
./mvnw -pl app -am test "-Dtest=AiFoodLogEval" "-Dsurefire.failIfNoSpecifiedTests=false"   # Windows: .\mvnw.cmd
```

Optional settings: `AI_FOOD_LOG_MODEL` (default `claude-haiku-5-5`) and `AI_FOOD_LOG_EFFORT` (default `low`).

## Deploy (Render + Neon, free plans)

1. In Neon, create a project with a database named `pft`, and copy its host, user and password.
2. In Render, choose New > Blueprint and pick this repository; it reads `render.yaml`.
3. Fill in the values Render asks for:
   - `pft-api`: `DATABASE_URL` = `jdbc:postgresql://<neon-host>/pft?sslmode=require`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `WEB_ALLOWED_ORIGINS` = the `pft-web` URL. `ANTHROPIC_API_KEY` is only for AI food logging (see above). Render generates `JWT_SECRET` itself.
   - `pft-web` needs nothing: it forwards `/api/*` to `pft-api` (AUT-6), so the login cookie stays on the web's own address.
4. Render deploys `main` after the CI checks pass. The free API sleeps when idle, so the first call can take about a minute.
5. Before a deploy that adds a database migration (a new file in `api/adapters/src/main/resources/db/migration`),
   run the backup by hand first (BAK-5): GitHub > Actions > Database backup > Run workflow.

## Backups

A GitHub Actions workflow (`.github/workflows/backup.yml`) dumps the production database every Monday night,
encrypts it and keeps it for 90 days (BAK-1 to BAK-3). Neon's free plan can only go back 6 hours, so this is the
copy to use when a mistake is found later. Set it up once in GitHub > Settings > Secrets and variables > Actions:

- `BACKUP_DATABASE_URL`: the Neon connection string from Neon > Connect, in the form
  `postgresql://<user>:<password>@<host>/pft?sslmode=require` (not the `jdbc:` form Render uses).
- `BACKUP_PASSPHRASE`: a long passphrase. Keep it in your password manager too: without it no backup can be read.

### Restore a backup

1. GitHub > Actions > Database backup > pick a run > download the `pft-backup-<date>` artifact and unzip it.
2. Decrypt it (Git for Windows includes `gpg`): `gpg --output backup.dump --decrypt pft-backup-<date>.dump.gpg`
3. Into the local Docker database (a drill, BAK-4): `docker compose up -d`, then
   `pg_restore --clean --if-exists --no-owner --dbname postgresql://pft:pft@localhost:5433/pft backup.dump`
4. Into production, only after a real loss: the same `pg_restore` with the Neon connection string. Take a fresh
   backup first, so the restore itself can be undone.
