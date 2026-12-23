# bismillah — design inspiration for the website

Show the app at work, at night. Every window across from her has the same cold light, and hers is the
one screen with words on it. The homepage stands on its own for visitors who never play the film.

Look at `moodboard.jpg` (the film in order) and `palette.jpg` first.

## The film

**Watch it first:** [the film (cut v35, 2:15)](public/media/film/cut-v35/film-av1.mp4), the copy the site
plays.

The film is made in the author's separate film project. When it is updated, the site's copy is encoded
again from its master (`scripts/media.sh`).

## The intention

The film is not an advertisement. It is a cause: **writing is thinking, and stopping to write is
stopping to think.** The editor is not sold. It is shown in use, by a mother, at night, for her son.

A visitor should leave feeling what the film leaves you with: a little stillness, a little resolve, and
a wish to write something themselves. The site should never shout, hurry or persuade with tricks.

## Two worlds

Everything in the film belongs to one of two worlds. Keep them apart on the site too.

|             | **The night**                        | **The page**                               |
| ----------- | ------------------------------------ | ------------------------------------------ |
| What it is  | The city, the screens, the machine   | Her writing, the editor, the notebook      |
| Light       | Dark, cool, many small lights        | Light, warm paper, one source              |
| Feeling     | Noise, pull, sameness                | Quiet, attention, one line at a time       |
| In the film | The tower, the tablet, the dark chat | The editor, the ink, "Bismillah" in pencil |

**In the film, the page is the light.** On the site everything is night, and the app's own charcoal
screen is the brightest calm surface on the page. There is one theme, dark (the author, 2026-12-21).

## The homepage

A visitor should understand what the app is within the first screen: the promise, and her page
readable on the laptop. Then one line from that page, alone. Then the app itself, large. Show a
feature by recording it, from the real app, with nothing drawn over it. Never crop a screen so that
a reader has to guess what it shows.

Privacy is told by what the pictures hold back: her back, her sleeve, her hand on the lid. The two
statements about it are plain and true. The desktop app saves ordinary files, so only the stick may
be called encrypted, and only in terms the stick's own header bears out (LUKS2, AES-256). Never write
"unbreakable", "forever" or "post-quantum cryptography" about what ships today.

End on the tower before dawn, with one window lit, the questions and the final line. Under it, one quiet row of links: the guide, the app’s privacy
page, the source code and contact (the author, 2026-12-22; it replaces “No footer”), and the fonts.

## Colour

See `palette.jpg` for the film's.

- **The page** `#060807`: the black the photographs are graded to, so that they have no edges.
- **The app** `#151515`: its own canvas, for screens and the install command.
- **Ink** `#E2E2DE`, secondary text `#A2A29B`, fine rules `#272A29`.
- **The caret** `#6FBF95`: the caret, the way in, active controls and the italic word “never”.
- **Her shawl** `#606C67` for the film's timeline and **dawn paper** `#AAB4A7` for its controls.
- Warm light belongs to the film and to the one window before dawn. Skin is the only other warmth.

No gradients, glows or neon. Light always comes from a real source: a lamp, a screen, a window.

## What belongs together

(The author, 2026-12-22: consider how elements relate, by gestalt principles.)

- **Nearness.** Three distances, tokens in `Base.astro`: `--copy-gap` between a heading and its text,
  `--group` between the parts of a section, `--space` between sections. Nothing stands closer to
  another section than to its own.
- **One edge.** Everything starts at the left page margin. What the words are about stands to the right,
  on the line `--split` sets, and ends at the right margin. The app’s screen may be wider. Only the hero
  is centred, on the laptop. The verse runs from margin to margin, because Arabic starts at the right
  one and Latin at the left.
- **Alike means the same.** Green is for the caret, for what can be pressed and what is chosen, and for “never”. A
  status, a number or a transliteration is never green. The two privacy promises look alike: a
  photograph across the window with the statement under it.
- **In groups.** The questions stand under three names, so that no list is longer than five.

## Type

- **Bismillah Duo**, the app’s build of iA Writer Duo, sets the name, headlines,
  questions and last line. Give the name a heavier weight than the headlines.
  Tighten the display type, let it balance across lines and use the real italic
  for “never”. Keep the app’s letterforms and its marks for transliteration.
