# Web deployment

## Cloudflare Pages settings

Connect the repository to a Cloudflare Pages project and configure:

| Setting | Value |
| --- | --- |
| Production branch | `main` (or the chosen release branch) |
| Root directory | `mobile` |
| Build command | `npm ci && npm run build:web` |
| Build output directory | `dist` |
| Node.js version | `24` |

Set these values in the existing Cloudflare Pages project settings. `public/_headers` is copied to `dist/_headers` by Expo and enables the cross-origin isolation required by web SQLite. This app exports as a single-page client app because task, expense, goal, and idea IDs are created locally after build time. Cloudflare Pages serves the root `index.html` for unmatched paths when there is no root `404.html`, allowing Expo Router to reopen those records directly. Don't add a top-level `404.html` unless its effect on that route fallback is changed deliberately. No Wrangler project file is included, so this repository does not name or target a separate Cloudflare project.

## Local production build

```sh
cd mobile
npm ci
npm run typecheck
npm test -- --runInBand
npm run build:web
npx expo serve
```

Check that the build output contains `manifest.json`, `sw.js`, icons, `_headers`, route HTML, local fonts and the SQLite `.wasm` asset. For Pages, confirm the deployed responses include both COOP/COEP headers and serve `.wasm` as `application/wasm`. Then use `docs/IPHONE_TESTING.md` on an HTTPS deployment.

## Release safety

The owner reports the GitHub repository is connected to an existing Cloudflare Pages project. No deployment has been verified from this workspace yet. A Pages deployment must be reviewed against an actual iPhone install and recovery test before it is described as production verified.
