# ACC and PRF: Accounts and onboarding (milestone 3)

Milestone 3 of the [implementation plan](../plans/implementation-plan.md): a friend can open the deployed link, create an account, answer the questionnaire, and see their calorie target, macros and goal date. It builds on the stories in the [product spec](product-spec.md) (ACC-01 to ACC-03, PRF-00 to PRF-05) and on the domain rules from milestone 2 ([VAL](rules/val.md), [CAL](rules/cal.md), [MAC](rules/mac.md)). It also covers NFR-04 (security) and NFR-07 (safety).

Each criterion has its story ID plus a letter (for example `ACC-01a`), and every one gets a test with that ID before the code is written. New criteria that the product spec does not have yet use the prefix AUT (sessions and tokens) or ONB (questionnaire mechanics). Items marked **\[ASSUMPTION\]** are Claude's choices for Petar to confirm or change.

Draft written 29 Nov 2026 by Claude, for Petar's review. No code is written until Petar approves this file.

## What milestone 3 does not do yet

The product spec mentions a few things that depend on later milestones. In milestone 3 they work like this:

- **Gym and meal plans** are generated in milestones 4 and 6. The summary step shows the calorie target, macros, goal date and the chosen training days, and **Create my plan** saves the goal and opens Today. Today is a placeholder card with the targets until milestone 7. **\[ASSUMPTION\]**
- **Disliked single foods and exceptions** need the food catalogue from milestone 6. In milestone 3 the food step offers allergies, diet type and disliked **groups** only. Single foods and exceptions (such as canned tuna inside fish) are added to the same step in milestone 6. **\[ASSUMPTION\]**
- **"Regenerate my plans?"** (PRF-05) appears once plans exist. In milestone 3, a profile edit recalculates and shows the new targets.

## Accounts (ACC)

**ACC-01 Sign up.**

- **ACC-01a** Given no account exists for an email, when I submit that email and a password of 10 to 128 characters, then an account is created, I am logged in, and I land on the first questionnaire step.
- **ACC-01b** Given an account exists for that email, when I sign up again, then I see "An account with this email already exists" and no second account is created.
- **ACC-01c** Given a password shorter than 10 or longer than 128 characters, when I submit, then I see the allowed length and no account is created.
- **ACC-01d** Emails are compared without case and with spaces trimmed, so `Petar@Mail.com ` and `petar@mail.com` are the same account. **\[ASSUMPTION\]**
- **ACC-01e** An email without an `@` and a dot in the part after it is refused with "Enter a valid email". **\[ASSUMPTION\]**
- **ACC-01f** Passwords are stored only as an Argon2id hash, never in plain text or in logs (NFR-04). **\[ASSUMPTION: Argon2id rather than bcrypt, because bcrypt ignores everything after 72 bytes\]**
- **ACC-01g** There is no email confirmation in v1; the account works right away. **\[ASSUMPTION\]**

**ACC-02 Log in and out.**

- **ACC-02a** Given valid credentials, when I log in, then I land on Today, or on my first unfinished questionnaire step if I have not finished it (PRF-00c).
- **ACC-02b** Given a wrong password or an unknown email, when I log in, then I see "Email or password is incorrect", and the response takes about as long in both cases, so it does not reveal which emails have accounts.
- **ACC-02c** Given 5 failed attempts for one email within 15 minutes, when anyone tries that email again, then login is refused for 15 minutes from the last failed attempt with "Too many attempts. Try again in 15 minutes", even with the right password.
- **ACC-02d** A successful login clears the failed attempts for that email.
- **ACC-02e** Given I am logged in, when I tap Log out, then this device's session ends and I see the login screen. Other devices stay logged in.

**ACC-03 Delete account.**

- **ACC-03a** Given I type my exact email to confirm, when I submit, then my account, profile, goal and sessions are deleted, I am logged out on every device, and I see a confirmation.
- **ACC-03b** Given I type anything else, then the Delete button stays disabled and nothing is deleted.
- **ACC-03c** After deletion, the same email can sign up again as a new, empty account.

## Sessions and tokens (AUT)

The product spec asks for short-lived access tokens plus refresh tokens, so the same API works later for the mobile apps.

