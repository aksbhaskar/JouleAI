---
name: verify
description: Check a change to the waitlist page or its Apps Script backend by using the real page in a browser. Run before calling any change to index.html or google-apps-script.js done.
---

# Verify a change

**Never submit the form against the live `ENDPOINT`.** It writes a row to the real waitlist
and emails the owner. `drive.js` answers that address itself; do the same in any script you write.

## 1. Run the walk (about 10 seconds)

```sh
node .claude/skills/verify/drive.js <screenshot-dir>
```

It serves the repo, opens it in Chromium, joins the waitlist, answers the survey and passes each
request to the real `google-apps-script.js` running against a fake sheet. It also fails the endpoint
once at signup and once at the survey, then retries. Exit code 1 means a check failed.

It needs Playwright with Chromium. If `require("playwright")` fails, install it outside this repo
and set `NODE_PATH` to that `node_modules`; the site itself has no dependencies.

## 2. Look at the four screenshots

Open the desktop and mobile shots of the home page and survey. Compare them with shots of the default
branch when the change touches markup or styles. Copy stays lowercase except "joule AI".

## 3. Use the part you changed, and try to break it

To click around by hand, run `python3 -m http.server 8000` and open http://localhost:8000. The form is
live there, so stop before "join waitlist" unless requests to script.google.com are blocked.

Pick what fits the change:

- a double click, or a key press during the 200 ms slide between questions
- keyboard only: tab, space, enter, letter keys, left arrow
- a click or key during the 2 second launch curtain, which should only close it
- reduced motion, a 320px wide window, a very long "other" answer, quotes and `<` in it
- back, change an answer, forward again, then read the saved row
- storage blocked, or an odd `?ref=` value

If the change adds behaviour, add a check for it to `drive.js`, then break the code on purpose once
to see that check fail.

## 4. Report

Say what you ran, what you saw and what you did not check. The walk cannot prove the live Google side:
the sheet, the email and the deployed script version. Script changes only go live when the owner
deploys a new version in Apps Script.
