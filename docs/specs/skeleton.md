# SKL: Walking skeleton (milestone 1)

Milestone 1 of the [implementation plan](../plans/implementation-plan.md): an empty but deployable app that proves the build, the architecture rules, both languages, both themes and the API link end to end. No business rules yet; those start in milestone 2 (VAL, CAL, MAC).

Covers NFR-01 (phone first), NFR-08 (quality), NFR-09 (portability), NFR-10 (languages) and NFR-11 (design tokens). Every criterion below has a test named with its ID, except where marked **manual**.

## API

**SKL-01 Health reports UP.**
Given the API is running and the database answers,
when a client calls `GET /api/health`,
then the response is `200` with body `{"status":"UP","database":"UP"}`.

**SKL-02 Health reports DOWN.**
Given the API is running and the database does not answer within the connection timeout,
when a client calls `GET /api/health`,
then the response is `503` with body `{"status":"DOWN","database":"DOWN"}`.

The contract for both lives in [`contract/openapi.yaml`](../../contract/openapi.yaml), written before the controller.

## Architecture

**SKL-03 Domain core is framework free (NFR-09).**
Classes in `com.pftapp.domain` depend only on the Java standard library and on other domain classes.

**SKL-04 Dependencies point inward.**
Classes in `com.pftapp.application` depend only on the Java standard library, the domain and the application itself. Classes in `com.pftapp.adapters` never depend on `com.pftapp.app` (the Spring Boot wiring).

**SKL-05 Domain coverage gate (NFR-08).**
The Maven build fails when line coverage of the domain module drops below 90%.

## Web app shell

**SKL-06 Translation keys match (NFR-10).**
The `en` and `sr-Latn` translation files hold exactly the same set of keys, and no value is empty.

**SKL-07 Default language follows the browser (NFR-10).**
Given no saved choice, when the browser's preferred languages start with any `sr` variant (`sr`, `sr-RS`, `sr-Latn`, `sr-Cyrl`), the shell starts in Serbian (Latin script); for any other list, including an empty one, it starts in English.

**SKL-08 Language can be switched and is remembered.**
Given the shell in one language, when the user presses the language button, all shell text switches to the other language, the page's `lang` attribute changes with it, and the choice is still used after a reload.

**SKL-09 Theme follows the system and can be switched.**
Given no saved choice, the shell uses the dark theme when the system prefers dark and the light theme otherwise. When the user presses the theme button, the theme flips, and the choice is still used after a reload.

**SKL-10 Shell shows whether the API is reachable.**
Given the shell has loaded, when `GET /api/health` answers `UP`, the shell says the server is reachable; when the call fails or answers `DOWN`, it says the server is not reachable. While the call is pending it says it is checking.

**SKL-11 Design tokens drive the styles (NFR-11).**
Every colour in [`design/tokens.json`](../../design/tokens.json) appears with the same value as a CSS variable in the web app's theme, for both the light and the dark theme. Tokens come from the approved mock-ups.

**SKL-12 Phone first (NFR-01), manual.**
The shell has no horizontal scroll from 360 px wide up to desktop, and every button is at least 44 px tall. Playwright checks at 390 px and 1280 px arrive with the first user journey in milestone 3.

## Pipeline and deployment

**SKL-13 CI on every change.**
GitHub Actions runs the API build (`mvnw verify`, which includes SKL-01 to SKL-05) and the web checks (lint, type check, tests, build) on every pull request and on every push to `main`.

**SKL-14 Deployed link, manual.**
`render.yaml` describes the API (Docker, Render free plan, health check `/api/health`) and the static web app. After Petar connects the repo on Render and sets the Neon database URL, the web link opens the shell in both languages and themes, and the shell says the server is reachable. Render deploys `main` only after CI checks pass.

## Decisions taken for this milestone

- Flyway and the first table arrive with accounts in milestone 3; the skeleton only opens a connection to check health.
- The generated TypeScript API client arrives with the first real endpoint in milestone 3; the shell calls `/api/health` with `fetch` directly.
- Fonts (Inter, Space Grotesk) are bundled with the app instead of loaded from Google Fonts, so no third party sees users' requests (NFR-05).
