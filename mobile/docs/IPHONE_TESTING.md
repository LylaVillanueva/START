# iPhone PWA testing

This checklist is for an HTTPS Cloudflare Pages preview or production URL. Simulator screenshots alone do not verify iOS installation or offline storage.

1. Open the URL in Safari, finish onboarding and add representative tasks, points, a budget, purchase, goal, idea with photo, and profile picture.
2. In You, verify storage usage and persistence status. Save a backup to Files. Check the downloaded JSON contains the expected rows and photo keys.
3. Use Safari Share → **Add to Home Screen**, name it START, and open the new icon. Confirm standalone display, safe areas, and navigation.
4. Load every route once while online. Then enable Airplane Mode, force quit, relaunch the installed app and open Plan, Money, Ideas, Ask START, You and the spending calendar. Verify task edits, the timer, and a purchase still work offline.
5. Restore a copy in a test profile and verify record counts and photos. Import that same backup into the native app if available. Confirm original task, expense, goal, idea, category, point-ledger and trophy IDs survive.
6. Publish a later preview build. Confirm START shows an update action, do not tap it while editing, then tap it when ready and verify all saved records remain.
7. Test normal Safari and installed mode separately. Also test VoiceOver, Dynamic Type, keyboard behavior, reduced motion, poor storage, Safari private mode failure messaging, and a narrow iPhone viewport.

**Not yet device verified:** no HTTPS Pages URL, iPhone/Safari run, Add to Home Screen test, offline relaunch, physical keyboard/VoiceOver review, cross-platform restore, or deployed-header check has been completed in this workspace.
