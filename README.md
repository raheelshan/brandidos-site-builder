# Brandidos extension (separate from the app repo)

Load: chrome://extensions -> Developer mode -> Load unpacked -> this folder.

- Staff tab: paste the automation token (Console -> Campaign settings -> Automation). Stored only in this browser.
- My site tab (public): needs `POST /api/lead-sites/self` and `GET /api/lead-sites/self/{id}` on brandidos.me
  (not built yet: throttled, honeypot/reCAPTCHA, email confirmation before the site goes live, reuses BuildLeadSite).
- Never put the staff token in anything you publish to the Chrome Web Store.
