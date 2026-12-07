# Brandidos extension (separate from the app repo)

Main website: https://brandidos.me

Load: chrome://extensions -> Developer mode -> Load unpacked -> this folder.

- Staff tab is hidden in the store build. Unlock it once in the popup console: chrome.storage.local.set({staff:true}).
- Staff tab: paste the automation token (Console -> Campaign settings -> Automation). Stored only in this browser.
- My site tab (public): needs `POST /extension/site` and `GET /extension/site/{id}` on brandidos.me
  (not built yet: throttled, honeypot/reCAPTCHA, email confirmation before the site goes live, reuses BuildLeadSite).
- Never put the staff token in anything you publish to the Chrome Web Store.
