# Product

What the repo shows today. If the site changes, change this too.

**What it is.** A one-page waitlist for joule AI, which is not out yet. The tagline is "less managing,
more doing". The site does not say what the product will do, so do not write as if it does.

**What a visitor can do**

1. Join the waitlist with an email address.
2. Answer 6 optional multiple-choice questions. Each can be skipped, and 5 allow a written answer.
3. Copy or share a personal invite link. The page promises 2 months free when someone joins through it.
4. Read a short faq, or email the contact address.

**What gets saved.** One row per signup (time, email, the inviter's code, the visitor's own code) and
one row per finished survey (time, email, answers), both in a Google Sheet. The survey is sent only at
the end, so leaving halfway saves no answers.

**Where words live more than once.** The faq is in `index.html` twice (the page and its structured
data) and again in `llms-full.txt`. `llms-full.txt` also lists the survey questions, and `llms.txt`
repeats the key facts. Change them together.
