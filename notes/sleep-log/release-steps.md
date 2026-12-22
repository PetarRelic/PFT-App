# Sleep log (M14): release steps

No new keys, settings or packages.

1. **Back up the database**, because this adds migration V9: GitHub > Actions > Database backup > Run workflow. Wait for green.
2. Commit the files in `delivery-files.txt` and this folder with `commit-message.txt`, and push to main. Render deploys after green CI, and V9 runs by itself.

## Try it on the phone

- Before noon, Today shows **Last night's sleep** above Morning weight. Enter 7,5, tap 4, Save. The card goes away.
- Save a morning weight, then open **Steps, waist and sleep**: the sleep is still there.
- After noon there is no card. Progress > Log has the same fields for today and the last 30 days.
- Log sleep for a day of last week: the weekly summary on Progress shows the average at once.
