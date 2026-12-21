# Dinner suggestion (M9): release steps

1. Commit everything in `notes/dinner-suggestion/delivery-files.txt` plus this notes folder, as one commit with `commit-message.txt`, and push to main.
2. No new packages and no database change, so `npm ci` and Flyway have nothing new to do. M9 takes no migration number; V8 stays with M13 AI food logging.
3. CI runs the API tests, the web tests and the end-to-end tests, including the new E2E-19 (`web/e2e/dinner.e2e.ts`). It passes on any weekday and at any time of day.
4. Render deploys after green CI. Nothing to set.
5. Checks on the live app:
   - Meals, Dinner tab: a dark **Dinner suggestion** button above the suggestions opens the screen with what is left and up to 3 dinners.
   - Profile, Food: **Dinner suggestion from** shows 18:00. Change it if you like (it is kept on this phone only).
   - On a day where you mark lunch eaten (or after 18:00 with dinner still empty), Today shows the Dinner suggestion card under the calories ring. **Add** plans the dinner and its top-up; the card then goes away.
6. Try it for a few evenings and tell me what feels off: the portion sizes, the top-up choice, or the card time.
