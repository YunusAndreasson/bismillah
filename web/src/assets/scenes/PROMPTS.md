# The photographs · 2026-12-23

Made with Codex's image generation (`codex exec -m gpt-6.3-astra` with its highest reasoning
setting, its built-in tool), several takes of each. These are the chosen takes as high-quality
JPEGs. `scripts/photographs.py` finishes them into `src/assets/photographs/`: it lays the app's
real screens on the blank displays, brings every black to the page's, fades the cut edges, and
makes the tower's frames and the film of the running ink. Run it again after changing a picture
or a screen.

Two takes were retouched by hand. In `hero.jpg` cloth covers the loose hair the model drew at
the right edge (she wears a niqab), and the ink on her finger is softer. In `hero-phone.jpg`
invented letters were taken off the keys.

What worked:

- Ask first for three ideas that differ in what one sees, two takes of each. Then attach the
  best take, say what is wrong with it, and ask for a rival that beats it.
- Ask for the picture again from nothing, with the best take as the reference. An edit leaves a
  fine swirling texture on skin, paper and wood that no camera makes. Edit only for light and
  colour, or to make a matched pair.
- Look at every take at full size for hands, keyboard rows, ports, lettering, logos, loose hair
  and visible eyes. Ink on skin turns into nail polish, a bruise or a drawn line, and
  handwriting into letters that can be read.

Each prompt was sent after the shared one below, with stills of the film from `media/stills/`
and, from the second round on, the best take so far.

## Shared

Use your built-in image generation tool (the imagegen skill, built-in mode; never the CLI fallback). The attached images are references for the world, the light and the grade only: do not copy their framing unless the task says so. Ask for the largest size and highest quality the tool allows. Make each take with a separate call. After each take, look at it critically at full size (hands, fingers, nails, keyboard rows, hinge, ports, paper, stray letters, logos, visible eyes) and let the next take fix the worst fault. Copy every take, unmodified, into the current directory as take-1.png, take-2.png and so on. Do not resize, sharpen or filter them. Finish with one line per take: what is wrong with it, bluntly, and which is best and why.

WHAT THESE PICTURES ARE FOR
The homepage of a private writing app. Its story is ink. What a person writes is wet: it runs when someone cries on it, it smudges, it dries where the hand stopped. Generated text has never been wet. The pictures must carry that without explaining it. The bar is high: someone who sees the picture once can describe it the next day, and feels something before they understand it. If it could illustrate an article about creativity, or sell a pen, it has failed. Think of the restraint of Josef Sudek and Rinko Kawauchi, the night interiors of Todd Hido, the macro stillness of Hiroshi Sugimoto, never as imitation.

HOUSE RULES FOR EVERY PICTURE
A real photograph from a full-frame camera. Night, or the hour before dawn. Available light only, and it is cold: a window, a sky, a screen. Blue-black shadows, true blacks, honest exposure, restrained fine grain, natural lens falloff. Ink blue (deep, slightly violet, like iron-gall and royal blue fountain-pen ink) is the only strong colour. Skin is the only warmth.
Ink behaves as ink: transparent at its edges, darkest where it pooled, feathering along the fibres of the paper. It is never paint, never smoke, never glowing.
Everything is old, used and ordinary. Nothing is styled.
No lettering that can be read, in any language or script: handwriting is always soft, broken, cropped or out of focus. No invented Arabic. No logos or brand marks.
No face and no visible eyes, ever. No tattoos and no pattern on skin: ink on a hand is a smudge from a pen and looks like one.
No glow effects, particles, light rays, neon, lens flare or teal-and-orange grade. No quills with feathers, wax seals, candles, coffee, plants or antique-shop props. Not a stock photograph, not an advertisement, not an illustration, not a render.

## hero.jpg

The fourth round. The first image is `hero-phone.jpg` and the second an earlier landscape take.

The FIRST attached image is a portrait photograph that already works: the begun letter with a few soft lines that end in a blot, the ink worked into two fingertips as a thin blue-grey smudge, true skin, true wood, the wet window with blurred cold lights, the black blind. The SECOND attached image is an earlier landscape frame of the same room. Its framing is right (the laptop large and frontal, its top edge just under the hem of the blind), and its letter is too full and its blind is grey instead of black.

