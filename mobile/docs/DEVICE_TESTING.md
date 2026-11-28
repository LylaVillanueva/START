# Device testing protocol

How to run START on an iPhone with Expo Go (free, no Apple Developer account) is in `IPHONE_TESTING.md`. In short:

```bash
cd mobile
npm install
npx expo start --go --clear
```

Scan the QR code with the iPhone Camera.

Record every result in the tables below. Write "not tested" rather than leaving a cell empty, and keep notes on what actually happened.

## 1. Device and settings record

| Field | Value |
|---|---|
| Phone model and iOS version | |
| Expo Go version | |
| Date, tester | |
| Text size (Settings › Display & Brightness › Text Size, or Accessibility › Larger Text) | |
| Bold Text, Reduce Motion, VoiceOver | |

Test at least once with the default settings, and once with **Larger Text at the largest non-accessibility size**, **Bold Text** and **Reduce Motion** turned on.

## 2. Open issues to confirm on the phone

| ID | Check | Pass? |
|---|---|---|
| UX-20 | On a small phone (iPhone SE or mini), "Ask START" in the tab bar fits without "…" | |
| UX-21 | After saving a purchase, then opening Ask START, does the toast cover the message bar? Can you still type? | |
| UX-22 | In New task, Log a purchase, Budget and Goal, with the keyboard open: are the Save button and the focused field both visible? | |
| UX-05 | With large text, Spending opens on **List by day**, and the amounts are readable | |
| UX-04 | With VoiceOver on, save a purchase. The "Saved" toast is read out, and you can reach its "Calendar" button. | |

### Responsive round checks

| ID | Check | Pass? |
|---|---|---|
| UX-20 | On a compact phone (iPhone SE / mini), the tab reads "Ask"; VoiceOver says "Ask START" | |
| UX-21 | Save a purchase, open Ask START within 3 s: the toast sits above the message bar | |
| UX-22 / RD-11 | New task, Log a purchase (both are modal sheets), Budget, Goal detail and the idea editor, keyboard open: is the focused field visible and Save fully above the keyboard? Can you drag down to dismiss the keyboard? | |
| RD-02 | Settings › Display › Text Size, three steps above default: task rewards sit under titles; nothing is clipped | |
| RD-03 / RD-04 | Same text size: Money figures show as a list; the points balance isn't shrunk or cut off | |
| RD-05 | Same text size: Spending opens as a list. In the calendar, days show dots, and VoiceOver reads "N purchases, total spending ₱…" | |
| RD-09 | Largest accessibility text size: trophies show one per row | |
| RD-13 | Restore a backup made on another phone, if available: ideas whose photo is missing say "Photo not found on this phone" | |
| iPad (optional) | In portrait, content sits in a centred column (mini, Air) or two columns (12.9"). Nothing stretches edge to edge. | |

### Pocket Companion checks

| Check | Pass? |
|---|---|
| Starty looks crisp, not blurry, on the phone's screen (Plan, Money, Ideas, You and Ask headers) | |
| Starty reads as the same character in every pose (header, empty states, Ask replies, trophy celebration) | |
| The scene band never covers text or buttons. Plan's first task is visible after one short scroll on your phone. | |
| VoiceOver never reads anything for the artwork; it reads title → subtitle (including Starty's line) | |
| Text size at the largest accessibility setting: the scene band disappears and a small portrait sits by the title | |
| Reduce Motion on: no fade when Starty's pose changes | |
| Money: Starty's line matches the numbers shown below it | |
| Ask START: the big scene shows before the first question, then shrinks to a portrait | |
| Leave START unopened for 3+ days, then open Plan: "Welcome back. Ready for a fresh start?" | |
| Tab icons (wallet, star, explorer head) are recognisable at their size, with labels | |

### Widths to cover

Phones: 320 (SE 1st gen), 375 (SE 2nd/3rd gen, mini), 390–393 (13–16), 414–430 (Plus / Pro Max). Tablets, optional: 744–834 (iPad mini / Air portrait), 1024 (iPad Pro 12.9" portrait). Record the model next to each result.

## 3. Platform checks (iPhone, Expo Go)

| Area | What to do | Expected | Pass? |
|---|---|---|---|
| Safe areas | Open every tab and the stack screens | Nothing under the notch, Dynamic Island or home indicator | |
| Bottom tabs | Tap each tab | Opens in one tap; current tab is clear | |
| Back navigation | Swipe from the left edge on Task, Purchase, Goal and Idea | Goes back. With unsaved changes, asks "Discard changes?" | |
| Keyboard | Fill each form | Save stays reachable. Tapping outside doesn't lose input. | |
| Date sheet | New task → Pick a date | Sheet slides up. Cancel and Choose work. Days are easy to hit. | |
| Photo / camera | Ideas → Add notes or a photo → Camera, then Photo | Permission prompt has a clear reason. Denying it shows a helpful message. | |
| Haptics | Complete a task; turn Vibration off in You; complete another | Buzz first, then none | |
| Reduce Motion | Turn it on; complete a task; open the trophy modal | No slide or zoom animations | |
| VoiceOver | Plan: swipe through the whole screen | Order: header → week → progress → Up next → tasks → timer. Every control is named. | |
| Dynamic Type | Largest non-accessibility size | No overlapping or clipped essential text; buttons are still tappable | |
| Backup | You → Backup & restore → Save, then Choose backup file → Cancel | File saved to the chosen folder. Cancel shows no error. | |
| Offline | Airplane mode on; add a task, a purchase and an idea | Everything works | |

## 4. Task-based usability session (for each participant)

Use 5 or more participants if possible. Don't help unless they're stuck for 60 s; record that as "assisted".

Start each task from the Plan tab. Time it from the instruction until done.

| # | Task said to participant | Target | Time | Completed? (yes / assisted / no) | Errors and observations |
|---|---|---|---|---|---|
| T1 | "What should you do next today?" | ≤ 5 s | | | |
| T2 | "Add a task: buy printer ink." | ≤ 15 s | | | |
| T3 | "You bought lunch for ₱120 with GCash. Record it." | ≤ 20 s | | | |
| T4 | "How much can you still spend this month?" | ≤ 5 s on Money | | | |
| T5 | "Did that lunch reduce your points? By how much?" | Correct answer | | | |
| T6 | "Is the points number real money?" | Answers "no" | | | |
| T7 | "Save the idea: start a plant journal." | ≤ 15 s | | | |
| T8 | "Start the social media timer, then stop it." | 1 tap each | | | |
| T9 | "Undo finishing a task." | Completed | | | |
| T10 | "Find what you spent last Tuesday." | Completed | | | |

After each task, ask: "How easy was that?" on a scale of 1 (very hard) to 5 (very easy), and "How confident are you it worked?" on the same scale.

After the session:
- Run the standard **System Usability Scale** (10 items).
- Ask: "What was confusing?" and "What would you change?"

Write the results into `USABILITY_EVALUATION.md`:
- participant count
- assistance given
- completion rate
- mean times and ratings
- the SUS score.

Don't summarise them as meeting the targets unless they actually do.
