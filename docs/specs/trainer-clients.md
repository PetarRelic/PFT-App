# PFT App: Trainer and clients spec (COACH) v0.1

10 December 2026 · Petar. Markdown snapshot; the editable source is the Claude Doc https://claude.ai/artifact/H34JMPwLyvALP3Tu7UDmR5

## Summary

A trainer invites clients into PFT App; once a client accepts, the trainer sees that client's body data, eaten meals, done workouts and sleep, and leaves comments the client reads. The client gives explicit consent when accepting, picks what to share, and can end the link at any time. The sleep log that trainers asked about is built first, for every user, as its own milestone M14 ([sleep-log.md](sleep-log.md)).

- **Who it is for:** personal trainers in Serbia who coach a handful to a few dozen clients, in the gym or online, and want one place to watch food, training and recovery.
- **Business idea:** clients stay free. The trainer role becomes a paid monthly tier later, priced by number of clients. Until Petar decides to monetise, trainer mode is free with a client limit, and no payment code is built.
- **Scope of v0.1 (this spec):** trainer mode, invitations, consent and sharing, read-only client view, comments and a daily note, in-app notifications. The trainer does **not** edit the client's plan yet (kept for later).
- **Where it fits:** two milestones, M15 and M16, after M11. Changed by Petar on 21 Dec 2026: AI food logging takes M13, and the trainer feature comes after M9, M10 and M11. Changed again on 22 Dec 2026: the sleep log is built on its own now as M14, and everything about trainers moves to M15 and M16.

Story prefixes are new: **TRN** trainer mode, **INV** invitations, **SHR** consent and sharing, **CLV** client view, **CMT** comments and notes, **SLP** sleep, **NTF** notifications. Tests are named with these IDs, as in the product spec. Items marked **[ASSUMPTION]** are proposals for Petar to confirm.

## Research: what others do

The Morphosis app, which Petar used, already proved the core loop in Belgrade: client logs food, workouts, measurements and sleep; the trainer comments and writes a daily note. The big platforms add invitations, habit tracking and check-in forms, and all charge the trainer by number of clients. We take ideas only, not names, branding or design.

