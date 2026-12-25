# Security

How the site handles data today.

- **What is collected.** Email, invite codes and survey answers, kept in a Google Sheet and
  never in this repo. Do not commit exports, screenshots or logs that hold real signups.
- **The endpoint is public on purpose.** `ENDPOINT` in `index.html` is a Google Apps Script web app open
  to anyone, since a static page cannot keep a secret. Treat everything it receives as untrusted: the
  checks in the page help visitors, and only checks in `google-apps-script.js` protect the sheet.
- **Formula guard.** Values saved in rows are cut to 2,000 characters, and a leading `=`, `+`, `-` or `@`
  gets a `'` in front so the sheet does not run it. Anything new written to the sheet must go through
  `clean` too.
- **Bots.** A hidden form field stops simple bots in the page only.
- **In the browser.** `localStorage` holds the inviter's code until signup, and the visitor's own code
  under a key containing their email. There are no cookies, analytics or third-party scripts.
- **Page text.** Survey titles and options go into the page as raw HTML, so they must stay fixed text
  from `QUESTIONS`. What a visitor writes is only ever set as an input's value.
- **Going live.** Pushes to the production branch deploy the site through Vercel. The Apps Script is
  separate: a change here does nothing until it is pasted in and deployed as a new version.

Every file in this repo is public, and Vercel serves the repo root as the site.