TASK: four landscape 16:9 takes of the photograph in the FIRST image, as if the same camera had been turned to landscape a second later. Photograph it from nothing every time. Do not edit either image: edits leave a swirling texture on skin, paper and wood that no camera makes.

What must be in it:
- Camera directly behind her at eye level, square on. A matt black roller blind fills the upper quarter, as black as the darkest shadow in the first image, with a slightly crooked hem and a thin dark bead chain at the left.
- Under the hem the wet window: sharp drops and streaks, and behind them, out of focus, a close, tired concrete apartment block with four to seven cold lit windows smearing in the water, on both sides of the laptop.
- The old plain black PC laptop, centred. Its blank display is 46 to 50 percent of the picture width: a perfectly frontal true rectangle, all four corners visible, evenly lit in one flat dark blue-grey, no reflections. Nothing covers it. Its top edge lies just under the hem. Straight, believable key rows, one long space bar, no legible letters on the keys.
- Both hands fully in the picture, large, below the display, exactly as natural as in the first image. The right rests on the keys, not typing. The left lies on the begun letter at the left of the laptop.
- The letter: one sheet, three or four short uneven lines of soft blue handwriting, the last one breaking off in a small feathered blot. Most of the sheet is empty. She stopped. One crumpled sheet behind it, one or two pushed away at the right.
- The ink on her skin exactly like the first image: thin, blue-grey, half washed off, worked into the side of the index finger's tip and the first crease of the middle finger. Never a drawn line, never a dark patch, never on a nail.
- Her black knitted sleeves, and her black shape from behind, soft and out of focus, at the right edge only. It must not cover the display.
- Blue-black night. Skin is the only warmth.

Judge every take at 200 percent on skin, paper, wood and keys. Reject anything wormy, embossed, drawn or shiny. Let each take repair the worst fault of the one before.

Report the display's four inner corners in the best take, to the pixel.

## hero-phone.jpg

The third round, which also made a landscape take that isn't used.

The FIRST attached image is the photograph to beat. It has the right night: the rain, the tired building, the cold windows, true skin, true paper, an old laptop with dust and scratches. A second session tried to EDIT it and every edit covered the paper, the wood and the skin with a fine swirling texture that no camera makes. So do not edit it. Photograph the same moment again, from nothing, every time. Use the image only to know the place, the light and the woman's stillness.

It is the first thing a visitor sees. She is writing the hardest letter of her life and has stopped. The headline stands on the black blind. A real recording of the app is laid onto the display afterwards.

