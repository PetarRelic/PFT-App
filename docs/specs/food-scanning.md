# Food scanning: my foods, barcode and nutrition label (milestone 12, built before M9)

Petar wants to add packaged foods he buys without typing every number. Every packaged food sold in Serbia prints a nutrition table per 100 g, so **reading the label is the main way**. The barcode is the fast path: when I already saved the product, or Open Food Facts (OFF) knows it, the form fills itself. Whatever path I take, the food is saved as **my food** with its barcode, so the next scan finds it at once.

This milestone builds: my foods (private per user), the barcode reader on the phone, an OFF lookup through our API with a cache, label reading on the phone with Tesseract.js, a label parser in the API, and a small Sources and licences page. It copies rules UFD, BAR and SCN from the v1.1 plan (`docs/plans/v1.1-feature-plan.md`) and adjusts them to what is on `main` now.

Each criterion has an ID, and every one that code can prove gets a test with that ID before the code is written. Prefixes: **UFD** (my foods), **BAR** (barcode), **SCN** (label scan), **SRC** (sources page), and DAT, PRIV, UI, E2E as in earlier milestones. Items marked **\[ASSUMPTION\]** are Claude's choices for Petar to confirm or change. The decisions at the end need Petar's answer before coding starts.

Draft written 12 Dec 2026 by Claude. Approved by Petar on 12 Dec 2026, decisions 2 to 4 as recommended.

## What changed since the v1.1 plan

- **Order.** On 12 Dec 2026 Petar moved food scanning ahead of M9 to M11. New order: Gate 1, step sync (done), **M12 food scanning**, M9 dinner helper, M10 rest timer and how-to, M11 home kettlebell. The milestone keeps its number 12 so the rule IDs and E2E-22 stay the same.
- **Migration number.** Step sync took V6. Food scanning now takes **V7**; kettlebell moves to V8, trainer feature to V9 and V10.
- **Attributions screen.** The plan put OFF's credit on the Attributions screen that M10 was to build. M10 is not built, so this milestone adds a small **Sources and licences** page (SRC-1 to SRC-3). M10 later adds the exercise pictures to the same page.
- **Barcode library.** The plan named ZXing. The current choice is the `barcode-detector` package (MIT), which offers the browser's own `BarcodeDetector` interface on every phone and uses ZXing compiled to WebAssembly where the browser has none (iPhone). Its WebAssembly file is served by our own site, like Tesseract (no outside CDN). **\[ASSUMPTION\]**
- **My foods reuse food ids.** A my food is a food with the id `my:<uuid>`. It is logged as a normal food in grams (DAY-1) and can be an ingredient of my meals (MEAL-09a), so no new kind of day entry is needed.
- **Nothing from M9 to M11 is needed** apart from the Sources page above.

## What this milestone does not do

- **No sharing.** My foods are mine only (plan decision 4). A shared catalogue among friends is kept for later.
- **No sending to OFF.** Scanned Serbian products are not added to Open Food Facts (BAR-7).
- **No cloud OCR or AI.** Free only (plan decision 5). Photos never leave the phone.
- **No Cyrillic OCR.** Tesseract reads Serbian Latin and English. The parser still understands Cyrillic words (SCN-f) for typed or pasted text and for the day we add Cyrillic reading.
- **No suggestions from my foods.** My foods are logged and used in my meals; the suggestion engine keeps using recipes and my meals (SUG-3).

## How it works

1. On Meals, **Log other food**, I press **Scan** (or open **My foods** and press **Scan**). The **Scan a food** screen opens on the **Barcode** step with the camera.
2. The phone reads the barcode. If it is one of my foods, that food opens, ready to log. If OFF knows it with full values, the **Check** step opens pre-filled. Otherwise the app says "Not found: photo the nutrition table" and moves to **Label photo**. I can skip the barcode.
3. **Label photo:** I take a photo or pick one from the gallery, drag the box around the table and press **Read the table**. The phone reads the text; only the text goes to our API, which returns the numbers per 100 g.
4. **Check:** the form is pre-filled, missing values are marked. I fix what is wrong and press **Save to my foods**. The food is saved with the barcode, and I go back to logging with this food chosen.