- **Source Serif 4** sets the introduction, captions, explanations and answers, and also
  navigation and controls (2026-12-22, in place of the system’s sans, which was a different font
  on every computer). Keep optical sizing on: its small sizes are drawn sturdier, so controls
  need no second weight. Its italic sets asides, such as the names of the groups of questions.
  Abbreviations in it are small capitals with old-style figures (`Line.astro`). Set the film title in the same face at display size,
  with “writing is.” in italic.
- **Bismillah Mono** sets what someone types, including literal keys and the
  install command. Use it for filenames and step numbers too. Beside the
  serif it is set to the same height of letter (`font-size-adjust`).
- **Amiri** sets the Arabic in the live sample. Preserve the wording and every
  mark from the app capture. Use Arabic language and direction, normal spacing
  and enough leading for the marks. Switching between Duo and Source Serif
  changes only the transliteration and English. Keep the controls in place.
- The verse’s vowel marks are brighter than its letters, because its section is about them.
  `scripts/fonts.py` gives Amiri’s marks a colour layer, and `@font-palette-values` sets it.
- Headlines close up beside a comma, full stop or apostrophe: a fixed pitch leaves a hole there,
  so `scripts/fonts.py` adds the kerning. The sample of the app’s font keeps it off, as the app does.
- A headline’s first letter stands on the page’s edge (`data-lead` in `Base.astro`), and section
  headings are measured from capitals to baseline (`text-box`), so spaces are what the tokens say.
