# bismillah — design inspiration for the website

Show the app at work. Morning light or a single evening lamp on a real writing surface sets the tone.
The film gives us the writer, the words and the contrast between the city at night
and her page. The homepage stands on its own for visitors who never play it.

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

**In the film, the page is the light.** Keep the original light page and dark machine.
On the homepage the writer can sit down in the morning or evening. In both, a
single source lights the desk. Use the actual app theme that matches the site
for the laptop, the tour, the details and their enlarged views.

## The homepage

Start on warm paper or the app’s charcoal canvas. Give the app and its promise the first screen. Let visitors
inspect Writing, Zuhd, Arabic, Suggestions and Files at their own pace. Pair each
photograph with the relevant part of a real screenshot. Show the key and its
effect or the file and its folder. Let readers open the full screenshot. Follow the
transliteration example with the same passage in live type, so readers can try
the app’s two English writing fonts. The film is a single dark interlude with the
notebook as its poster. Return to the chosen canvas for the stick, questions and final line.
No footer.

## Colour

See `palette.jpg`. Each colour has a place in the story:

- **The night** `#0A0D0C` and **the kitchen at night** `#0C1714`: the film’s world in either theme.
- **Her shawl** `#606C67` for the timeline and **dawn paper** `#AAB4A7` for controls on dark.
- **Linen** `#E9E9E1` surrounds a screen. Fine rules use `#D7D7CE`. Secondary copy uses `#555953`.
- **The page** `#F7F6F2`, **ink** `#1E1E1E` and **the caret** `#1E6B4A`: her world, the product's own colours.
  Use green for the caret, primary action, active controls and the italic word “never”. After the name on the night,
  the logo's caret is the app's dark-theme green `#6FBF95` (the author's choice, 2026-10-29).
- **End card** `#151515`: where the film closes.

- **Evening** uses the app’s charcoal `#151515`, raised surface `#202020`,
  ink `#D4D4D2`, secondary text `#A2A29B` and accent `#6FBF95`.

Appearance follows the system until a visitor chooses Light or Dark in the
masthead. Switching is immediate and keeps their place. Keep the film, captions
and terminal legible against their own fixed dark backgrounds.

No gradients, glows or neon. Light in the film always comes from a real source: a lamp, a screen, a window.

## Type

- **Bismillah Duo**, the app’s build of iA Writer Duo, sets the name, headlines,
  questions and last line. Give the name a heavier weight than the headlines.
  Tighten the display type, let it balance across lines and use the real italic
  for “never”. Keep the app’s letterforms and its marks for transliteration.
- **Source Serif 4** sets the introduction, captions, explanations and answers.
  Keep optical sizing on. Set the film title in the same face at display size,
  with “writing is.” in italic.
- **Bismillah Mono** sets what someone types, including literal keys and the
  install command. Use it for filenames and step numbers too. Use system sans
  for navigation and controls.
- **Amiri** sets the Arabic in the live sample. Preserve the wording and every
  mark from the app capture. Use Arabic language and direction, normal spacing
  and enough leading for the marks. Switching between Duo and Source Serif
  changes only the transliteration and English. Keep the controls in place.
- The name is always lowercase: **bismillah**, as on the film's end card. In running text it is set
  plain, like any other word: no bold, italics or capitals (only where it is the phrase is it
  _Bismillah_: the boy's notebook and the link preview).
- Use a fluid display size for the opening and one smaller step for section headings.
  Keep paragraphs short and align photographs to a shared page margin.
- Keep the heading, explanation and link close together. Leave more space between
  consecutive examples than between a photograph and its text. On tablets, put each
  setup photograph beside its instruction and let commands span the row below.
- Keep the tour tabs together on one line at 320px and above at default text size.
  Let them wrap when the reader enlarges the type. Changing examples should leave
  the top of the screenshot in the same place.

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
- The fixed lines live in the film and the writing shown on the laptop. The homepage
  closes with the film’s last words and a green caret. The former scrolling narrative
  and machine interruption are retired.
- Short sentences. No marketing voice, no superlatives, no "revolutionary", no "AI-powered".
- Words must not read as machine-made (the author, 2026-10-31); [ia.net](https://ia.net/writer) is the
  model. The answer, often in a word or two, and only what the reader wants to know: technical detail
  stays in the README and PRIVACY.md (the author, 2026-10-31: "user doesn't bother"). Never the author's
  own equipment or anything else personal. Say no flatly, and let a dry line stand. Leave out lists of
  three, "it isn't X, it's Y", sentences built alike one after another, and reassurance nobody asked for.
- In what a visitor reads, bismillah is an **app**, never "the editor" (2026-10-29): a writer
  reads an editor as a person who changes their text, and the README calls it a writing app.
  "The editor" stays in the code and these notes.

## Pictures

- The film’s poster is its own frame. For the app use original photography generated
  in the same world, by daylight or lamplight. Favour real materials and small, credible
  gestures. Use the same plain graphite laptop across the story. No logos.
- Keep displays empty in generated photographs. Composite the matching real captures
  with `scripts/laptop.py`. Use the original PNGs directly for the tour and enlarged
  views. Check Arabic marks, physical perspective and phone crops.
- See `src/assets/scenes/PROMPTS.md` and `src/assets/steps/PROMPTS.md`.
- People are always dressed modestly; the women wear niqab or hijab. Faces are rarely seen; hands, eyes and
  silhouettes carry the story.
- Never use the usual "AI" imagery: brains, circuits, robots, sparkles, glowing particles.
- Pages full of writing are shown soft and out of focus. The only handwritten word that is ever legible is
  "Bismillah".

## Motion and sound

Natural scrolling. The tour responds to selection with a short fade. The last caret
blinks four times and rests. Honour reduced motion. The film and its sound start only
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
