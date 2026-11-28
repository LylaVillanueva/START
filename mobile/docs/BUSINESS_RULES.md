# Business rules

## Points (unchanged from phase 1)

- 1 point equals ₱1 in START's motivational accounting. Points are virtual, not cash and not redeemable.
- A task's reward is set when it is created or edited, and is awarded when completion is recorded.
- A completed task cannot award twice. Reopening records a negative reversal. Completing again starts a new completion cycle.
- Editing the reward of a completed task records the difference as an adjustment.
- Deleting an actively completed task reverses its reward first. Ledger history is kept.
- **Available points** = the sum of all signed ledger entries (it may be negative).
- **Lifetime earned points** = task and idea rewards, adjustments and reversals. Spending never lowers it.
- Task order: incomplete first, then priority, then timed tasks by time, then creation order. *Up next* is the first incomplete task in that order.

## Rules added in the redesign phase

These rules were needed to make the new screens functional. Most follow the legacy browser app. Differences from the legacy app are marked **(changed)** and should be confirmed by the product owner.

### Purchases and budgets
- Purchases record real-money amounts in a category, with a payment method, date, optional time and an optional note.
- Each category has a default "also reduce points" setting (on by default). The default is copied onto each new purchase and can be switched off per purchase. When on, the purchase writes one `expense_deduction` of −amount.
- Editing the amount or the points switch reverses the previous deduction (`expense_deduction_reversal`) and applies a new one. Removing a purchase reverses its deduction.
- Monthly budgets and category limits are stored per calendar month. Spending counts every purchase in that month, whether or not it reduced points.
- Status: **on track** below 80% of the limit, **close** from 80% up to the limit, **over** above it. Next month can copy last month's budget and limits.
- **(changed)** Social timer charges are *not* counted as budget spending. The legacy app added them to a "Social media" category. In the mobile schema they are separate sessions, because they are not real-money purchases.

### Savings goals
- Points are **set aside** for a goal (`goal_allocations`). This earmarks part of the available balance and writes no ledger entry.
- **Free to use** = available − points set aside for active goals. You can set aside at most min(free, target − already set aside). You can take back at most what is set aside.
- **(changed)** "I got it" requires the goal to be fully funded. It writes one `goal_redemption` of −target and marks the goal reached. The legacy app logged the redemption as a "Want" purchase. Mobile instead offers a one-tap *Log it* link that prefills a budget-only purchase, so points are not deducted twice.
- The first active goal is featured automatically. Reaching or deleting the featured goal features the oldest remaining active goal. Deleting an active goal releases its set-aside points.
- Milestones at 25 / 50 / 75 / 100% are celebrated with a toast.

### Ideas
- The first three ideas saved on each local calendar day earn 5 points each (`idea_reward`, slots 1–3 in `daily_reward_claims`).
- **(changed)** Removing an idea that earned a bonus reverses that bonus (`idea_reversal`) and frees the day's slot. The legacy app did not reverse idea bonuses on removal.
- Photos are copied into START's private `idea-photos` folder and deleted when the idea or photo is removed.

### Social media timer
- Rates: 1, 2, 5 or 10 points per minute (default 1). Point deduction can be turned off in You, in which case time is tracked only.
- **(changed)** The charge is calculated once when the session stops: full minutes × the rate chosen at start, as one `social_deduction`. The legacy app charged minute by minute while open. The total is the same.
- Only one session can run at a time, and it survives the app being closed.

### Trophies
- Ranks unlock from lifetime earned points: The Beginner (0), The Starter (100), The Builder (500), The Achiever (1,000), The Momentum Maker (5,000) and The Unstoppable (10,000). These are the phase-1 seeded thresholds. The legacy app used different ranks.
- Unlocks are recorded in `earned_trophies` in the same transaction as the reward that caused them, and are never removed.

### Ask START
- Rule-based and local. It reads a snapshot of saved data and never invents figures. The only write it performs is "add task: …", which creates a 10-point task for today.

### Backup and restore
- A backup is one JSON file containing every table plus idea photos as base64. Restore checks the format and schema version, shows the record counts, asks for confirmation, writes a safety copy of the current data to START's private `backups` folder, then replaces everything in one transaction. If any row fails, nothing changes.