- The last line of the page names its fonts, each in itself.
- The name is always lowercase: **bismillah**, as on the film's end card. In running text it is set
  plain, like any other word: no bold, italics or capitals (only where it is the phrase is it
  _Bismillah_: the boy's notebook and the link preview).
- Size says what a line is. The question and the last line are the largest, the two promises about
  privacy under their photographs come next, and every section heading shares one size. The verse is
  larger than all of them, because its marks are what that section is about.
- Keep paragraphs short.
- Say in the hero where bismillah runs and whether it can be had yet (the author, 2026-12-22, after
  a comparison with bear.app).
- The tour stands still while the page scrolls through its six screens, half a window each (the author,
  2026-12-22). The names stand in a column beside the screen, joined by one line, and lead to a screen’s
  place in the scroll. Nothing else moves from screen to screen. In a window too narrow or too short to
  hold the tour, the screens follow one another under their names, with no list to press.
- Beside each of the tour’s screens, in the margin under the names, one sentence in small italics gives
  the reason for one small decision in the app (`why` in `copy.ts`; the author, 2026-12-22). In a narrow
  window it stands under the caption. One note to a screen, and it says why, not only what. Check it
  against the app and both recordings, wide and narrow. Never write that every detail is intended:
  the notes show it.

## Words

- The film's lines are fixed; reuse them exactly as they are:
  - How will we think?
  - Who remembers, when the page remembers for us?
  - Who attends, when the screen holds our eyes?
  - Who thinks, when the machine writes our words?
  - Prompting is not thinking, writing is.
  - I remember. I attend. I think.
  - These words are mine.
  - A thought I do not write is a thought I never had.
- The fixed lines live in the film and the writing shown on the laptop. The homepage sets one
  of them alone after the hero and closes with the film’s last words and a green caret.
- Each section gives a reason to use bismillah before it explains anything (the author, 2026-12-22:
  "this is just not why anyone would use bismillah"). The reasons: you do your own thinking, nobody
  else reads your drafts, your attention stays on the page, Arabic keeps every mark, and the stick
  makes a laptop that only writes. Where a file is saved is a detail that supports one of them.
- Short sentences. No marketing voice, no superlatives, no "revolutionary", no "AI-powered".
- Words must not read as machine-made (the author, 2026-10-31); [ia.net](https://ia.net/writer) is the
  model. The answer, often in a word or two, and only what the reader wants to know: technical detail
  stays in the README and PRIVACY.md (the author, 2026-10-31: "user doesn't bother"). Never the author's
  own equipment or anything else personal. Say no flatly, and let a dry line stand. Leave out lists of
  three, "it isn't X, it's Y", sentences built alike one after another, and reassurance nobody asked for.
- In what a visitor reads, bismillah is an **app**, never "the editor" (2026-10-29): a writer
  reads an editor as a person who changes their text, and the README calls it a writing app.
  "The editor" stays in the code and these notes.

## Quotes

Muslim writers on writing (the author, 2026-12-23), each found in a named book. The English is
ours, and the Arabic is vowelled by us. A quote that can't be confirmed in a printed edition
comes off the page.

| In `copy.ts` | Whose words | Found in |
|---|---|---|
| `heart` | ʿĀmir ibn ʿAbd Qays, seventh century | [al-Jāḥiẓ, *al-Bayān wa-l-tabyīn* 1:88](https://shamela.ws/book/10614/83) |
| `pens` | al-ʿAttābī, ninth century | [Ibn al-Nadīm, *al-Fihrist*](https://arabic-keyboard.info/books/ar/read-book/%D8%A7%D9%84%D9%81%D9%87%D8%B1%D8%B3%D8%AA) |

The page doesn't say who wrote its own words.

## Pictures

- The film’s poster is its own frame. Every other photograph is generated in the same world, at
  night, by the cold light of screens or a window. The flat is ordinary and slightly worn, and the
  stick is a cheap one. Nothing cosy: no lamps, coffee, plants or styled objects. No logos.
- Keep displays empty in generated photographs. `scripts/photographs.py` lays the real screens on
  them. Use the original PNGs in the tour and the enlarged views.
- See `src/assets/scenes/PROMPTS.md`.
- In photographs the woman is a black shape, an edge of her niqab, a sleeve or a hand. Never her
  eyes (the author, 2026-12-21). The film keeps its own frames.
- People are always dressed modestly; the women wear niqab or hijab. Faces are rarely seen; hands, eyes and
  silhouettes carry the story.
- Never use the usual "AI" imagery: brains, circuits, robots, sparkles, glowing particles.
- Pages full of writing are shown soft and out of focus. The only handwritten word that is ever legible is
  "Bismillah".

## Motion and sound

Natural scrolling: the page is never moved for the visitor. A recording plays once, when they stop at
its screen or choose its name, and it rests on its last frame (the author, 2026-12-22). Scrolling past
starts nothing. The tour and two photographs follow the scroll: the light on the keys goes out as the
laptop leaves the window, and the tower's windows go dark until one is left. The last caret blinks four times and
rests. With reduced motion everything is still until asked for. The film and its sound start only
when requested.

## The questions

After the stick, the page answers what it leaves open, each answer folded under its question, so
someone with no questions passes a quiet list (the author, 2026-10-31, in place of a line the
visitor could write on, which made no sense there). The answers are short, and still true: where a
full answer would take a paragraph, the question asks only what can be answered honestly in a line.

The site expects its readers to know what bismillah means and its Islamic foundations (the author,
2026-10-31). It never explains them, here or anywhere else.

## What the site must never do

The editor's promises (offline, no telemetry, nothing leaves the machine) are the app's, and the
site never weakens them. The site keeps its own:

- It counts visits with Cloudflare Web Analytics, which sets no cookie, keeps no personal data and
  follows no one across sites (the author, 2026-11-10). Nothing else: no other analytics, no
  trackers, no ads, no pop-ups, no newsletter nagging, no cookie walls.
- No chat assistant or anything that writes for the visitor.
- Nothing that asks for attention: no countdowns, no "only today", no badges.
- It should be calm, quick and readable on a phone, and fine to read without the film.

## Availability

Use “The stick” in the masthead. Show all three steps and the current release status.
When there is no download, keep commands and size claims off the page. The author
decided on 2026-10-28 to omit a film production note.

## In this folder

- `moodboard.jpg`: the film in order, one frame per beat.
- `palette.jpg`: the colours, named by where they appear in the story.
- `media/stills/`: full-size frames from the film, numbered in story order.
- `media/poster.jpg`: the poster frame for the film.
- `media/loop-tower-night.mp4`, `media/loop-tower-dawn.mp4`: short silent loops of the tower.
- The fonts are the editor's own, in [`../fonts/`](../fonts/).
