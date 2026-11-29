# PFT App implementation plan

> Snapshot exported from the Claude Doc on 28 Nov 2026: https://claude.ai/artifact/48jPg7cbP2NzZSzcw8YV3H

Nov 28, 2026 · @Petar Relic

## Purpose and scope

This plan turns the [product spec v1.0](https://claude.ai/artifact/2yD4JeBLbN3vzn2e3EGn5J) and the [rules spec](https://claude.ai/artifact/4ZU1aBZAMvFqSkLY8vQH8q) into 8 phases that ship v1 of PFT App: a phone-first web app with accounts, onboarding, gym plan, meal suggestions, progress and the Today screen. The specs stay the source of truth; this plan only says in what order things get built, how each piece is proven done, and what must be settled before the first line of code.

- **In scope:** every Must and Should story in the product spec (ACC, PRF, GYM, MEAL, PROG, HOME), every rule group in the rules spec (VAL, CAL, MAC, MEAL, SPL, EXP, PRG, ADJ), NFR-01 to NFR-11, and a free deployment on Render + Neon.
- **Out of scope:** the Later column of the spec (Android/iOS, Google sign-in, photos, barcode scanner, home kettlebell plans in v1.1/v1.2).
- **Gate 0:** two items must be agreed before Phase 1 starts: the food nutrient data source and the UI mock-ups (see Gate 0 below).
- Items marked **\[ASSUMPTION\]** are Claude's guesses; correct any of them inline or in a comment.

## Working method

Every story goes spec first, then a failing test, then code; Claude prepares the work and Petar runs, reviews and commits it.

1. **Spec first.** Rules move from the Claude Docs into the repo as `specs/<group>.md`, one file per rule group (Petar's decision). A change to behaviour starts as a change to that file, reviewed by Petar.
2. **Red.** Each Given / When / Then becomes a failing test named with its ID, for example `CAL-4: raises target to the 1,500 kcal male floor`. Domain tests are written from the worked examples in the rules spec.
3. **Green, then refactor.** The smallest code that passes, then Clean Code refactoring with tests green: small single-purpose methods, intention-revealing names, no logic in controllers or React components, no comments that repeat the code.
4. **Review and commit by Petar.** Claude never commits or pushes. At the end of each story Claude hands over the diff and a suggested commit message; Petar commits.
5. **Commands need approval.** Before any terminal command (build, test, install, migration) Claude shows the exact command and waits for Petar's OK. No file is deleted without approval.

**Definition of done for a story:** spec file updated, every criterion has a passing test with its ID, domain coverage stays at 90% or more (NFR-08), ArchUnit and lint pass, both languages have all text keys (NFR-10), and Petar has reviewed the diff.

## Architecture, stack and repo layout

One monorepo holds a Java 25 API with a framework-free domain core and a TypeScript React PWA that only displays data; the architecture diagram in the product spec stays the reference.

| Part | Choice | Notes |
| --- | --- | --- |
| Domain core | Plain Java 25 module (records, sealed types, pure functions) | No Spring or JPA imports, enforced by ArchUnit |
| API | Spring Boot 3.5+ on Java 25, REST, OpenAPI 3 contract | **\[ASSUMPTION\]** contract-first: `openapi.yaml` is written before controllers |
| Build | Maven, multi-module (Petar, 28 Nov 2026) | **Parent POM with domain, application, adapters and app modules; Maven Wrapper pinned** |
| Database | PostgreSQL 17, Flyway migrations, Spring Data JDBC | **\[ASSUMPTION\]** JDBC over JPA keeps the persistence adapter simple |
| Auth | Spring Security, short-lived JWT access token + rotating refresh token, Argon2 hashing | NFR-04 |
| Web | React 19 + TypeScript + Vite, PWA, Tailwind CSS v4, shadcn/ui on Radix, TanStack Query | Design tokens from the approved mock-ups |
| i18n | i18next with `sr-Latn` and `en` files | Test fails on a missing key (NFR-10) |
| Charts | Recharts **\[ASSUMPTION\]** | Weight and waist trend, macro rings |
| Offline | IndexedDB queue for workout logs, synced through the API | NFR-03 |
| Hosting | Render (Docker web service + static site), Neon Postgres, GitHub Actions CI | Free tiers, re-checked before deploy |

```
pft-app/
  specs/                 one Markdown file per rule group (cal.md, mac.md, meal.md, spl.md ...)
  api/
    domain/              pure Java: rules, plan generators, ports
    application/         use cases that orchestrate domain + ports
    adapters/            rest, persistence (JDBC + Flyway), security, clock
    app/                 Spring Boot wiring, config
  contract/openapi.yaml  API contract; TypeScript client generated from it
  web/                   React PWA
  packages/api-client/   generated client + offline queue (shared with mobile later)
  data/                  seed files: foods.csv, recipes.yaml, exercises.yaml, with sources
  design/                tokens.json + approved mock-ups
```

## Phases and milestones

The build follows the spec's order: domain rules, then profile, gym, progress, meals and Today, with a deployable skeleton first so every phase ends on a working link.

| Phase | What gets built | Specs covered | Done when |
| --- | --- | --- | --- |
| 0 Gate 0 | Food data source chosen, mock-ups approved, design tokens drafted | Catalogue \[OPEN\], NFR-11 | Petar approves both (no code) |
| 1 Walking skeleton | Repo, Maven modules, Vite app, CI, ArchUnit, i18n key check, tokens wired into Tailwind, `/health` deployed to Render + Neon | NFR-01, 08, 09, 10 | Pipeline green; deployed link opens an empty app shell in both languages and themes |
| 2 Domain rules core | Validation, BMR, TDEE, deficit, floor, goal date, macros, diet style, as pure Java | VAL, CAL, MAC | Every rules-spec example passes as a named test; coverage 90% or more |
| 3 Accounts and onboarding | Sign-up, login, delete; 6-step questionnaire; profile edit | ACC-01 to 03, PRF-00 to 05, NFR-04, 07 | Playwright: sign up and finish the questionnaire on phone and desktop |
| 4 Gym plan | Exercise catalogue seed, split and session generator, today's workout, logging with offline queue, overload hint, swap | SPL, EXP, PRG, GYM-01 to 05, NFR-03 | Playwright: log a whole session offline, then sync |
| 5 Progress | Weight and waist logs, 7-day trend chart, weekly summary, adjustment prompt | PROG-01 to 05, ADJ | Playwright: log weight and see the trend; ADJ examples pass |
| 6 Food and meals | Seed \~150 foods and 40-50 recipes from the chosen source, filters, suggestions, day builder, my meals, day templates, food log | MEAL-1 to 13, MEAL-01 to 04 | Tuna-yes, hake-no example passes; a day can be built and logged |
| 7 Today and polish | Today overview, PWA install, motion, a11y and performance passes | HOME-01, NFR-02, 06, 11 | Lighthouse 90+ on phone; WCAG AA checks pass; screens match the mock-ups |
| 8 Release | Data export, production config, friends' smoke test | NFR-05, hosting | Petar and one friend use it for a week without a blocking bug |

**\[ASSUMPTION\]** Food data entry (Phase 6 seed files) can start right after Gate 0, in parallel with Phases 1 to 5, because it is data work, not code.

## Gate 0: settle before coding

Two items block Phase 1: the nutrient data source (decided: USDA FoodData Central + package labels) and the UI mock-ups (approved). Gate 0 is closed; Phase 1 can start once the GitHub repo exists.

### G0-1 Food nutrient data source

**Recommendation:** use [USDA FoodData Central](https://fdc.nal.usda.gov/api-guide) (Foundation Foods and SR Legacy) as the main source for raw ingredients, the nutrition label for local packaged products, and compute recipes from their ingredients. Raw meat, eggs, vegetables, grains and dairy have near-identical values worldwide, and FDC is CC0 public domain, so the seed file can live in the repo with no licence risk.

| Option | Size | Licence and access | Local foods | Verdict |
| --- | --- | --- | --- | --- |
| [USDA FoodData Central](https://fdc.nal.usda.gov/api-guide) | Foundation, SR Legacy, FNDDS, Branded sets | CC0 1.0, attribution requested; free API (1,000 requests/h) and bulk download | Raw ingredients only, no Serbian dishes | **Main source** for \~120 raw foods |
| Nutrition label on the package | One product each | Facts printed by the producer; Serbian law requires the label | Exact for local products: mladi sir, kajmak, ajvar, tortilla, pavlaka | **For \~30 packaged foods**, `source = label:<brand>` |
| [Serbian FCDB](https://quadram.ac.uk/publications/establishment-and-advances-in-the-online-serbian-food-and-recipe-data-base-harmonized-with-eurofir-standards/) (IMR Belgrade, EuroFIR) | 1,046 foods, 129 Serbian dishes | Listed by [EuroFIR](https://www.eurofir.org/food-information/food-composition-databases/) as online and not restricted, but no licence or terms found | Best local fit | Cross-check only, until IMR confirms reuse terms in writing |
| [Ciqual (Anses, France)](https://www.data.gouv.fr/datasets/5369a15fa3a729239d2065b7/) | 3,484 foods (2020) | Licence Ouverte 2.0, attribution; Excel and XML download | European dairy and cured meats, no Balkan dishes | Fallback for items FDC lacks |
| Open Food Facts | Millions of crowd-sourced products | ODbL (share-alike) | Some Serbian barcodes | Not for v1 (Later: barcode scanner) |

**How the seed is built and checked:** each row in `data/foods.csv` stores name (sr, en), per-100 g kcal, protein, fat, carbs, group, tags, allergens, `source` and `sourceId`. A CI test fails if a row has no source or if 4·P + 4·C + 9·F is more than 10% off the stated kcal. Recipe nutrition is never typed in; it is computed from ingredient grams.

### G0-2 UI mock-ups

Phone-first mock-ups (390 px) of onboarding, Today, workout, meals and progress, in light and dark, are on the [mock-up canvas](https://claude.ai/artifact/G5MZn6DaW9JBsMu6gYP36F) for Petar's approval. Look: warm chalk ground, near-black ink, one signal-orange accent, Space Grotesk numbers over Inter text, with teal, plum and amber for protein, fat and carbs. Once approved, their colours, type and spacing become `design/tokens.json` and the visual spec for UI tests (NFR-11).

- [ ] G0-1 Data source decided by Petar on 28 Nov 2026: USDA FoodData Central + package labels, recipes computed
- [ ] G0-2 Mock-ups approved by Petar on 28 Nov 2026

## Testing, CI and deployment

Tests run as a pyramid, fastest first, and the same pipeline that checks a pull request deploys main to Render.

| Level | Tools | What it proves | Runs |
| --- | --- | --- | --- |
| Domain unit | JUnit 5, AssertJ, jqwik for property tests **\[ASSUMPTION\]** | Every rule ID and worked example | Every save, under 10 s |
| Architecture | ArchUnit | Domain has no Spring/JPA imports; adapters depend inward | Every build |
| API integration | Spring Boot Test, Testcontainers PostgreSQL, REST Assured | Endpoints, auth, ownership checks, migrations | Every build |
| Contract | OpenAPI diff + generated TS client compile | API change cannot silently break the web app | Every build |
| UI component | Vitest, Testing Library, axe-core | Screens render the API data, labels, contrast | Every build |
| End to end | Playwright at 390 px phone and 1280 px desktop | The 3 journeys in the spec plus offline logging | Pull request and before deploy |
| Seed data | JUnit check over `data/` | Every food has a source, per-100 g values add up (4/4/9 kcal within 10%), recipes reference known foods | Every build |

- **CI:** GitHub Actions runs the table above on each pull request. Main deploys the API Docker image and the static web build to Render, and Flyway migrates Neon.
- **Environments:** **local (Docker Compose Postgres) and production only for v1 (Petar, 28 Nov 2026). A staging copy, pull-request previews or paid plans can be added later without code changes, because the database URL and secrets come from environment settings.**
- **Secrets:** JWT key and database URL live in Render environment settings, never in the repo.

## Risks, assumptions and open questions

| Risk | Effect | Mitigation |
| --- | --- | --- |
| Free tiers change or Render sleeps | First request after idle takes about 1 min | Accept for v1; re-check limits before Phase 8; paid plan later |
| Nutrient values wrong or unsourced | Wrong kcal undermines the whole meal feature | One named source per food, seed-data checks in CI (Gate 0) |
| Offline logging conflicts | Lost or duplicated sets | Client-generated IDs, server idempotent upsert |
| Scope creep from new ideas | v1 slips | New ideas go to the spec's Later column first |
| Java 25 support in libraries | Build friction | Spring Boot 3.5+ supports Java 25; pin versions in Phase 1 |

**Questions for Petar** (answer inline or in a comment):

- [x] Q1 Build tool: Maven (Petar, 28 Nov 2026).
- [x] Q2 Where will the repository live: GitHub (Petar, 28 Nov 2026); Petar creates it before Phase 1 starts
- [x] Q3 Is a Neon branch per pull request worth it, Answer: no, local + production only for v1 (Petar, 28 Nov 2026).
- [x] Q4 Food data source: decided, USDA FoodData Central + package labels (see Gate 0 below).
- [x] Q5 Mock-ups: approved by Petar on 28 Nov 2026 (see Gate 0 below).
