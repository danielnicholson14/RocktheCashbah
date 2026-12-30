# CashBoard

A simple household money site: safety net, where money goes, upcoming bills, transactions and long-term goals. It is a static site. The data lives in a private Google Sheet, reached through an Apps Script link and a sync key.

**No money data, names, account details, links or keys belong in this repository.** A GitHub Pages site is public even when its repository is private.

## Set up

1. **Make the sheet.** Create a blank Google Sheet, then open Extensions > Apps Script. Replace the sample code with `apps-script/Code.gs` and save.
2. **Run `setup`.** Pick `setup` in the toolbar, press Run and approve access. The sync key appears in the execution log. Copy it.
3. **Deploy.** Deploy > New deployment > Web app. Execute as: **Me**. Who has access: **Anyone**. Copy the link ending in `/exec`.
4. **Turn on the site.** In this repository, Settings > Pages > Deploy from a branch > `main`, `/ (root)`. Pages on a private repository needs a paid GitHub plan. On a free plan the repository must be public.
5. **Connect.** Open the site, paste the link and key, then choose your backup file. On other devices, paste a setup code from Update > Copy setup code. On a phone, use Add to Home Screen.

Anyone holding both the link and the key can read and change everything. If the key leaks, run `newKey` in Apps Script and reconnect your devices. The key is saved in the browser, where other sites on the same `github.io` address can read it, so only host pages you trust there.

## Regular use

- Weekly: download CSV, QFX or OFX from each bank and add the files on **Update**. Overlapping dates are skipped.
- Month-end: enter balances on **Update**. Every forecast uses the latest check-in.

## Changing the code

- `app.js` views (including the Afford what-if tab) and import, `store.js` sheet connection, `rules.js` generic categories, `apps-script/Code.gs` backend.
- After a change, raise `VERSION` in `sw.js` and `APP_VERSION` in `app.js`. After changing `Code.gs`, use Deploy > Manage deployments > Edit > New version, which keeps the same link.
- Backend test: `node tests/backend.test.js`.