The screens follow the approved mock-up "Scan a food" (barcode, label photo, check), light and dark.

## My foods (UFD-1 to UFD-8)

- **UFD-1 What a my food is.** It belongs to one user and has: a name (1 to 80 characters), per 100 g kcal, protein, fat and carbs (required) and fiber, sugars, saturated fat and salt (optional), an optional serving in grams (1 to 1,000), an optional barcode, a group (FOOD-2, default **Other**), allergens I pick (FOOD-5, none by default) and a source: `scan`, `off` or `manual`. The same name is shown in Serbian and English.
- **UFD-1a Barcode.** EAN-8, EAN-13 or UPC-A, digits only, with a valid check digit. A UPC-A code (12 digits) is stored as EAN-13 with a leading 0, so the same product scanned either way matches. A bad barcode gets 400 `INVALID_INPUT` with the field `barcode` (or `code` for a lookup). **\[ASSUMPTION\]**
- **UFD-2 Number rules.** Every value is 0 or more, kcal at most 900, and protein + fat + carbs + fiber at most 100 g; sugars at most carbs and saturated fat at most fat. Broken rules get 400 with the field names, as other forms do.
- **UFD-2a Energy check.** When 4 × protein + 4 × carbs + 9 × fat + 2 × fiber is more than 15% off the kcal (foods under 50 kcal: more than 10 kcal off, as FOOD-4), the form says "These numbers don't add up. Check them against the label." and saves only after I tick **The label says so**. The API needs the same flag (`confirmedOdd: true`), else 400 `FOOD_ENERGY_MISMATCH`.
- **UFD-3 Search.** Food search (FOOD-6) shows my foods that match first, tagged **Mine**, then the catalogue, 20 results in all. My foods can be logged in grams or, when they have a serving, with 1, 2 or 3 servings buttons (like household units), and picked as ingredients in my meals (MEAL-09a).
- **UFD-4 Edit.** I can edit a my food. Days already logged keep their values (DAY-4). My meals that use it show the new values from then on, as they do for catalogue foods.
- **UFD-4a Delete.** I can delete a my food (with a confirm). Logged days keep their entries (DAY-4). When one of my meals uses it, the delete is refused with "Used in Breakfast wrap. Remove it from that meal first." (decision 2).
- **UFD-5 One barcode, one food.** A barcode is unique among my foods. Saving a second food with the same barcode gets 409 `BARCODE_TAKEN`; scanning a barcode I already have opens that food.
- **UFD-6 Private.** Another user can't see, find, log, edit or delete my foods (tests with two users). Deleting my account deletes them (DAT-2).
- **UFD-7 My foods list.** Meals has a **My foods** button next to **My meals**. The list shows name, kcal per 100 g and serving, sorted by name, with **Scan**, **Add by hand**, edit and delete. Empty list: "Foods you scan or add show up here."
- **UFD-8 Limit.** At most 500 my foods per user; more get 400 `MY_FOODS_LIMIT`. **\[ASSUMPTION: keeps one user from filling the free database\]**

## Barcode (BAR-1 to BAR-8)

