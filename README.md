# START

This repository contains two separate implementations:

- **Mobile and installable web app:** Android-first Expo application in [`mobile/`](mobile/README.md). It covers planning, points, spending and budgets, savings goals, ideas, trophies, the Ask START guide, and backup and restore. The web/PWA build reuses the same screens and local-first data rules.
- **Legacy browser app:** the standalone `index.html` application described below. Its data is stored in that browser and is not shared with the mobile app.

## Mobile development

See [`mobile/README.md`](mobile/README.md) for setup and build commands. The web deployment and storage model are documented in [`mobile/docs/DEPLOYMENT.md`](mobile/docs/DEPLOYMENT.md), [`mobile/docs/PWA_ARCHITECTURE.md`](mobile/docs/PWA_ARCHITECTURE.md), [`mobile/docs/DATA_STORAGE.md`](mobile/docs/DATA_STORAGE.md), and [`mobile/docs/BACKUP_AND_RESTORE.md`](mobile/docs/BACKUP_AND_RESTORE.md). The web export, type check, tests, and iPhone install/offline behavior need deployment/device verification before release.

### Build the web app

```sh
cd mobile
npm ci
npm run build:web
```

The Cloudflare Workers static asset output is `mobile/dist`. The repository does not include the existing Worker configuration; deployment details are in [`mobile/docs/DEPLOYMENT.md`](mobile/docs/DEPLOYMENT.md).

---

## Legacy browser app

START is a phone-sized daily planner and personal budget tracker. Completing tasks earns points, and each point is treated as ₱1. Budget tracking is separate from points; choose which spending categories also reduce your points.

## Run it

Open `index.html` in a modern browser. There is no build step. Tasks, the points ledger, monthly and category budgets, spending, idea photos, rewards, and avatar are stored in that browser's local storage.

## How it works

- Add priority and regular tasks for each day. Set each task's point value when you create or edit it.
- Add a task directly from the Summary screen, or from the Activities sheet. Add an optional description to keep the next step clear.
- Completing a task adds its points once to your available balance. Points stay yours if you later uncheck or remove the task. A logged purchase or social-media session reduces points only when its category is configured to do so.
- Use the **Spending** page to log wants, needs or dependent expenses, and other purchases. Record the payment method and date/time; the calendar filters spending by day. Social timer charges are tracked separately from this purchase list.
- Set a monthly budget and per-category limits on **Budget**. Budget totals are independent of task points. Configure each category to decide whether new spending there also reduces points.
- Start the social-media timer from **Plan** before scrolling. It tracks the selected rate for each full minute; the Social media category setting in Budget controls whether those charges reduce points.
- Save ideas and attach a photo in Idea Garden. Each of the first three ideas saved each day earns 5 points; later ideas are still saved without an extra daily bonus.
- Open **Manage goals** from Plan to save multiple wants with descriptions and prices. Feature the one you care about most; Plan keeps its progress in view. Mark it as purchased when you spend the points; the purchase is logged as a want.
- Tap the star tile on Plan to view trophy ranks. Trophies unlock from lifetime points earned and stay unlocked after spending. Ranks include Bronze, Silver, Gold, Diamond, Epic, and Mythic.
- Tap **Ask START** for an app-only guide that can answer questions about your plan, points, ideas, budget, goals, and trophies. It can also add a task when you say “add task: …”. This version uses local rules and your saved app data; it is not connected to a generative AI service.
- Use the bottom navigation to move between full **Plan**, **Budget**, **Spending**, and **Ideas** pages. Open trophies from the star tile on Plan. Tap the points card for history. Close detail sheets with the × button.

The social-media timer tracks sessions started in START only. A browser app cannot detect which other apps are open or import bank and e-wallet transactions. Keep the app open while using the timer and stop the session when you finish. Data is local to the browser and is not synced between devices.
# START