PART 1: three landscape takes, 16:9.
- Camera directly behind her at eye level, square on. A matt black roller blind fills the upper third, almost pure black, with a slightly crooked hem and its bead chain hanging at the left. Under the hem a wet window: sharp drops and streaks, and behind them a close, tired concrete apartment block with a few cold lit windows smearing in the water.
- An old plain black PC laptop, centred. Its display is 48 percent of the picture width, perfectly frontal, a true 16:10 rectangle, all four corners visible, blank, evenly lit in one flat dark blue-grey (#12151c, slightly lifted), no reflections. Nothing covers it. Dust and fine scratches on the case. Straight, believable key rows, ONE long space bar, no legible letters.
- Dark scratched table. Letter paper on both sides, begun and pushed away: one sheet crumpled, the others with a few uneven lines of soft blue handwriting that stop. Unreadable.
- Both hands fully in the picture, below the display. The right lies still on the keys. The left rests on the begun letter. Blue ink from a leaking pen on the tips of two fingers: worked into the skin beside the nail and into the first crease, uneven, half washed off, thin enough that the skin shows through. The nails themselves are clean and natural. It must never look like nail polish, a bruise or paint.
- Her black shape large at the right edge, seen from behind, with real weave.
- Blue-black night, never teal. Skin is the only warmth.

PART 2: three portrait takes, 9:16, the same moment for a telephone. The black blind fills the upper 45 percent. The display is 82 percent of the picture width, frontal, a true 16:10 rectangle, straight sides that do not taper, blank, its top edge just under the hem. Beneath it both hands and the begun letters, large and true. Rain and cold windows at both sides and in the narrow strip above the display. Her sleeve enters from the right.

Look at every take at 200 percent on skin, paper and wood before you judge it. Real pores, real fibres, real grain. Any wormy, swirling or embossed texture means that the take has failed.

Save as take-1.png to take-3.png and phone-1.png to phone-3.png. Measure the display's four corners in the best of each, to the pixel, and put them in your report.

## letter-dry.jpg and letter-run.jpg

Idea C, take 6, and the pair made from it. The dry repair drifted, so it was lined up with the
wet picture and masked onto it: nothing outside the ink that ran differs.

TASK: six takes of one landscape 16:9 photograph, then a matched pair.

Someone cried on a letter, and the ink ran. Seen so close that it stops being a letter and becomes a landscape.

Three different ideas, two takes each. They must differ in what one sees, not only in angle.

Idea A (takes 1, 2): straight down, like a photograph from the air. Old cream letter paper turned blue-grey by the hour before dawn, lit by raking light from one side so that its fibres and folds read as terrain. Lines of blue handwriting cross it like ploughed fields or tide lines, soft and broken. A tear has fallen on one line. From it the ink runs outward into the paper as a river delta seen from a great height: a dark pool, then branching channels, then a pale tide mark at the edge where the water stopped. Large areas of dark, empty paper around it.

Idea B (takes 3, 4): the camera lies almost on the paper. The sheet stretches away as a plain or a shore at dusk and falls into darkness at a real horizon. Lines of writing recede like waves. In the foreground the drop still stands, whole and round, on a word that has begun to dissolve beneath it and is magnified, unreadably, inside it. Ink creeps out from under it.

Idea C (takes 5, 6): your own. Beat A and B. It must still be a tear, blue handwriting and ink that ran, and it must still read as a landscape before it reads as paper.

Then choose the strongest of the six and make a registered pair from it, saved as pair-run.png and pair-dry.png. pair-run is that picture with its faults corrected. pair-dry is an EDIT of pair-run: camera, framing, paper, folds, light and every other line of writing stay in exactly the same place, pixel for pixel. Only the tear and the ink that ran are gone, and the line of handwriting is dry and whole where they were. State honestly whether the two register.

## book.jpg

The first image is a take of the same idea from a round that also tried two drops on paper and
a stained handkerchief. The first idea of all, two threads falling through water, looked like a
stock photograph.

The FIRST attached image is the photograph to beat. It stands beside a medieval sentence that weighs the ink of scholars against the blood of martyrs, and concludes: "The better of the two is the truer." An old closed book seen from its edge. Two stains have soaked into its pages, one of blue ink, one of blood gone brown, and both have stopped at exactly the same page. Neither went further.

TASK: four takes of one landscape 16:9 photograph, photographed again from nothing. Do not edit the first image: edits leave a swirling texture that no camera makes.
- Make the idea clearer at first sight and truer on a second look. Both stains came in from the top cover and ran down through the pages, dark where they entered and paler as they went, following the paper sideways between the leaves. They have different outlines, as two real liquids do, but equal weight and equal depth: the same single page stops both, and below it every page is clean.
- The ink is ink blue, deep and slightly violet at its thinnest, never black. The blood is old, dark red-brown, dry, dignified, never bright, never dripping. No wound, no weapon.
- A very old, heavy, much-read book with uneven hand-cut pages and a worn dark cloth or leather cover without any lettering. On a dark wooden table, in one weak cold light from a window before dawn.
- The book enters from the right and fills the right 60 percent of the picture. The left 40 percent stays almost black, so that text can stand in it.
Takes 1 and 2: as described. Takes 3 and 4: take the strongest and make it quieter, heavier and more real.

## lid.jpg

An edit, for its light and the ink, of the picture the site used before. That one's prompts:

TASK: four takes of one very wide landscape photograph (as wide as the tool allows, 16:9 or wider). It should be the picture a visitor remembers tomorrow: a laptop in the last instant before it closes.

The camera is exactly level with the keyboard, at table height, looking straight into the narrowing opening between lid and keyboard from the front edge of an ordinary graphite PC laptop. Full-frame, 100mm macro, f/8. The lid is about twelve degrees from closed. The underside of the lid fills the upper darkness and the table the lower darkness. Between them runs a strip of cold, dirty-white screen light that catches only the tops of the keys in long receding rows, so they look like the lit windows of a tower block at night. The light falls off honestly; there is no artificial glowing line. Dust in the hinge, a slight polish on the space bar. The key caps carry no legible letters at this angle.

At the right edge a woman's fingertips press down on the edge of the lid from above, calm and deliberate, with a little loose black woven sleeve. One fingernail catches the light. Correct hand anatomy: natural nails without polish. The room has disappeared completely. The screen is too shallow to read and shows only light.

The left half of the picture must stay simple and mostly black so that short text can stand in it.

TASK: three takes, each an EDIT of the LAST attached image (a laptop about to close). Load it with view_image first if needed. Keep its framing, very wide format, darkness, light, hand position, sleeve, table and the empty black left third exactly.
Change only this:
1. The front key row is wrong: replace the two wide keys in the middle with ONE long continuous space bar, slightly polished, between ordinary modifier keys. All other keys stay regular, in correct staggered PC laptop rows.
2. The light on the keys comes from the display above them: dirty white and cool, a little uneven, strongest at the back row and falling off towards the front. Less green. The key tops should read like rows of lit windows in a tower at night.
3. The three visible fingertips stay relaxed and natural, resting on the lid's edge as if about to press it the last centimetres. Real skin, short natural nails, no polish.
No text on the keys, no logo.

The edit:

TASK: three takes, each an EDIT of the FIRST attached image (a laptop about to close). Load it with view_image first if needed. Keep its framing, very wide format, darkness, lid, keyboard rows with ONE long continuous space bar, hand position, sleeve, table and the empty black left third exactly as they are.

Change only this:
1. The light turns from green to blue: the strip of screen light on the key tops is a cold ink blue-white, strongest at the back row and falling off towards the front, and the shadows are blue-black instead of green-black. The key tops should read like the lit windows of a tower at night, seen through rain.
2. She has been writing by hand too. The tips of the first two fingers carry blue ink from a leaking pen: worked into the skin beside the nail and into the creases of the first joint, uneven, half washed off. A smudge, never a pattern, never paint, never nail polish.
3. The skin stays natural and slightly warm in the cold light, with real texture.
No text on the keys, no logo.

## charcoal.jpg

The third round. The source has him writing notes in charcoal; that he went on across the floor
is the picture's invention.

The FIRST attached image is the photograph to beat. In 1328 a scholar was imprisoned in the citadel of Damascus. Because he kept writing, they took his books, his paper, his ink and his pens. He went on in charcoal. The idea is right and unforgettable: the sheet is full to its edges, and the writing goes on over the stone floor.

What is wrong with it: the strokes look like modern Latin cursive done with a pen. He wrote from right to left, fast, in the dark, with a burnt stick. The SECOND attached image is a rival that fixed the alphabet and lost the writing: its lines became bark and shadow. Nobody would guess that a man wrote it.

What the writing should look like. Think of a fast medieval scholar's hand seen from too far away and out of focus: long flat strokes that ride on one line, a few short upright strokes standing on it, and wide shallow bowls hanging below it. Uneven gaps. Thick where the stick was pressed flat, thin where it skipped over the pores. No loops, no slant to the right, no joined-up Latin waves, no dots, no vowel marks. Then the side of his sleeve has dragged across it, so every letter is half gone. Solve it with the lens too: the plane of focus is a thin strip across the stub of charcoal and the stone right beside it. The sheet behind it lies in soft blur, and so do the lines on it, so that they are clearly handwriting and can't be read in any script.

TASK: four takes of one landscape 16:9 photograph, photographed again from nothing. Do not edit either image: edits leave a swirling texture that no camera makes.
- A low, close view of a rough stone floor in blue light before dawn, from one high window that is not in the picture. An old, uneven sheet of handmade paper right of the middle, one long soft fold, its lower edge lifted by the damp.
- At the foot of the sheet the lines go on over the bare stone. They are larger there, fainter, broken by the pores. The last line starts at the right and stops halfway. Exactly where it stops lies the stub of charcoal, almost nothing left of it, sharp.
- Soft black dust around the stub, and one long smear where a sleeve passed.
- The left third stays dark stone, simple enough for text to stand in it. Never a flat black.
- No fingerprint, no figure, no hand, no chains, no candle, no quill, no arrangement. It should look like something one finds.
Take 1: as described. Take 2: closer and lower, the stone lines large in front, the sheet a pale shape behind. Takes 3 and 4: the strongest of the two, quieter and truer.

## palm.jpg

An edit, for its light and the ink, of the picture the site used before. That one's prompt:

TASK: two takes of one landscape 3:2 photograph.

A woman's open palm, seen from slightly above, 90mm macro, f/5.6, resting on a worn dark table at night. An inexpensive, slightly scratched, plain matt black plastic USB-A stick lies across it, lit by one weak cold light from a window at the side. Brushed steel connector with correct USB-A geometry (flat rectangular shell with two square holes), faint scratches, a little dust in the seam. Natural skin creases, no jewellery, no nail polish. The loose black woven sleeve falls away into darkness. It is a cheap object, held as something that matters. The surroundings are almost black. No logo, no text, no capacity marking.

The edit:

TASK: three takes, each an EDIT of the FIRST attached image (a cheap USB stick in an open hand). Load it with view_image first if needed. Keep its framing, the hand and its anatomy, the stick and its connector, the sleeve and the dark table exactly as they are.

Change only this:
1. Blue ink from a leaking pen has settled in the creases of the palm and on two fingertips: thin, dark blue in the lines, almost gone on the skin between, as it looks after someone has washed their hands and it would not come off. It follows the natural lines of the hand. A stain, never a drawing, never a pattern, never paint, never a tattoo.
2. The light is colder and bluer: one weak window before dawn. Shadows blue-black. The skin stays natural and is the only warmth.
No logo, no text on the stick.

## tower-night.jpg and tower-dawn.jpg

From 2026-12-21, unchanged: `photographs.py` gives them the page's blue. Sent after the shared
prompt of that day, which had the same house rules without the ink.

The second pair. They register to within a pixel.

TASK: a registered pair, twice. First a landscape 16:9 night photograph, then an EDIT of that exact photograph.

Photograph A (night-1): shot with a 200mm lens straight on across a dark courtyard, compressing the façade of a big ordinary residential tower until it fills the whole frame edge to edge. About eight floors and ten to twelve bays of windows and small balconies. Nearly every window is lit by the same cold blue-white light of a screen, but uneven in brightness: different curtains, blinds, drying racks, clutter, a few windows dark. Stained concrete, realistic irregularity, no perfect repetition, no people, no readable signs. One window slightly right of centre, about two thirds up, is lit instead by one small warm tungsten lamp behind a thin curtain, no brighter than the others.

Photograph B (dawn-1): edit photograph A. Keep the camera, framing, every window, balcony, curtain and object in exactly the same place, pixel for pixel. Change only the light: just before dawn, every cold window is now dark, the concrete is barely readable in deep blue-black, and the single warm window remains lit exactly as before.

Then make a second pair, night-2 and dawn-2, improving on what was wrong. Save them as night-1.png, dawn-1.png, night-2.png, dawn-2.png instead of take-N.png. For each pair state whether the two frames really register.

## shavings.jpg

Take 6.

TASK: six takes of one landscape 16:9 photograph.

It is told of a scholar in twelfth-century Baghdad that he kept the shavings from every pen he ever cut to write with. When he died, they were burned to heat the water that washed his body. It was enough, and some were left over. The picture is that morning, afterwards. It closes the page, just before its last line: "These words are mine."

Blue hour before sunrise in a bare whitewashed room with an earthen or stone floor. A wide, dented, tinned-copper basin of water, still faintly steaming in the cold. Under it the fire has gone out: grey ash. Beside it on the floor, the small heap that was left over: curled, thin slivers of pale brown reed from the cutting of reed pens, some stained blue-black with old ink at one end. A folded length of plain white cotton at the edge of the frame. NOBODY is in the picture. No body, no figure, no hand, nothing macabre. The feeling is a whole life of writing, and that it was enough.

The shavings must be unmistakable: they come from a knife trimming hollow reed, short curls and slivers, not wood chips from a carpenter's plane, not pencil shavings, not straw, not tobacco. The steam is honest and faint.

Three different ideas, two takes each, that differ in what one sees:
Idea A (takes 1, 2): the room, low and quiet, basin and heap in the lower third, dark blue wall above for text.
Idea B (takes 3, 4): close on the little heap, sharp, every curl separate, ink on their tips, the basin and its breath of steam large and soft behind.
Idea C (takes 5, 6): your own. Beat A and B.
