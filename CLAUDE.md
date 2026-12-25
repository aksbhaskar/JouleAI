# Working on this repo

## Commits

- Make one commit per logical change, however small: a copy tweak, a colour change
  and a new survey question are three commits, not one.
- Never make empty, no-op or padding commits just to raise the commit count.
- Author every commit as Akshat Bhaskar <bhaskarakshat22@gmail.com>. Commit messages
  carry no co-author lines, session links or tool names.
- Push after each commit (or each small batch of commits) so Vercel redeploys.

## Site

- Plain static HTML, no build step. `index.html` holds the page, styles and the
  survey's `QUESTIONS` list; `google-apps-script.js` is the waitlist backend.
- All copy is lowercase except the name "joule AI".

## Checks

- Run `/verify` before calling a change done, and say what was not checked.
- Read `docs/PRODUCT.md`, `docs/DESIGN.md` and `docs/SECURITY.md` before changing what the page says, how it looks or what it stores.