- **AUT-1 Access token.** Login and sign-up return a signed access token (JWT, HS256, signed with `JWT_SECRET`) valid for 15 minutes. The web app keeps it in memory only, never in localStorage. **\[ASSUMPTION\]**
- **AUT-2 Refresh token.** Login and sign-up also set a random refresh token, valid for 30 days, in an `HttpOnly`, `Secure`, `SameSite=Strict` cookie. The server stores only its hash. **\[ASSUMPTION\]**
- **AUT-3 Rotation.** Each refresh returns a new access token and a new refresh token and invalidates the old refresh token. Reusing an old refresh token ends every session of that user (it means the token was stolen).
- **AUT-4 Staying logged in.** Given a valid refresh cookie, when I reopen the app within 30 days, then I am still logged in without typing my password.
- **AUT-5 Protected endpoints.** Every endpoint except health, sign-up, login and refresh needs a valid access token, otherwise `401`. Every endpoint returns or changes only the caller's own data (NFR-04).
- **AUT-6 Same site.** The web app calls the API under its own address, `/api/...`, and Render's static site forwards those calls to the API. This keeps the refresh cookie first-party, which Safari needs. **\[ASSUMPTION: checked on Render during the milestone; if forwarding is not possible, the fallback is to send the refresh token in the response body for the web app to store\]**
- **AUT-7 Signing secret.** A configured `JWT_SECRET` must have at least 32 bytes, or the API does not start. On Render, `render.yaml` lets Render generate it, so Petar sets nothing by hand. Without one (local runs), the API makes a random key at start, so logins end when it restarts.

## Questionnaire (PRF-00 and ONB)

**PRF-00 Onboarding questionnaire.**

- **PRF-00a** Given I have not finished the questionnaire, when I open any other screen, then I am sent to the questionnaire.
- **PRF-00b** The steps are, in this order: 1 body data (PRF-01), 2 goal and pace (PRF-02), 3 training (PRF-03), 4 food (PRF-04), 5 health and disclaimer (PRF-06), 6 summary (PRF-00e). A progress bar shows step N of 6.
- **PRF-00c** Given I leave in the middle, when I log in again on any device, then I return to the first unfinished step with my earlier answers kept. Answers are saved on the server each time I tap Next.
- **PRF-00d** Given I am on any step after the first, when I tap Back, then I see my earlier answers and can change them.
- **PRF-00e** The summary shows my daily calorie target, protein, fat and carbs, the estimated goal date, my weekly loss and my training days. Any flag from the rules (floor applied, `LOW_CARB`, `SHIFT_LIMITED`) is shown in plain words.
- **PRF-00f** Given the summary, when I tap Create my plan, then the goal is saved, the questionnaire is complete, and I land on Today.
- **PRF-00g** Given the questionnaire is complete, every answer can be changed later in Profile (PRF-05).

**ONB-1 Rules run on the server.** Every step is validated by the Java domain rules on the server, and the web app only shows the errors it gets back (NFR-07, NFR-09). The web app may also check ranges as you type, for convenience.
**ONB-2 All errors at once.** A step with several wrong fields marks all of them together (VAL-6), each with its allowed range.
**ONB-3 Phone first.** Each step fits a 390 px wide phone without horizontal scroll, Next is reachable with the thumb, and number fields open the number keyboard.
**ONB-4 Both languages.** Every label, error and range message exists in English and Serbian (NFR-10), and numbers use the language's format, for example 82,5 kg in Serbian.

**PRF-01 Body data (step 1).**

- **PRF-01a** I enter sex, birth date, height (100 to 250 cm), current weight (35 to 300 kg) and activity level, then it is saved. Age is worked out from the birth date on the server's current date.
- **PRF-01b** Given a value outside its range, when I tap Next, then the field shows its allowed range and nothing is saved (VAL-2).
- **PRF-01c** Given I am under 18, when I tap Next, then I see that the app is for adults only, the questionnaire stops, and I can only log out or delete my account (VAL-1). Nothing is saved, so the next login starts again at step 1.
- **PRF-01d** Given a BMI under 18.5, when I tap Next, then I see that a weight-loss plan is not offered at my weight, and the questionnaire stops in the same way (VAL-3).
- **PRF-01e** Each activity level has a one-line example in both languages, for example "Light: desk job, walking 30 to 60 minutes a day". **\[ASSUMPTION\]**