- **BAR-1 Reading.** The Barcode step opens the back camera (asking for camera permission the first time) and reads EAN-13, EAN-8 and UPC-A on the phone. It uses the browser's `BarcodeDetector` where it exists (Chrome on Android) and otherwise the `barcode-detector` package with ZXing WebAssembly, loaded only when the Scan screen opens. A short vibration (where the phone has it) confirms a read. I can also **Type the barcode** or **Skip to label photo**. Camera refused or missing: the step shows "No camera access. Type the barcode or use a photo." **\[ASSUMPTION: vibration\]**
- **BAR-2 Lookup order.** `GET /api/barcodes/{code}` looks in my foods first (answer `MINE` with the food), then OFF through the cache (answer `OFF` with the product values), then `NOT_FOUND`.
- **BAR-3 OFF request and what we keep.** Our API asks `https://world.openfoodfacts.org/api/v2/product/{code}` for the fields `product_name`, `product_name_sr`, `brands`, `quantity`, `serving_size`, `allergens_tags` and `nutriments`, with a 5 s timeout. It keeps only: name (Serbian name if present, else the main name, plus the brand), per-100 g energy-kcal (or energy-kJ ÷ 4.184 when kcal is missing), proteins, fat, carbohydrates, fiber, sugars, saturated-fat and salt, the serving in grams when `serving_size` is in grams, and allergens mapped to ours (milk to lactose, gluten, eggs, nuts and peanuts to nuts, fish, crustaceans and molluscs to shellfish, soybeans to soy, sesame seeds to sesame). When kcal, protein, fat or carbs is missing, the answer says which (`missing`), the Check form is pre-filled with the rest, and the app offers **Photo the nutrition table** to fill the gaps.
- **BAR-4 Cache and our limit.** OFF answers are kept in our database: a found product for 30 days, not found for 7 days (decision 3). Our API makes at most 10 OFF calls a minute for all users together, below OFF's 15 product reads a minute. Over our limit, and when OFF fails or times out, the app says "Product lookup is busy. Try again in a minute, or photo the label." (503 `PRODUCT_LOOKUP_UNAVAILABLE`). The limit is kept in memory (one API instance), like SYNC-11.
- **BAR-5 Nothing personal to OFF.** Only the barcode goes to OFF, from our server, with the User-Agent from the setting `OFF_USER_AGENT` (default `PFTApp/1.1`, plan decision 8). No user id, IP of the user, or cookie.
- **BAR-6 Credit.** A food from OFF shows "Product data: Open Food Facts (ODbL)" under the form, and the Sources page credits OFF (SRC-2).
- **BAR-7** Sending products back to OFF is not in this milestone.
- **BAR-8 Logging.** WARN for an OFF error answer (for example 429, 403 or 503) with the status, the barcode and OFF's message (cut to 200 characters); WARN for a timeout or no connection with the barcode; INFO when our own limit holds a call back, with the count in the last minute. No user id or personal data in these lines. Each case has a test that checks the log line.

## Label scan (SCN-1 to SCN-8)

- **SCN-1 Photo and crop.** **Take a photo** opens the camera; **Pick from gallery** opens the photo picker. The photo shows with a box I drag by its corners to hold only the table (default: the middle 80%). **Read the table** reads only what is in the box.
- **SCN-2 Reading on the phone.** Tesseract.js (Apache 2.0) reads the text in a Web Worker with the Serbian Latin and English language files. Its worker, WebAssembly and language files are served by our site (no outside CDN), downloaded the first time I scan (about 10 to 15 MB, with "Getting the label reader ready, only the first time…"), then kept in the browser cache. Before reading, the cropped photo is turned grey and enlarged to 2,000 px wide, as the G1-2 spike showed this fixes small labels. **The photo never leaves the phone.**
- **SCN-3 Parsing in the API.** The read text (not the photo) goes to `POST /api/foods/label-parse` as `{ "text": "..." }` (at most 5,000 characters, else 400). A domain `LabelParser` returns, per field (kcal, protein, fat, carbs, fiber, sugars, saturated fat, salt), the value per 100 g or "not found".
- **SCN-4 Parser rules.**
  - Field words in Serbian Latin, Serbian Cyrillic and English, ignoring case and accents: energetska vrednost, energija, energy; masti, fat; zasićene masne kiseline, saturates, saturated; ugljeni hidrati, ugljikohidrati, carbohydrate(s); šećeri, sugars; vlakna, dijetna vlakna, fibre, fiber; proteini, belančevine, protein(s); so, sol, salt; and the same in Cyrillic.
  - "od kojih" or "of which" rows (saturates, sugars) never fill the main row (fat, carbs).
  - Decimal comma or point. "<0,5" or "< 0.5" reads as 0. "tragovi" or "traces" reads as 0.
  - Energy takes the kcal number. With kJ only, kcal = kJ ÷ 4.184, rounded to whole kcal.
  - With a per-100 g and a per-portion column, the column whose heading says 100 g or 100 ml wins; without a heading, the first number after the field word.
  - Common OCR slips in numbers are fixed only inside a number: `O` to 0, `l` or `I` to 1, `,` and `.` as decimal. **\[ASSUMPTION\]**
