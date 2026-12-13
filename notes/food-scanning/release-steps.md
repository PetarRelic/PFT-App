# Food scanning (M12): release steps

1. Commit everything in `notes/food-scanning/delivery-files.txt` (140 files) plus this notes folder, as one commit with `commit-message.txt`, and push to main.
2. Run `npm ci` in `web/` on your PC first if you build locally: four new packages (tesseract.js 7.0.0, @tesseract.js-data/eng and srp_latn 1.0.0, barcode-detector 3.2.6).
3. CI runs the API tests, the web tests and the end-to-end tests. E2E-22 starts a small Open Food Facts stand-in on port 8090 by itself (playwright.config.ts).
4. Render deploys after green CI. Flyway applies V7 (two new tables) on the API start. Nothing to set: `OFF_USER_AGENT` defaults to `PFTApp/1.1` and `OFF_BASE_URL` to the real Open Food Facts.
5. Checks on the live app:
   - Open https://pft-web-x2hy.onrender.com/sources: the page opens without logging in.
   - Meals shows My foods next to My meals; Log other food shows Scan.
   - The browser asks for the camera only when you open Scan.
6. SCN-A1 on your phone: scan about 10 products you buy (protein tortilla first) and note for each whether the Check form needed no change, one change, or more. Target: 8 of 10 with one change or none. The first scan downloads the label reader (about 9 MB), later scans start fast.