| App | Who pays, from | Client limit at entry price | Ideas worth taking |
| --- | --- | --- | --- |
| [Morphosis](https://apps.apple.com/rs/app/morphosis/id1511958489) (Belgrade, by CodeIT) | Free app, only for Morphosis gym clients | n/a, in-house tool | Nutrition journal; trainer comments on logged activities; **trainer daily note per client** (v1.2, 2020); **sleep quality rating** (v2.0, 2021); weight, body fat, waist, thigh with history; notifications for trainer comments; trainer enters workouts for online clients |
| [ABC Trainerize](https://trainerize.com/pricing) | Trainer, free plan, then about $9 to $25 a month for small plans | 1 coaching seat free; Pro tiers by 5 to 200 clients | Habit coaching; in-app messaging; client tags; consultation forms; nutrition as a paid add-on |
| [TrueCoach](https://www.truecoach.co/pricing) | Trainer, $26.34 a month | 5 active clients (Standard 20 for $57.99, Pro 50 for $136.99) | Client dashboard of compliance; messaging; habit and nutrition tracking; 14-day trial without a card |
| [Everfit](https://www.quickcoach.fit/everfit-pricing-2026.html) | Trainer, **free for up to 5 clients**, Pro from $19 a month for 5 | 5 clients free | Free starter tier to win trainers; metrics and progress photos; tasks and habits; inbox; food journal on Pro |
| [My PT Hub](https://www.capterra.com/compare/146651-155784/My-PT-Hub-vs-truecoach) | Trainer, free version, flat price that does not grow with clients | not stated | Client management, workout templates, custom exercises; reviewers complain about nutrition planning and extra fees |

**Ideas we take into this spec:**

1. The trainer invites the client, and the client's accept is the consent (all platforms; Petar's choice).
2. A **daily note** from the trainer, plus comments on a single meal, workout or sleep entry (Morphosis).
3. **Sleep**: hours and a 1 to 5 quality rating (Morphosis had a rating; hours make a trend useful).
4. A **client list with compliance at a glance**: days with food logged, workouts done against planned, average sleep, weight trend (TrueCoach, Everfit dashboards).
5. **Free starter tier for trainers** with a client limit, paid tiers by client count (Everfit model).
6. Notifications when a trainer comments (Morphosis).

**Not taken now:** payments inside the app, branded apps, video calls, group challenges, AI program builder. Trainer-entered workouts and plan editing are kept for later.

Prices are list prices in US dollars as shown on the linked pages on 10 December 2026; the Everfit figures come from a competitor's comparison page and are approximate.

## Roles and invitation flow

There are two roles on one account: every user is a **client** of their own plan, and any user can also turn on **trainer mode**. A trainer reaches a client's data only through an active link that the client accepted.

```
Trainer creates invite --(sends link by Viber or WhatsApp)--> Pending invite (7 days, single use)
Pending invite --(client accepts, consent stored)--> Link active (client can change sharing)
Pending invite --(declined, cancelled or 7 days passed)--> Invite closed (no data shared)
Link active --(ended by client, trainer or account deletion)--> Link ended (trainer loses access at once)
Link ended --(trainer may invite the client again)--> Trainer creates invite
```

The client's accept is the consent moment; ending the link stops access at once, and a new invite is needed to start again.

## User stories and acceptance criteria

Each story has an ID, a priority and Given/When/Then criteria with letter suffixes; every criterion gets a test named with its ID, as in the product spec (NFR-08).

### Trainer mode (TRN)

**TRN-01 Turn on trainer mode (Must).** As a user, I want to switch on trainer mode in Profile so that I can coach clients with the same account.

- **TRN-01a** Given I am logged in, when I turn on trainer mode and enter a display name of 2 to 60 characters, then a **Clients** tab appears. My own plan and logs stay as they were.
- **TRN-01b** A trainer can also be the client of another trainer. A user can never be their own client.
- **TRN-01c** When I turn trainer mode off, after a confirm, all my client links end (SHR-05) and pending invites are cancelled. **[ASSUMPTION]**
- **TRN-01d** Active clients plus pending invites are limited per trainer by a server setting, default **10** while trainer mode is free (decision D4).

### Invitations (INV)

**INV-01 Invite a client (Must).** As a trainer, I want to create an invite link so that a client can join me.

- **INV-01a** When I create an invite, I get a link and an 8-character code, valid for **7 days** and usable once. I send it myself (Viber, WhatsApp, SMS); the app sends no email, so no paid mail service is needed. **[ASSUMPTION]**
- **INV-01b** I can give the invite a private label of up to 60 characters (for example the client's name). Only I see it.
- **INV-01c** I see my pending, accepted, declined and expired invites, and I can cancel a pending one.
- **INV-01d** Given my limit (TRN-01d) is reached, when I create an invite, then I get a clear message and no invite.
- **INV-01e** The server stores only a hash of the invite token, never the token itself.

**INV-02 Accept or decline an invite (Must).** As a client, I want to see who invites me and what they will see before I agree.

- **INV-02a** Given I open the link while logged out, then I log in or sign up (and finish onboarding if new) and come back to the invite.
- **INV-02b** The invite screen shows the trainer's display name, the categories that will be shared (SHR-01, all on by default, each with a switch), from which date (SHR-02), that the trainer can comment, and that I can stop at any time. It has **Accept** and **Decline**.
- **INV-02c** I enter the name my trainer will see (2 to 60 characters, empty by default). **[ASSUMPTION: accounts have no name today]**
- **INV-02d** When I accept, the link starts and a consent record is stored (SHR-04). When I decline, the trainer sees "declined" and gets no data.
- **INV-02e** Given I already have an active trainer, the screen says accepting ends that link; accepting ends it (one trainer at a time, decision D3).
- **INV-02f** An expired, cancelled or used invite shows "This invite is no longer valid". A trainer opening their own invite gets an error.

### Consent and sharing (SHR)

**SHR-01 Choose what I share (Must).** As a client, I want to choose what my trainer sees so that I stay in control of my health data.

- **SHR-01a** Categories: **Body** (weight, waist, steps, and profile basics: age, sex, height, goal, pace, calorie and protein targets), **Meals** (food entries, day totals against target, diet type, allergies, disliked foods), **Workouts** (training schedule, planned and logged workouts with sets, reps and kg), **Sleep** (SLP-01).
- **SHR-01b** I can change the switches any time in **Profile > My trainer**; a change applies to the trainer's next request.
- **SHR-01c** Onboarding health answers (conditions, injuries) are never shared in v0.1. **[ASSUMPTION]**

**SHR-02 History window (Must).** The trainer sees shared data from **30 days before** I accepted onward, so they start with a baseline (decision D5). The invite screen states the date.

**SHR-03 See when my trainer looked (Should).** As a client, I see "Last viewed by your trainer" with date and time in Profile > My trainer.

**SHR-04 Consent record (Must).** Each accept and each change of switches stores: client, trainer, categories, history start date, consent text version and time. It is part of the data export.

**SHR-05 End the link (Must).** As a client or a trainer, I want to end the link at any time, in one tap plus a confirm.

- **SHR-05a** After ending, every trainer request for that client's data returns not found, at once.
- **SHR-05b** Comments the trainer wrote stay visible to the client in their history; the trainer no longer sees them.
- **SHR-05c** The other side gets a notification (NTF-01). The trainer can invite the same client again later.
- **SHR-05d** Deleting a client account ends its link and deletes comments about that client. Deleting a trainer account ends all its links; its comments stay for clients, shown as "Former trainer". **[ASSUMPTION]**

### Client view for the trainer (CLV)

**CLV-01 Client list (Must).** As a trainer, I want all my clients on one screen so that I see who needs attention.

- **CLV-01a** Each row shows: client name, last day with any log, and for this week (Monday start): days with food logged out of 7, workouts done out of planned, average sleep hours, change in 7-day average weight against last week, and unread replies.
- **CLV-01b** Clients with no log for 3 or more days are listed first and marked. **[ASSUMPTION]**
- **CLV-01c** A value from a category the client does not share shows "Not shared", never an empty or zero value.

**CLV-02 Client day (Must).** As a trainer, I want to open a client and a day so that I see what they ate, how they trained and slept.

- **CLV-02a** A week strip picks the day, limited to the history window (SHR-02) and today.
- **CLV-02b** The day shows, read-only: meals eaten by meal slot with kcal and macros, day total against target; the planned and the logged workout with sets, reps and kg; sleep hours and quality; weight, waist and steps.

**CLV-03 Client progress (Must).** The trainer sees the client's weight trend with the 7-day average and goal line, weekly summaries and check-in answers, the same as the client's Progress screen (PROG-02, PROG-03, PROG-04).

**CLV-04 Read-only (Must).** A trainer cannot change a client's data, plan or targets. Every write request from a trainer to a client's data is refused.

### Comments and daily note (CMT)

**CMT-01 Comment on an entry (Must).** As a trainer, I want to comment on a day, a meal slot, a workout, a sleep entry or a weight entry so that feedback sits next to what it is about.

- **CMT-01a** A comment is plain text, 1 to 1,000 characters. Links are shown as text, not clickable. **[ASSUMPTION]**
- **CMT-01b** The client sees the comment on that entry and in a "From your trainer" card on Today until read.
- **CMT-01c** A trainer can edit or delete their own comment; an edited comment shows "edited".
- **CMT-01d** A trainer can comment only on dates inside the history window and only on shared categories.

**CMT-02 Client reply (Should).** As a client, I want to reply under a comment so that I can explain. Replies follow CMT-01a. There is no free chat in v0.1.

**CMT-03 Daily note (Must).** As a trainer, I want to write one note per client per day (for example "Tomorrow legs, eat the carbs at lunch") so that the client sees it at the top of Today. The note follows CMT-01a and CMT-01c.

**CMT-04 Abuse limits (Must).** At most 60 comments and notes per trainer per hour, and 60 replies per client per hour. **[ASSUMPTION]**

### Sleep (SLP), for every user

Built as M14. The full stories are in [sleep-log.md](sleep-log.md), which wins where the two differ.

**SLP-01 Log sleep (Must).** As a user, I want to log last night's sleep so that I and my trainer see how I recover.

- **SLP-01a** On the daily log form I can enter hours slept, 0 to 16 in steps of 0.25 h, and quality from 1 (very bad) to 5 (very good). Both are optional. The date is the day I woke up.
- **SLP-01b** Sleep follows the daily log rules (LOG-1): one entry per day, a second save replaces it, clearing removes it.

**SLP-02 Sleep on Today and Progress (Should).** Today shows a quick sleep card in the morning until sleep is logged. The weekly summary adds "Sleep: 7.1 h a night, quality 3.8 (6 of 7 nights)". The app gives no sleep advice in v0.1.

### Notifications (NTF)

**NTF-01 In-app notifications (Must).** A bell with an unread count. The client is notified of a new comment or daily note; the trainer of a reply, an accepted or declined invite, and a client who ended the link. Opening marks it read.

**NTF-02 No email or push in v0.1 (Must).** Notifications live in the app only, so no paid service is needed. Push comes with the installable PWA and reminders from the backlog. **[ASSUMPTION]**

### End-to-end tests

- **E2E-23** Trainer creates an invite, a new user signs up through it, accepts, logs a meal; trainer sees the meal and comments; client sees the comment on Today.
- **E2E-24** Client turns off Meals sharing; trainer sees "Not shared". Client ends the link; trainer gets not found for that client.
- **E2E-25** User logs sleep; it shows in the weekly summary (M14).
- **E2E-29** A client's logged sleep shows on the trainer's day view.
- **E2E-26** Trainer at the client limit cannot create an invite.

## Data, API, security and privacy

All access rules live in the Java domain core (NFR-09); one policy decides whether a trainer may read a client's category on a date, and every trainer endpoint goes through it.

### Data (Flyway, after the v1.1 migrations V6 and V7)

| Migration | Table or change | Main columns |
| --- | --- | --- |
| V9 (M14) | `daily_log` gets sleep | `sleep_hours NUMERIC(4,2)` 0 to 16, `sleep_quality SMALLINT` 1 to 5; the row check allows a row with only sleep |
| V11 | `trainer_profile` | user, display name, enabled at |
| V11 | `coaching_invite` | id, trainer, token hash, label, created, expires, status (PENDING, ACCEPTED, DECLINED, CANCELLED, EXPIRED) |
| V11 | `coaching_link` | id, trainer, client, client name, started, ended, ended by, history start, share body, share meals, share workouts, share sleep, last viewed at; one active link per client |
| V11 | `consent_record` | link, categories, history start, consent text version, given at (one row per accept or change) |
| V11 | `coach_comment` | id, link, author, parent (for replies), kind (DAY, MEAL, WORKOUT, SLEEP, WEIGHT, NOTE), date, target, text, created, edited, read at |
| V11 | `notification` | user, kind, reference, created, read at |

Deleting a user cascades as in SHR-05d. Data export (M8) gains the user's links, consent records, comments written and received, and sleep; the existing export coverage test fails until they are included.

### API (all under the existing JWT login)

| Method and path | Who | Purpose |
| --- | --- | --- |
| `PUT /api/trainer`, `DELETE /api/trainer` | user | Turn trainer mode on or off (TRN-01) |
| `POST /api/trainer/invites`, `GET`, `DELETE /{id}` | trainer | Create, list, cancel invites (INV-01) |
| `GET /api/invites/{token}`, `POST .../accept`, `POST .../decline` | client | Show and answer an invite (INV-02) |
| `GET /api/me/trainer`, `PUT .../sharing`, `DELETE` | client | See link, change sharing, end link (SHR) |
| `GET /api/trainer/clients` | trainer | Client list (CLV-01) |
| `GET /api/trainer/clients/{linkId}/days/{date}`, `.../progress`, `.../profile` | trainer | Client day, progress, basics (CLV-02 to CLV-04) |
| `POST`, `PUT`, `DELETE /api/comments`; `GET /api/me/comments` | both | Comments, replies, daily notes (CMT) |
| `GET /api/notifications`, `POST .../read` | both | Bell (NTF-01) |

### Security

- A trainer request for a client, a category or a date outside the active link, the sharing switches or the history window returns **404**, so it does not reveal that the client exists. Every such case has a test. **[ASSUMPTION: 404 rather than 403]**
- The trainer's client view uses separate read endpoints; the client's own write endpoints never accept a trainer's token for someone else (CLV-04).
- Invite tokens: 128 random bits, stored hashed, single use, 7-day expiry, rate limit on the accept endpoint like login (M3).
- Comment text is stored and shown as plain text (no HTML), which prevents script injection.

### Privacy and consent

- Weight, meals, workouts and sleep are health data, a special category under Serbia's Law on Personal Data Protection (ZZPL, Sl. glasnik RS 87/2018), which follows GDPR Article 9. Sharing them with a trainer needs the client's **explicit consent** for a stated purpose, as easy to withdraw as to give, and the app must be able to prove it. INV-02b, SHR-04 and SHR-05 cover this. **[ASSUMPTION: to be checked by a lawyer before monetising, like the onboarding disclaimer]**
- Consent is never a condition for using the app: a client without a trainer keeps every feature.
- The privacy page gets a new section: what a trainer sees, on what basis, how to stop, and that the trainer is responsible for how they use what they see. Trainers accept short trainer terms when turning on trainer mode (TRN-01). **[ASSUMPTION]**
- Data stays in the existing Neon database in Frankfurt (EU).

## Pricing tier suggestion

Clients stay free; trainers pay by number of active clients, with a free starter tier so a trainer can try the app with real clients before paying. Prices follow the value to the trainer (Petar, 10 December 2026): a trainer in Belgrade charges a client 6,000 to 12,000 RSD a month, so three clients already bring in about 30,000 RSD, and €40 for 15 clients is a small share of that. It is also in line with the US platforms (TrueCoach $57.99 and Everfit $49 a month for 20 clients). Nothing is charged and no payment code is built until Petar decides to monetise.

| Tier | Price a month, per trainer, total **[ASSUMPTION]** | Active clients | What it adds |
| --- | --- | --- | --- |
| Client | Free | n/a | Everything the app does today, plus sleep, trainer comments and notes |
| Trainer Start | Free | 1 | Trainer mode, invites, client list, client view, comments, daily notes, for one client so a trainer can try it (1 rather than 3, so free accounts are not worth splitting a practice across) |
| Trainer Solo | €20 (about 2,350 RSD) | 5 | Same as Start, for a trainer starting out |
| Trainer | €40 (about 4,690 RSD) | 15 | Same as Start, more clients |
| Trainer Pro | €65 (about 7,600 RSD) | 30 | Same, plus features kept for later (plan editing, check-in forms, exports for the client) |
| Gym or studio | On request | More than 30, or several trainers | Shared client list for a gym such as Morphosis; later |

**Find a trainer (later, Petar 10 December 2026):** no payments between clients and trainers through the app and no commission. A client pays a one-time fee of about €10 to unlock "Find a trainer" and contact trainers; trainers get clients and so reach the higher tiers sooner. Browsing the list stays free; the fee unlocks sending requests (decided by Petar, 10 December 2026).

- **Until monetisation:** trainer mode is free for everyone, with the limit set by TRN-01d (default 10 clients), so Petar can test with friends who train others.
- **Why per client:** every platform researched charges this way, and it grows with the trainer's income.
- **Growth loop:** each invited client is a new user of the free app.
- **Payments later:** a payment provider is chosen when monetising; it needs a separate spec (tax, invoices, Serbian rules).

## Where it fits: Gate 2, M15 and M16

Order, changed by Petar on 21 Dec 2026: M12 food scanning (done), M13 AI food logging, M9 dinner helper, M10 rest timer and how-to, M11 kettlebell, then Gate 2 and the trainer milestones. Changed by Petar on 22 Dec 2026: M14 is the sleep log alone and is built before M11; the trainer milestones are M15 and M16. Food scanning and AI logging make meal logging faster, so trainers get fuller food diaries.

| Step | Contents | Done when |
| --- | --- | --- |
| Gate 2 | Decisions D1 to D8 answered; mock-ups of the invite screen, client list, client day and "From your trainer" card; draft privacy text and trainer terms | Petar approves mock-ups and decisions |
| M14 Sleep log (before M11) | SLP-01, SLP-02; migration V9; spec [sleep-log.md](sleep-log.md); E2E-25 | A user logs sleep and sees it in the weekly summary |
| M15 Trainer basics | TRN-01; INV-01, INV-02; SHR-01, SHR-02, SHR-04, SHR-05; CLV-01 to CLV-04; migration V11; export and privacy page update; E2E-24, E2E-26, E2E-29 | A trainer invites a client and sees their day; the client can stop it |
| M16 Comments and notifications | CMT-01 to CMT-04; NTF-01, NTF-02; SHR-03; E2E-23 | A trainer's comment reaches the client on Today |

Each milestone follows the usual flow: spec stories first, failing tests named with story IDs, then code, then Petar pushes and checks it live.

## Decisions for Petar

Petar accepted all eight recommendations on 10 December 2026; any of them can be revisited if building shows a problem.

| ID | Question | Options | Recommended |
| --- | --- | --- | --- |
| D1 | When to build it? | After M12 / before M11 | After M12: v1.1 is already approved and M12 gives trainers fuller food diaries |
| D2 | Trainer as a mode or a separate account type? | Mode on the same account / separate trainer accounts | Mode: a trainer also trains, and one login is simpler |
| D3 | How many trainers can a client have? | One at a time / several | One: simpler consent and no conflicting advice |
| D4 | Client limit while trainer mode is free? | 5 / 10 / none | 10: enough for a real test, keeps the free database small |
| D5 | How far back does the trainer see? | From accept day / 30 days before / all history | 30 days before: a baseline without exposing everything |
| D6 | How does the invite reach the client? | Link and code the trainer sends / email from the app | Link and code: free, and Viber or WhatsApp is how trainers in Serbia talk to clients |
| D7 | Can the client answer? | No / replies under comments / full chat | Replies under comments: two-way without building a chat |
| D8 | Who may turn on trainer mode? | Anyone / only trainers Petar approves | Anyone while free; approval later if abuse appears |

## Risks and kept for later

| Risk | Effect | Mitigation |
| --- | --- | --- |
| A trainer sees data the client did not mean to share | Loss of trust, legal exposure | Category switches, history window, one access policy with a 404 test per case, "last viewed" for the client |
| Consent wording not valid under ZZPL | Feature cannot launch commercially | Versioned consent text, consent records; lawyer review before monetising |
| Abuse of comments (spam, harassment) | Bad experience for clients | Rate limits (CMT-04), client can end the link in one tap |
| Free Neon storage grows with comments and notifications | Hits the free tier limit | Text only, no images; notifications older than 90 days deleted **[ASSUMPTION]** |
| Clients do not log, so trainers see little | Trainers leave | Client list highlights missing logs (CLV-01b); M12 scanning makes logging faster |

**Kept for later:** trainer edits the client's plan, targets or workouts (Morphosis did this for online clients); check-in forms; progress photos and body measurements (backlog); trainer-private notes; group programs and challenges; push and email notifications; payments; gym or studio accounts with several trainers; a "Find a trainer" marketplace where clients connect with remote trainers (Petar's idea, 10 December 2026; needs its own spec).

## Sources

Opened on 10 December 2026.

- [Morphosis on the App Store (Serbia)](https://apps.apple.com/rs/app/morphosis/id1511958489): features and version history
- [ABC Trainerize pricing](https://trainerize.com/pricing)
- [TrueCoach pricing](https://www.truecoach.co/pricing)
- [Everfit pricing 2026, QuickCoach comparison](https://www.quickcoach.fit/everfit-pricing-2026.html) (a competitor's page; approximate)
- [My PT Hub vs TrueCoach, Capterra](https://www.capterra.com/compare/146651-155784/My-PT-Hub-vs-truecoach)
- [TrueCoach vs Everfit, Capterra](https://www.capterra.com/compare/155784-202837/truecoach-vs-Everfit)
- PFT App product spec v1.0, progress spec (daily log, LOG-1) and v1.1 plan (M9 to M12, migrations V6 and V7)
