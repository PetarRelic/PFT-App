# G1-2 Label reading test (throwaway spike)

Gate 1 of the v1.1 plan. This tests how well free on-device OCR (Tesseract.js) plus the draft parser (rules SCN-4) read real Serbian nutrition labels, and how many products Open Food Facts already knows. M12 rewrites the parser in Java and does not reuse this page.

## How to run

1. Take a photo of the nutrition table of 10 products you buy (protein tortilla first), and note or photograph each barcode.
2. Crop each photo to just the table, then copy the photos to the PC.
3. Double-click `index.html` to open it in Chrome or Edge. No server is needed. It needs internet for the reading files (about 15 MB, first time only) and for Open Food Facts.
4. Press **Pick label photos**. For each label, fix any wrong number in **Correct value**, type the barcode, and press **Check on Open Food Facts**.
5. Press **Save results file** and send `g1-2-results.json` back to Claude.

The photos are read in the browser and never uploaded. Only the barcode number goes to Open Food Facts.

## Pass target (from the plan)

At least 8 of 10 labels need one correction or none. If the target is missed, decision 5 applies: manual entry with the photo beside the form.

## Files

- `index.html`: the test page.
- `label-parser.js`: the draft parser.
- `label-parser.test.js`: the parser tests (11). Run with `node --test label-parser.test.js`.

Checked 1 Dec 2026 on a generated sample label: all 8 values were read right in about 1 s once the reader had loaded. Small photos are enlarged to 2000 px wide and turned grey before reading, because without that two values came out wrong. Tesseract.js 5.1.1 is loaded from the jsDelivr CDN for this spike only. The app will serve its own copy (SCN-2).
