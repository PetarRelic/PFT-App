# Brand: app logo in the header, favicon and app icons

The header shows only the text "PFT" at the top left. This spec replaces it with a logo: a small mark next to the "PFT" word, and the same mark as the browser tab icon (favicon) and the installed app icon.

Each criterion has an ID, and every one that code can prove gets a test with that ID before the code is written. Items marked **\[ASSUMPTION\]** are Claude's choices for Petar to confirm or change.

Draft written 12 Dec 2026 by Claude. Mark chosen by Petar on 12 Dec 2026: **option B, "Plate P"** (options A "Ring" and C "Steps down" were not taken).

## The mark

- **BRAND-1 Shape.** The mark is the letter P built from gym parts: a rounded vertical bar (the stem) and a weight plate (a ring) for the bowl. It is drawn on a 32 × 32 grid: stem at x 5, y 4, 6 wide, 24 high, fully rounded; plate centred at (18.5, 12), radius 7, ring 5 thick. No text inside the mark, so it stays sharp at 16 px.
- **BRAND-2 Colours follow the theme.** In the app, the stem uses the ink colour and the plate the accent colour from the design tokens (`--color-ink`, `--color-accent`), so it is right in light and dark mode with no extra code. The mark has no colour written into it.

## Header (LOOK-2 update)

- **BRAND-3 Header logo.** The top left of every screen shows the mark (28 px) followed by the word "PFT" in the display font, where the plain "PFT" text was. The language and theme switches stay where they are. *(Replaced on 23 Dec 2026 by ORG-5f, the logo is on login, the questionnaire and the bottom of Profile: [redesign.md](redesign.md).)*
- **BRAND-3a Full name (Petar, 12 Dec 2026).** The word next to the mark is the full name "Personal Fitness Trainer" instead of "PFT", in English in both languages (it is the app's name, not a description). On a narrow phone (down to 320 px, A11Y-6) it may wrap to two lines, but it never pushes the language and theme switches off the screen or makes the page scroll sideways. Other places that say "PFT" (manifest short name, legal text, step sync guide) stay as they are.
- **BRAND-4 Accessible.** The mark is decoration (`aria-hidden`); screen readers read the name once. The word stays text (from `app.name`), not part of an image, so it is translated and searchable.

## Favicon and app icons (PWA-1 update)

- **BRAND-5 Favicon.** `public/favicon.svg` is the same mark on a dark rounded tile (background `#11110F`, stem `#F3F0E8`, plate `#FF6A2E`, the dark-theme tokens), so it stands out on both light and dark browser tabs. It uses exactly the BRAND-1 geometry.
- **BRAND-6 App icons.** The 192 px, 512 px, maskable 512 px and 180 px Apple touch icons are made from the favicon by a script (`web/scripts/render-icons.mjs`, using the Playwright that is already installed), so they never drift from it. The maskable icon fills the whole square with the tile colour and keeps the mark inside the middle 80% (the safe zone Android crops to). **\[ASSUMPTION\]**
- **BRAND-7 Sizes are right.** Each PNG has the size its manifest entry or `index.html` link says.

## Not in scope

- No new font, no image files in the header (the mark is inline SVG, a few hundred bytes).
- No change to the app name, the manifest name or the theme colours.
- The logo is drawn by Claude for this app and is free to use; no stock or licensed artwork.