- **SCN-5 Check form.** The Check step opens with the parsed values; fields not found are empty, marked "not found" with "Type it in". I correct and press **Save to my foods**. The food is saved with source `scan`, and with the barcode when one was scanned before. When the barcode came from OFF with gaps, the label values fill only the gaps and the food keeps source `off`. **\[ASSUMPTION\]**
- **SCN-6 Energy check.** UFD-2a runs before saving.
- **SCN-7 Slow or failed read.** The screen stays responsive while reading. If reading takes more than 20 s, fails, or finds none of kcal, protein, fat and carbs, the app says "Couldn't read this label." and offers **Type the values** with the cropped photo shown above the form (it stays on the phone) and **Try another photo**.
- **SCN-8 Offline.** Scanning needs the network for the lookup and the parser. Offline, Scan says "Scanning needs a connection." Logging a my food offline follows the existing offline rules.

### Worked examples (become tests with these names)

| Case | Read text (shortened) | Expected values per 100 g |
| --- | --- | --- |
| SCN-a | Energetska vrednost 1046 kJ / 250 kcal · Masti 12 g · od kojih zasićene masne kiseline 7,5 g · Ugljeni hidrati 3,2 g · od kojih šećeri 3,2 g · Proteini 32 g · So 1,1 g | 250 kcal, fat 12, saturated 7.5, carbs 3.2, sugars 3.2, protein 32, salt 1.1; energy check passes (248.8 kcal) |
| SCN-b | Energija 837 kJ · Masti 2 g · Ugljeni hidrati 30 g · Proteini 15 g | 200 kcal (837 ÷ 4.184 = 200.05), fat 2, carbs 30, protein 15 |
| SCN-c | Columns "na 100 g" and "po porciji (30 g)" · Proteini 20 g 6 g | protein 20 |
| SCN-d | So <0,5 g | salt 0 |
| SCN-e | No protein line | protein not found |
| SCN-f | Протеини 32 г · Масти 12 г | protein 32, fat 12 |
| SCN-g | Columns "po porciji (40 g)" then "na 100 g" · Proteini 8 g 20 g | protein 20 (the 100 g column, though it is second) |
| SCN-h | Proteini 2O,5 g (letter O read for zero) | protein 20.5 |
| SCN-i | English label: Energy 1046 kJ / 250 kcal · Fat 12 g · of which saturates 7.5 g · Carbohydrate 3.2 g · of which sugars 3.2 g · Protein 32 g · Salt 1.1 g | same as SCN-a |
| SCN-j | Energija kJ/kcal 1046/250 (units named once, before the numbers) | 250 kcal |

When Petar's label photos arrive (G1-2), the text Tesseract reads from them becomes more parser tests (SCN-r1, SCN-r2, ...), and two cropped label photos become fixtures for the end-to-end test (decision 4).

## Sources and licences page (SRC-1 to SRC-3)

- **SRC-1 Where.** A page **Sources and licences** at `/sources`, linked from Profile (next to the privacy link) and from the Privacy page. Public, like `/privacy`, in English and Serbian.
- **SRC-2 Content.** Food data: USDA FoodData Central (public domain, CC0) for the basic foods, and Open Food Facts (Open Database License, ODbL) for products found by barcode, with links. Software used on the phone for scanning: Tesseract.js and its language data (Apache 2.0), barcode-detector and ZXing (MIT and Apache 2.0). M10 adds the exercise pictures here later.
- **SRC-3 Check.** A test fails when the web build contains Tesseract or ZXing files and the Sources page does not name them. **\[ASSUMPTION\]**

## Data, API, security and privacy

- **DAT-13 Migration V7.** Adds `user_food` (id, user, name, the per-100 g values, serving grams, barcode, group, allergens, source, created and updated at; unique user + barcode; deleting a user deletes the rows) and `off_product_cache` (barcode primary key, found or not, the kept fields as JSON, fetched at; holds no user data).
- **API contract**, written into `contract/openapi.yaml` before the controllers:
  - `GET /api/my-foods`, `POST /api/my-foods`, `PUT /api/my-foods/{id}`, `DELETE /api/my-foods/{id}` (UFD).
  - `GET /api/barcodes/{code}` (BAR-2): `{ "result": "MINE" | "OFF" | "NOT_FOUND", "myFood"?, "product"?, "missing"? }`.
  - `POST /api/foods/label-parse` (SCN-3).
  - `GET /api/foods?query=` gains my foods first, each with `"mine": true` (UFD-3). `GET /api/foods?ids=` also resolves `my:` ids.
  - The food entry and my meal endpoints accept `my:` food ids (UFD-3).
