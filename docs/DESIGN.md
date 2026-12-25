# Design

What `index.html` already does. Match it when adding to the page.

- **Voice.** All lowercase except "joule AI". Short, plain sentences.
- **Colour.** Dark only, no accent colour. Use the variables: `--bg` #0b0b0c, `--fg` #ecebe6,
  `--muted` #8a8984 for secondary text, `--line` #2a2a2c for rules and borders, `--card` #141415 for
  survey options. A selected option swaps to a light background with dark text.
- **Type.** Inter for everything, light (300) by default and 600 for the name. Instrument Serif for two
  things: the tagline in italic, and survey headings upright. Both are served from `assets/fonts/`.
- **Mark.** Three rounded squares, growing and brightening left to right.
- **Layout.** One column, 560px at most. The hero fills the first screen and the faq sits below it.
  Once the survey opens, the hero shrinks and the tagline goes. At 480px and below, options tighten and
  keyboard hints hide.
- **Controls.** Text buttons and underlined fields. The one filled button is the survey's next.
- **Motion.** One easing, `--ease`, for most movement. A 2 second launch curtain plays on each load and
  any click or key skips it. With reduced motion it is a 0.8 second fade.
- **Keyboard.** In the survey, letters pick options, enter moves on and the left arrow goes back.

Font files are cached for a year (`vercel.json`), so a changed font needs a new file name.