**PRF-02 Goal and pace (step 2).**

- **PRF-02a** I enter a goal weight below my current weight and pick a pace of 0.5%, 0.75% or 1.0% of body weight per week (0.5% is preselected), and I see the daily calorie target and estimated goal date update as I choose.
- **PRF-02b** Given a goal weight that gives a BMI under 18.5, when I tap Next, then I see the lowest goal I can pick and must pick a higher one (VAL-5).
- **PRF-02c** Given a goal at or above my current weight, when I tap Next, then I see that the goal must be below my current weight (VAL-9).
- **PRF-02d** Given a pace whose target falls below the safety floor, then the target is raised to the floor, the goal date is worked out again, and a note says the floor was applied (CAL-4).
- **PRF-02e** The goal weight is required in v1, because the app is for weight loss. **\[ASSUMPTION\]**

**PRF-03 Training (step 3).**

- **PRF-03a** I choose 2 to 6 training days per week, a session length of 30 to 120 minutes (45, 60, 75 and 90 offered as quick choices), and my experience (beginner, intermediate or advanced). **\[ASSUMPTION: advanced is added because the rules spec SPL-1 has it; the product spec lists only beginner and intermediate\]**
- **PRF-03b** I tick the equipment my gym has: barbell, dumbbells, bench, cable machine, weight machines, pull-up bar. All are ticked by default. The gym plan uses this in milestone 4.

**PRF-04 Food (step 4).**

- **PRF-04a** I choose a diet type: omnivore (default) or vegetarian.
- **PRF-04b** I tick any allergies: lactose, gluten, eggs, nuts, fish, shellfish, soy, sesame. None are ticked by default.
- **PRF-04c** I tick disliked food groups from a fixed list: fish, seafood, red meat, pork, poultry, offal, mushrooms, dairy, eggs, legumes. **\[ASSUMPTION: list to be matched to the catalogue groups in milestone 6\]**
- **PRF-04d** I choose 3, 4 or 5 meals a day (4 preselected, MAC-6) and a carb style, balanced (default) or low carb (MAC-8).
- **PRF-04e** Given I pick vegetarian, then the meat, pork, poultry and offal groups are shown as not needed, since vegetarian already leaves them out.

**PRF-06 Health and disclaimer (step 5).** New story for the safety step that PRF-00 lists. **\[ASSUMPTION\]**

- **PRF-06a** I am asked whether I am pregnant or breastfeeding, have been diagnosed with an eating disorder, or have kidney disease. Given any is ticked, when I tap Next, then I see that I should get a plan from a doctor or dietitian, and the questionnaire stops as in PRF-01c (VAL-4).
- **PRF-06b** The step shows the disclaimer below, in my language. I must tick "I have read and accept this" before Next works (NFR-07). The date, time and version of the text I accepted are saved with my account.
- **PRF-06c** The same disclaimer is linked from the sign-up screen ("By creating an account you accept the disclaimer") and from Profile, so it can be read at any time.
- **PRF-06d** When the disclaimer text changes, its version goes up, and on the next login every user must accept the new version before using the app.

**Disclaimer text, version 1** (Petar, 29 Nov 2026). Petar's wish: users take part of their own free will, the makers are not experts, and they are not responsible for the results. Not reviewed by a lawyer.

> **Please read before you start**
>
> PFT App is a free hobby project made by private individuals. We are not doctors, dietitians, or certified personal trainers, and nothing in this app is medical, nutritional, or professional advice.
>
> The calorie targets, macros, meal suggestions, and training plans are general estimates from published formulas. They are not made for your personal health situation and may be wrong for you.
>
> Talk to a doctor before you start a new diet or training plan, especially if you have a health condition, take medication, or have had an injury. Stop exercising and get medical help if you feel pain, dizziness, chest pain, or shortness of breath.
>
> You use this app of your own free will and at your own risk. You are responsible for your own decisions about food, training, and health. To the extent the law allows, the makers of PFT App are not liable for any injury, health problem, loss, or result, or lack of result, that comes from using the app.
>
> The app is offered "as is", without any guarantee that it is correct, complete, or always available.