- **Security headers** (`web/src/build/securityHeaders.ts` and `render.yaml`, test first): `Permissions-Policy` `camera=(self)`; `script-src 'self' 'wasm-unsafe-eval'`; `worker-src 'self' blob:`; `img-src 'self' data: blob:`. `connect-src` stays `'self'` (OFF is called by our API, Tesseract files come from our site).
- **PRIV-01k Export.** The data export gains `myFoods` (all fields). The export coverage test fails until it is added. The OFF cache has no `user_id` and is not exported.
- **PRIV-02e Privacy page.** One new paragraph: "When you scan a food, the photo of the label is read on your phone and never uploaded; only the text read from it goes to the app. A scanned barcode is looked up in Open Food Facts by our server, without anything about you. Foods you save are visible only to you."
- **Free tiers.** OCR runs on the phone. Render and Neon grow by two small tables and a few OFF calls a day. The web build grows by about 10 to 15 MB of reader files, downloaded only by people who scan, and not cached by the offline start-up (PWA) so the app's first load stays small.

## UI

- **UI-13 Scan a food screen**, a full screen inside Meals (the app switches screens itself, so it has no address of its own), per the mock-up: back button, three steps (Barcode, Label photo, Check) as a step bar, the camera frame with "Point the camera at the barcode", the not-found note, the crop step with "Read on your phone. The photo is not uploaded.", and the Check form in two columns. Phone first, 44 px targets, light and dark, English and Serbian.
- **UI-14 Entry points.** **Scan** in the Log other food sheet (above the search) and in My foods. After saving, I return to where I came from: from the Log other food sheet with the new food chosen and 100 g (or one serving) filled in; from My foods to the list. *(Replaced on 23 Dec 2026 by ORG-3, Scan is a button at the top of Meals: [redesign.md](redesign.md).)*
- **UI-15 My foods** list and its add or edit form (UFD-7), the same form as the Check step.

## Acceptance

- **E2E-22** Playwright with a fake camera (a video of the barcode), the real label reader on a picture of the SCN-a label, and OFF stubbed, so the security headers are tested with the reader too: scan a barcode OFF does not know, read the SCN-a label, confirm, save, and log 50 g of the new food as eaten; the day's totals grow by 125 kcal. Then scan the same barcode again and the food opens from my foods.
- **SCN-A1 Manual check on Petar's phone.** Petar scans 10 products he buys (protein tortilla first) on the deployed app. Target from G1-2: at least 8 of 10 labels need one correction or none. Results in `notes/food-scanning-check.md`. If the target is missed, the manual form with the photo (SCN-7) is the fallback, as plan decision 5 says; no paid OCR.
- Lighthouse on Meals stays 90+ (the reader files load only on the Scan screen).

## Decisions for Petar

1. **Order.** Food scanning now, then dinner helper, rest timer and how-to, home kettlebell. Done as you asked on 12 Dec 2026; plan updated.
2. **Deleting a my food that one of my meals uses.** Recommended: refuse with "Used in Breakfast wrap. Remove it from that meal first", so a meal never silently loses an ingredient. Alternative: delete it and hide the meals that used it until edited (what happens today when a catalogue food disappears).
3. **How long "not found in OFF" is remembered.** Recommended: 7 days, because products get added to OFF all the time (found products 30 days, as planned). Alternative: 30 days for both, fewer OFF calls.
4. **Your label photos.** The build starts without them. When you have time, please take photos of the nutrition table and barcode of about 10 products you buy (protein tortilla first) and put them in the folder `docs/spikes/g1-2-label-ocr/photos/` on your PC; I read them with the same Tesseract setup to tune the parser (SCN-r tests). Recommended: I may also keep two cropped table photos in the repo as test fixtures (only the label, no people or places). Alternative: photos stay out of the repo; the end-to-end test uses a generated label image.