> **Pročitajte pre početka**
>
> PFT App je besplatan hobi projekat koji su napravila privatna lica. Nismo lekari, nutricionisti niti sertifikovani lični treneri, i ništa u ovoj aplikaciji nije medicinski, nutricionistički niti stručni savet.
>
> Kalorijski ciljevi, makronutrijenti, predlozi obroka i planovi treninga su opšte procene zasnovane na objavljenim formulama. Nisu prilagođeni vašem zdravstvenom stanju i mogu biti pogrešni za vas.
>
> Posavetujte se sa lekarom pre nego što počnete novu ishranu ili trening, naročito ako imate zdravstveni problem, pijete lekove ili ste imali povredu. Prekinite vežbanje i potražite lekarsku pomoć ako osetite bol, vrtoglavicu, bol u grudima ili nedostatak vazduha.
>
> Aplikaciju koristite svojom voljom i na sopstveni rizik. Sami ste odgovorni za svoje odluke o ishrani, treningu i zdravlju. U meri u kojoj to zakon dozvoljava, autori PFT App ne odgovaraju za povrede, zdravstvene probleme, gubitke, rezultate ili izostanak rezultata nastale korišćenjem aplikacije.
>
> Aplikacija se nudi „takva kakva jeste", bez garancije da je tačna, potpuna ili uvek dostupna.

A disclaimer lowers the risk but cannot remove every liability; for example, Serbian law, like EU law, does not let anyone exclude liability for harm caused on purpose or by gross negligence. Before the app is monetised or opened to the public, a lawyer should review this text together with the privacy notice (NFR-05). **\[ASSUMPTION\]**

**PRF-05 Edit profile.**

- **PRF-05a** Given onboarding is complete, the Profile screen shows every answer grouped like the questionnaire steps, and I can change any group and save it. *(Replaced on 23 Dec 2026 by ORG-5, every group of answers has its own page: [redesign.md](redesign.md).)*
- **PRF-05b** Given I change weight, activity level, goal, pace, meals or carb style, when I save, then the calorie target and macros are worked out again and the new values are shown. The goal date is worked out again from the new weight.
- **PRF-05c** The same server checks as the questionnaire apply. A change that would stop the questionnaire (for example a new goal under BMI 18.5) is refused with the same message and nothing is saved.
- **PRF-05d** The Profile screen also has the language and theme switches, Log out (ACC-02e) and Delete account (ACC-03). *(Replaced on 23 Dec 2026 by ORG-5, three lists of rows: [redesign.md](redesign.md).)*

## Data and migrations

- **DAT-1** Flyway creates the tables in the first migration: `user_account`, `refresh_token`, `login_attempt` and `profile`. `profile` holds every answer, with a step's columns empty until it is answered, and a `plan_date` set by Create my plan and moved by each profile edit. Targets are worked out from the answers and the plan date when asked, so no `goal` table is needed yet; it comes with weigh-ins in milestone 5. **\[ASSUMPTION\]**
- **DAT-2** Deleting a user deletes their rows in every table (cascade), checked by a test that counts rows before and after (ACC-03a).
- **DAT-3** The API integration tests run against a real PostgreSQL (Testcontainers), and so do the migrations.

## End-to-end check

- **E2E-1** Playwright signs up a new user, finishes all six steps, sees the summary numbers for CAL-A (180 cm, 95 kg, male) and lands on Today. It runs at 390 px and at 1280 px wide, in CI, against the API and a PostgreSQL service container. **\[ASSUMPTION: CI gets a third job for this\]**
- **E2E-2** The same journey, interrupted after step 3 and continued after a new login, lands on step 4 with steps 1 to 3 kept.

## Decisions for Petar

Petar approved these five points on 29 Nov 2026 and added the disclaimer (PRF-06b to PRF-06d). The other assumptions above are technical defaults.

1. No email confirmation and no "forgot password" in v1 (ACC-01g). Without "forgot password", a friend who forgets their password needs you to reset it in the database. Adding it needs an email service, which could come in milestone 8.
2. Disliked single foods and exceptions arrive in milestone 6 with the food catalogue (see "What milestone 3 does not do yet").
3. Goal weight is required (PRF-02e).
4. Experience includes "advanced" (PRF-03a).
5. A user under 18, with BMI under 18.5, or with a condition from PRF-06a is stopped with a message and gets no plan.
