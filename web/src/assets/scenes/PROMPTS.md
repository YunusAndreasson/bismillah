# The photographs · 2026-12-23 and 24

Made with Codex's image generation (`codex exec -m gpt-6.3-astra` with its highest reasoning
setting, its built-in tool), several takes of each. These are the chosen takes as high-quality
JPEGs. `scripts/photographs.py` finishes them into `src/assets/photographs/`: it brings every
black to the page's, fades the cut edges, gives every picture one blue ink and one grain, and
makes the tower's frames and the two films of ink that moves. Run it again after changing a
picture.

The page is one night, and its pictures tell it in order: a pen rests too long on an empty sheet,
a letter is cried on, the pen turns into a typewriter over the same lake of ink, a page full of angry
full stops is held up to a window, the light of a laptop falls through the door of a sleeping boy, a lamp
is lit, by its light the typewriter comes back with one line typed across the first sheet, its full stop
falls as day breaks, and the letter stands in the boy's shoe, with the blot from the beginning on it,
signed by hand.

What worked:

- Ask first for three ideas that differ in what one sees, two takes of each. Then attach the
  best take, say what is wrong with it, and ask for a rival that beats it.
- Ask for the picture again from nothing, with the best take as the reference. An edit leaves a
  fine swirling texture on skin, paper and wood that no camera makes. Edit only for light and
  colour, or to make a matched pair.
- An edit lies on its original to the pixel. So where one thing has to change and nothing else,
  take that thing from the edit and all the rest from the original (`ribbon.jpg`). That thing can be
  the light alone (`ribbon-lamp.jpg`).
- Small words come out wrong. Photograph the thing blank, photograph the words alone from straight
  above, and let `photographs.py` lay one on the other (`shoe.jpg`, `sheet.jpg`, `hand.jpg`).
- A thing that only moves a little needs no second photograph. The fallen hammer is the hanging one,
  turned and lowered with its ribbon (`struck` in `photographs.py`), so every thread and rust spot is
  the same and it reads as one movement.
- Handwriting asked for as handwriting comes out as a font. Say who writes, at what hour, in what mood,
  and how the pen runs dry (`hand.jpg`).
- Tell it the story and what has just happened, not only what is in the frame.
- Where words have to be right, draw them in the picture's perspective from real type, attach the
  drawing, and say that only its geometry counts (`tracks.jpg`, `charcoal.jpg`). Without a drawing it
  makes up letters.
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

For the pen, the typewriter, the stars, the tracks and the shoe, a day later, what the pictures are for was told as a film:

The homepage of a private writing app, told as a film: one woman, one night, one letter. She has put the letter off for years. It opens on an empty sheet and ends on the same sheet at dawn, written. The hero of the story is ink. What a person writes is wet: it pools where she hesitates, it runs when she cries on it, it dries where the hand stopped. Generated text has never been wet. The pictures must carry that without explaining it.
The bar is a frame from a great film, shot on large format for the largest screen there is: Hoyte van Hoytema's scale, Roger Deakins's darkness, the patience of an opening shot in which nothing moves. Never as imitation. Someone who sees the picture once can describe it the next day, and feels something before they understand it. If it could illustrate an article about creativity, or sell a pen, it has failed.

## pen-early.jpg and pen-late.jpg

The second round. The first had also tried her hand waiting over the sheet, and the sheets she had
given up. The laptop that opened the page before looked put together (the author, 2026-12-24).
The later picture is take 2. `photographs.py` turns its ink a little from violet to the blue of the
others and lets it run out from the nib.

The FIRST attached image is the photograph to beat. It is the opening shot of the story, and its idea is right: a pen has rested so long on an empty sheet that its ink has run out into the paper. Seen from the height of an ant, the sheet is a plain under snow at night, the blot is a lake, and the nib stands in it like a tower. Its scale, its real paper fibres, its black sky and the way the ink creeps out along the fibres are what you must keep. The SECOND image is the picture that follows on the page and fixes the grade.

What is wrong with the first image:
- The nib looks like a stone obelisk or a pencil. It has to be recognised as the point of an old steel pen in half a second, and stay enormous. Real nibs are thin sheet steel, curved like a gutter, with two tines that meet in the point and a hairline slit between them; you see the thickness of the metal along its edge, and a film of ink held between the tines.
- The lake is almost black all over. Where the ink thins towards the shore it is a clear, deep violet-blue, and the light of the window goes into it.
- The reflection of the window looks painted. It is a pale window with a cross bar, lying on the still surface, stretched and broken once by the ring where the steel stands in the ink.

TASK 1: four landscape 16:9 takes of that opening shot, photographed again from nothing. Do not edit the first image: edits leave a swirling, wormy texture on paper that no camera makes. Reject every take whose paper shows it.
- Horizon at 45 to 50 percent of the height. Above it only black, no haze, for the full width except where the nib comes down.
- The nib in the right third, coming down from the upper right out of the dark, its point standing in the lake at about 72 percent of the width. Its upper part is lost in the black. No holder, no hand, no engraving, no brand.
- The lake lies wholly inside the picture, about 45 percent of its width, right of the middle. Its shore is irregular: long inlets and capes where the ink ran along the fibres, a pale fringe where only the water went.
- The left 45 percent is empty paper: snow at night, softly uneven, raked by one weak cold light from far left. Nothing is written on it.
- Focus on the near shore and the point of the nib. The foreground and the horizon dissolve honestly, as they do in a macro photograph.
Takes 1 and 2: as described. Take 3: the camera a little lower and closer, larger in scale. Take 4: the strongest of the three, quieter and truer.

TASK 2: choose the best of ALL images, the first attached one included, and make a registered pair from it. pair-late.png is that picture, unchanged. pair-early.png is an EDIT of it that shows the same moment two minutes earlier: camera, framing, light, nib, paper fibres and horizon stay in exactly the same place, pixel for pixel, but the ink has only begun to run out. The lake is no more than a small wet pool around the point of the nib, about a tenth of the picture's width, and everywhere else, where the lake will be, there is dry, empty, evenly lit paper with the same fibres as the paper around it. State honestly whether the two register.

Say in the report which take you would open a film with, and why.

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

## ribbon.jpg

The bridge from the pen to the app. Rounds before it tried the typewriter from other angles, and one of
them had the ribbon and the window in the ink that is attached here as the second image. The hammer,
the ribbon and the thread of ink are from take 3, an edit of `pen-late.jpg`, and everything else in the
picture is `pen-late.jpg` itself, so the page can dissolve from one into the other. Only the lake's
reflection is new: `photographs.py` turns the ribbon over in it, where the nib had been. It also takes
the thread of ink away that ran from the cloth to the lake, because the words beside the picture say
that nothing reaches the page until she presses a key.

The FIRST attached image is the opening shot of the story: a pen has rested so long on an empty sheet that its ink ran out into the paper, and a window lies in the lake. The SECOND is a take of its match cut: where the pen stood, the type hammer of an old typewriter presses the inked ribbon down onto the same sheet, and the same window lies in the ink.

The second picture's idea is right. It is the bridge of the whole page: ink from a pen, ink from a typewriter, the same sheet, the same night. On the page the first picture will DISSOLVE into this one while the visitor looks at it. The lake stays, the light stays, the window in the ink stays. Only the tool changes. So the two pictures have to lie on top of each other.

TASK 1: three EDITS of the FIRST image, each made from the original in a separate call. Camera, framing, horizon, paper and fibres, light, the lake, its shore and the window that lies in it stay in exactly the same place, pixel for pixel. Only the pen goes. In its place, down out of the dark from the upper right at the same angle, meeting the paper where the point of the nib met it:
- The type hammer of an old typewriter: a slender, slightly bent steel arm, and soldered to its end a small worn steel block with a raised character on its underside. The block is no wider than a sixth of the picture. It has to be recognised as part of a typewriter in half a second, never as a stamp, a hole punch or a tool.
- The typewriter's ribbon: a band of tightly woven cloth soaked in blue ink, about as high as the block. It comes in from the left edge of the picture, hangs a little above the paper behind the lake, is pressed down by the block onto the lake's far shore, and leaves at the right edge. Its weave is wet and catches the light where the block presses it. One sees that the ink in the lake comes out of the cloth.
- At the far right, out of focus in the dark, the edges of five or six more hammers side by side in their half circle.
The black sky stays empty across the left 65 percent of the picture, above the ribbon: the heading stands there. No brand, no readable letter.

TASK 2: two takes of the same picture photographed from nothing, with the SECOND image as the reference and the FIRST for where things lie. The hammer smaller and more slender than in the second image, and further to the right, so that it meets the paper at about 72 percent of the width. The lake lies where it lies in the first image, no larger, with the first image's shore: long inlets and fine points where the ink ran along the fibres. The window lies in it at the same place and the same size. Horizon at the same height as in the first image.

Save the edits as take-1 to take-3 and the new photographs as take-4 and take-5. Ink is deep royal blue (hue about 222 degrees), never violet. Reject any take whose paper has a swirling, wormy or embossed texture.
Say in the report, for each edit, honestly, whether the lake, the window and the horizon register with the original, and where the paper changed. Say which one you would dissolve to, and why.

## sky.jpg

The third round, take 4. The first round made the holes and the second the paper, and in the third the
typed lines moved so that they end where the holes are. `photographs.py` makes `stars.jpg` from it, which
is only the light that comes through. In `sky.jpg` it closes the holes that lie between the lines, where
nobody typed a full stop, and takes the blot away: this is her first try, and the blot is on the sheet
she sends. The first round's prompt:

The FIRST and SECOND attached images are two takes of one picture. The THIRD is the story's opening shot, for the blue of the ink and the shore of the blot.

She typed all night. She hit the full stops so hard that they went through the paper. Now the sheet is held up against a window in the dark, and the light comes through the holes. The heading beside the picture says: "An angry full stop goes right through the paper." It has to be a night sky first, and only then a page.

What is right: in the first image the darkness, and that no two holes are alike. In the second the blue of the typed lines and their slant.
What is wrong: the holes look like white dots drawn on top of the picture, flat and hard, with no light in them. In the first image the typing is black, not blue. The blot has no shore. The paper has no life of its own.

TASK: five takes of one landscape 16:9 photograph, each photographed from nothing in a separate call.
- The whole picture is the sheet, seen from the side away from the light. One weak cold light far behind it, stronger towards the right, lets the paper glow faintly and unevenly, so that one sees its clouds and fibres, like thin high cloud over a night sky. The left 40 percent sinks into pure black, because the words stand there.
- Six or seven lines of typing cross it, rising a little to the right, far out of focus: deep blue, soft, broken into words. Nothing can be read in any script.
- The holes: about fifteen, and each of them is a full stop, so each sits at the end of a word on one of the lines. They are real openings and the light behind comes straight through them. Torn, irregular rims, a few fibres lit from behind. They differ as stars differ: two bright ones, several middling ones, many that are hardly more than pinpricks. The lens gives the brightest a small soft halo. No spikes, no rays, no glitter.
- Three of them stand in a row, close together and evenly spaced: she typed three dots because she didn't know how to go on. They look like the belt of Orion.
- The dried blot of the opening shot lies among the lines: long and low, darkest in the middle, its shore running out into fine points along the fibres. Dark blue, like an island at night or a bank of cloud.
- No hand, no edge of the sheet, no window frame.
Take 1 and 2: as described. Take 3: closer, fewer lines, larger holes, one sees the torn paper at the brightest one. Take 4: the strongest, quieter and truer. Take 5: a rival to all of them, darker, in which one sees almost nothing but the stars and the belt, and only after a while the lines.
Say in the report which one you would put on the largest screen there is, and why.

The second:

She typed all night, and hit the full stops so hard that they went through the paper. Now the sheet is held up against a window in the dark, and the light comes through the holes. The heading beside the picture says: "An angry full stop goes right through the paper." It has to be a night sky first, and only then a page.

The FIRST attached image is right in almost everything: the darkness, where the holes are, that no two are alike, and the three in a row, which look like the belt of Orion and are three dots she typed because she didn't know how to go on. What is wrong with it: one hardly sees that it is a page, and the two brightest holes are little stars with six points, like something cut out with a punch.
The SECOND image has the paper that belongs behind them: its faint glow, its clouds, the soft blue lines of typing, the blot like an island.

TASK 1: three EDITS of the FIRST image, each made from the original in a separate call. The light behind the sheet has become a little stronger, and nothing else has happened. Every hole stays exactly where it is, pixel for pixel.
- The paper glows as faintly and unevenly as in the SECOND image, stronger towards the right, with real fibres and clouds in it. The left 40 percent stays black.
- Seven lines of typing cross it, rising to the right with the slant of the three holes in a row: deep blue, soft, far out of focus, broken into words. They lie so that every hole sits on one of them, at the end of a word. Nothing can be read in any script.
- The dried blot lies where the faint one lies in the FIRST image, but larger and darker, long and low, its shore running out into fine points: deep blue.
- The two brightest holes are tears, not stars: irregular, longer than they are wide, unlike each other, with a few fibres hanging into the light. No points, no hexagons, no symmetry. A small soft halo around them, no spikes and no rays. The three in a row are small, round and nearly alike.
TASK 2: two takes of the same picture photographed from nothing, with the holes where the FIRST image has them and the paper of the SECOND.

Ink is deep royal blue (hue about 222 degrees), never violet or purple. Reject every take with a swirling, wormy or embossed texture, and every take in which a hole has the shape of a star.
Save the edits as take-1 to take-3 and the new photographs as take-4 and take-5. Say in the report for each edit, honestly, whether the holes register with the original, and which picture you would put on the largest screen there is.

The third:

She typed all night, and hit the full stops so hard that they went through the paper. Now the sheet is held up against a window in the dark, and the light comes through the holes. It has to be a night sky first, and only then a page.

The FIRST attached image is the picture. The darkness is right, the faint glow of the paper is right, the two bright tears with their soft halos are right and look like far galaxies, the three small ones in a row look like the belt of Orion, the blot lies there like an island. Keep all of that.
Only one thing is wrong with it: the holes are full stops, so they have to sit on the lines of typing, at the end of a word, and most of them float between the lines. The SECOND image has lines that run through its holes, broken into words of different lengths. Its bright holes are wrong: they look like insects.

TASK: four EDITS of the FIRST image, each made from the original in a separate call. Every hole, every halo, the blot, the paper, the light and the darkness stay exactly where and as they are, pixel for pixel. Only the lines of typing are moved: seven lines, rising to the right with the slant of the three holes in a row, evenly spaced as typed lines are, so that the three in a row lie in the middle of the height of one line, at its end, as the three dots of a sentence that breaks off; and so that each of the two bright tears and the other larger holes lie on a line too, right after a word. The lines are deep blue, soft and far out of focus, words of three to nine letters with a gap of one letter between them. Nothing can be read in any script.
No new holes. No fibres that look like legs. Never violet.
Say in the report for each edit whether the holes register with the original and how many of the larger holes lie on a line, and which one you would take.

## door.jpg

The bridge from the typewriter to the app, and the one picture in which one sees whom she writes to. The
line of light is what the app's caret looks like, and the caret comes right after it. Two ideas, four
takes of each. This is the first take of the first idea. Codex threw it away because the line leans by
less than half a degree, so `photographs.py` sets it upright, and gives the light the caret's blue. In
the rival, one saw the end of a bed and a football, and had to guess that somebody was asleep. A
telephone shows the right half of the same picture.

The first image is `shoe.jpg` and the second `lid.jpg`:

THIS TASK: a shot that is missing from the film. The FIRST image is the end of the same film, the hall of their flat in the morning. The SECOND is her hand on her laptop, for the light and the grade.

The story: a mother shouted at her twelve-year-old son. She was afraid for him. Now it is the middle of the night and he is asleep. In the next room she has hammered an angry letter on her father's old typewriter, and it is a wonder that it hasn't woken him. So she has opened her laptop instead, because nobody hears that. We are in his room. The page says beside this picture: “The typewriter would wake her son.”

WHAT ONE SEES, IN HALF A SECOND: a dark bedroom, a door left ajar, one thin upright line of light, and somebody small asleep.

1. THE LINE OF LIGHT. The camera stands inside the dark room, low, beside his bed, about as high as the mattress, looking across him to the door. The door is almost closed. Between its edge and the frame is a gap as wide as a thumb, and through it comes the only light there is: the cold, pale blue light of a laptop screen in the next room. So one sees a thin, straight, perfectly upright line of light in the dark, about half as high as the picture. It is the brightest thing in the picture and the first thing one sees. It is quiet, it has clean edges, it doesn't glow, and nothing can be seen through it. It stands between 66 and 70 percent of the width.
2. WHAT IT FALLS ON. From the gap a narrow band of the same light lies across the old floorboards, widens a little as it comes nearer, crosses one boy's sock that lies where he dropped it, climbs the side of the bed and passes over the blanket. Everything outside the band is almost black, and one can still just feel the room in it.
3. THE BOY. He is only a shape: somebody small, curled up on his side with his back to us, entirely under a thick old wool blanket pulled up to his ears. A little dark, untidy hair on the pillow is all there is of him: no face, no skin, no arm, no foot. The blanket has the soft weight of a real one, with a worn satin edge. He sleeps safely. The band of light crosses the blanket and just doesn't reach the pillow, because somebody took care of that.
4. THE ROOM. It belongs to a boy in a poor, clean, old flat. An ordinary flat painted door, an old round handle, a skirting board with a chip in it. At most one thing that says a boy of twelve lives here, hardly visible: a football against the wall. No posters, no toys in a row, no lamp, no window in the picture, no screen, no pictures on the wall, no stars on the ceiling.
5. FRAMING. Landscape 16:9. The left 48 percent of the frame is only dark wall and dark air, nearly black, because words stand there. The bed and the boy lie along the bottom right, low, so that the door has the height of the picture to itself.
It must feel like love and like silence. Never uncanny, never a thriller: no figure in the gap, no shadow of anybody, no open darkness that something could come out of. One wants to lower one's voice.

TASK: four takes in landscape 16:9, each with its own call, photographed from nothing, each from a slightly different height and distance. Do not edit one into the next: edits leave a swirling, wormy texture that no camera makes. Reject and repeat every take in which the line isn't upright and clean, a face, an arm or a foot shows, or somebody stands in the door. Save them as take-1.png to take-4.png.
Then the same photograph for a telephone, portrait 9:16: the upper 45 percent almost black, for words; the line of light in the middle of the height, right of the centre; the band on the floor; the sleeping boy along the bottom. Save it as phone-1.png. Then make it once more, better, as phone-2.png.

## book.jpg

The first image is a take of the same idea from a round that also tried two drops on paper and
a stained handkerchief. The first idea of all, two threads falling through water, looked like a
stock photograph.

The prompt wants one page that stops both stains, and that came out as a line drawn with a ruler. No
liquid ends so. Five more takes let the stains creep on, but none was as good as this one, so
`photographs.py` lets them creep a few leaves further.

The FIRST attached image is the photograph to beat. It stands beside a medieval sentence that weighs the ink of scholars against the blood of martyrs, and concludes: "The better of the two is the truer." An old closed book seen from its edge. Two stains have soaked into its pages, one of blue ink, one of blood gone brown, and both have stopped at exactly the same page. Neither went further.

TASK: four takes of one landscape 16:9 photograph, photographed again from nothing. Do not edit the first image: edits leave a swirling texture that no camera makes.
- Make the idea clearer at first sight and truer on a second look. Both stains came in from the top cover and ran down through the pages, dark where they entered and paler as they went, following the paper sideways between the leaves. They have different outlines, as two real liquids do, but equal weight and equal depth: the same single page stops both, and below it every page is clean.
- The ink is ink blue, deep and slightly violet at its thinnest, never black. The blood is old, dark red-brown, dry, dignified, never bright, never dripping. No wound, no weapon.
- A very old, heavy, much-read book with uneven hand-cut pages and a worn dark cloth or leather cover without any lettering. On a dark wooden table, in one weak cold light from a window before dawn.
- The book enters from the right and fills the right 60 percent of the picture. The left 40 percent stays almost black, so that text can stand in it.
Takes 1 and 2: as described. Takes 3 and 4: take the strongest and make it quieter, heavier and more real.

## lid.jpg

The third round, take 2. The laptop in the first could not be built: its keys ran all the way to the
front edge. In the second the lid floated, and a fresh reader saw it at once. The FIRST image is that
second one. `photographs.py` makes the ink on her finger as blue as the rest of it, cools the wood of
the table and gives it some room under the laptop.

The FIRST attached image is the photograph on the page now: at night a woman closes her laptop on something that nobody else has read. Its light, its darkness, its hand with a little ink beside one nail, its keys and its very wide format are right, and people love it.

One thing is wrong, and an attentive visitor said it at once: the lid floats. One sees the top of the lid as a flat surface that runs back parallel to the base, so the two never meet. A real lid is held by a hinge at the back of the machine. When it is almost shut, its front edge is a hand's breadth above the palm rest, and from there the lid slopes DOWN and away from us until it meets the base at the hinge, behind the last row of keys. From a camera at the height of the table, a little above the palm rest, looking into the opening, one therefore never sees the top of the lid. One sees: its thin front edge as a dark bar with a hairline of light; under it the dark underside, which is the screen, seen very steeply; under that the keys; and at the left end the lid's side, which runs back and DOWN from its front corner to the hinge, where it meets the side of the base. Seen from the front left, the machine's left end is a wedge lying on its side: open towards us, closed at the back.

TASK: five takes of one very wide landscape photograph (3:1, or as wide as the tool allows), photographed from nothing with the FIRST image as the reference for light, darkness, hand, sleeve, keys, trackpad, table and framing. Do not edit it: edits leave a swirling texture that no camera makes.
- An ordinary graphite PC laptop, a few years old, standing on a dark table, seen from the front at the height of the table, a little above the palm rest. The lid is about fifteen degrees from closed, hinged at the back.
- From front to back: the thin front edge of the base; the palm rest with a faint worn sheen and the outline of a trackpad; the space bar, one long key; the rows of keys, each narrower and closer together than the one in front of it; the hinge in the dark, and there the lid begins.
- The only light comes from the screen inside the wedge, cold ink blue-white. The screen itself is seen from its edge and shows nothing. Its light lies on the palm rest and on the tops of the keys and falls off towards the front. No glowing line, no backlit letters.
- At the right a woman's hand from a loose black woven sleeve presses the lid's front edge down from above, calm, about to close it the last centimetres: her fingertips lie on the front edge itself. Correct anatomy, short natural nails without polish. The tip of the first finger carries blue ink from a leaking pen, worked into the skin beside the nail, half washed off: a smudge, never a pattern, never paint.
- Above the lid's front edge there is only the dark room and her hand. No surface.
- Everything else is black. The left quarter of the picture stays black and empty.
- No letters on the keys, no logo, no sticker, no port.
Takes 1 and 2: as described. Take 3: the camera a little further to the left, so that the wedge at the left end is plain to see, and the lid visibly meets the base. Take 4: the camera a little lower, the opening narrower, less to see. Take 5: the strongest of them, quieter and truer.
Say in the report, for each take, where the lid meets the base, whether any of the lid's top can be seen, and whether the machine could be built.

## charcoal.jpg

The fourth round, take 5. Until then the writing looked Latin. The drawing that is attached here as the
second image was made from the letter Ibn ʿAbd al-Hādī quotes (*al-ʿUqūd al-durriyya*, p. 438), set in
Amiri without its dots and laid in the picture's perspective. The lines on the stone hold no name of
God. That he went on across the stone is the picture's invention.

In 1328 a scholar was imprisoned in the citadel of Damascus. By order of the sultan everything he had was carried out of his cell. No book was left, no sheet of paper, no inkwell, no pen. After that, when he wrote to his companions, he wrote in charcoal.

The FIRST attached image is the photograph on the page now. Its idea, its framing, its light and its stone are right: the sheet is full to its edges, and the writing goes on over the bare stone until the charcoal runs out. One thing is wrong, and it ruins the picture for everybody who reads Arabic: the writing is Latin cursive, joined in loops and leaning to the right. He wrote Arabic, from right to left.

The SECOND image is a drawing, not a photograph. It shows what is written and where: the words of a letter he really sent, line by line, in the perspective of the first image. Quick scholars of his time left out the dots of the letters, so there are none, and there are no vowel marks. The words are real, so this is not invented Arabic. Keep their shapes and their places. Only the letters in the drawing are a printer's. His were a hand's.

What the writing looks like in the photograph: the quick, practised hand of a fourteenth-century scholar, who has written since he was a child and has no time. Every line starts flush at the right margin and ends raggedly at the left, where the last words crowd and climb. Long flat strokes ride on the line. Alif and lam stand up straight. Under the line hang wide open bowls, and the tails swing out to the left beneath the next word. The stick was a burnt twig: broad and grey where it lay flat, thin and black where its edge caught, broken where it skipped over the ribs of the paper. Here and there the side of his hand has dragged over a line and half wiped it away. No dots, no vowel marks, no loops of joined Latin letters.

It has to be recognised as Arabic handwriting in half a second, and stay too soft to read: the plane of focus is a thin strip across the stub of charcoal and the stone beside it. The lower lines of the sheet are just out of it, the upper ones dissolve.

TASK 1: three EDITS of the FIRST image, each made from the original in a separate call. Sheet, folds, torn edge, shadows, stone, the stub of charcoal, light and framing stay in exactly the same place, pixel for pixel. Only the writing changes, on the sheet and on the stone.
TASK 2: three takes photographed from nothing, with the first image for everything but the writing and the second for the writing. Reject every take whose paper or stone shows a swirling, wormy texture. The left third stays dark stone, simple enough for text to stand in it. The last line on the stone starts at the right and stops halfway, and exactly where it stops lies the stub of charcoal, almost nothing left of it.

No figure, no hand, no chains, no candle, no quill, no frame, no ornament. It should look like something one finds.
Save the edits as take-1 to take-3 and the new photographs as take-4 to take-6. Say in the report, for each: would somebody who grew up with Arabic take the writing for a real old hand, or would they see at once that a machine drew it? Name the letters that are wrong.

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

## ribbon-dry.jpg and ribbon-lamp.jpg

Her line lies on the sheet under the ribbon already, all but its full stop. `photographs.py` takes it from
`tracks.jpg`, because somebody saw a full stop fall where there were no words.

Somebody who read the page noticed that the typewriter came back over a lake that was still wet, in
the window's cold light, right after the words had said that her lamp was lit. So here it is hours
later. These are plate 1 and lamp 3. `photographs.py` takes only their light: the paper, the ribbon and
the hammer are those of `ribbon.jpg`, and the lake has dried to the stain that `tracks.jpg` has. The
second image was the finished `tracks.jpg`.

THIS TASK: a photograph the page already uses comes back a second time, hours later. It is the last hour of the night, and then day breaks.

The FIRST image is that photograph: the type hammer of an old typewriter, and its ribbon soaked in blue ink, over a sheet of paper on which a pen has left a lake of wet ink. It is lit by the cold light of a window.
The SECOND image is what it will dissolve into on the page: the same sheet from the same camera at daybreak. The lake has dried, a line has been typed, and the cold blue morning comes from the right.
Between the two something is missing. The words on the page say: “The last lamp in the building is hers.” So before the morning comes, we see the hammer and the ribbon by the light of that lamp.

TASK 1, “plate”: two EDITS of the FIRST image, each made from the original in a separate call. The lake of ink is gone, and so is the thin thread of ink that hangs from the ribbon down to it. In their place lies the same paper as around them: the same tone, the same fine fibre, dry, clean and even, with nothing on it but the faint soft shadow of the ribbon and of the hammer. Hammer, ribbon, the row of other hammers at the right, horizon, light, black sky, camera and framing stay exactly where they are, pixel for pixel. Save them as plate-1.png and plate-2.png.

TASK 2, “lamp”: three EDITS of the better plate, each in a separate call. Nothing in the picture moves, not by one pixel: only the light is another. The window's cold light is gone. All the light there is comes from one small old desk lamp with a weak bulb under a cloth shade, standing out of the frame at the left, about a metre away and a little above the sheet.
- Its light runs low across the paper from the left. The sheet is warm and dim at the left edge and falls off steadily into near-darkness at the right edge.
- The left faces of the hammer's block and arm catch it as a soft warm line. Their right sides sink into the dark. The other hammers at the right are only a hint.
- The ribbon stays blue, darker and deeper than before, and its wet weave catches a few small warm points where the block hangs over it.
- The far edge of the sheet disappears softly into a black sky. There is nothing in the sky.
- The colour is that of paper under an old bulb, seen by a camera set for the night: a muted, brownish, tired amber. Never orange, never golden, never cosy. No lamp in the picture, no glow in the air, no rays, no bokeh, no flare.
It is quiet and a little lonely: somebody is still awake.
Save them as lamp-1.png to lamp-3.png.

TASK 3: one take of the best lamp picture photographed from nothing, with that picture as the reference, so that no swirling, wormy texture is anywhere. Same camera, same places. Save it as lamp-4.png.

Say in the report which plate and which lamp picture register best with the first image, and where they don't.

## tracks.jpg and tracks-dawn.jpg

The third round. The sheet is take 5 and the dawn above it take 4. `photographs.py` lays the hole
under the pen's point and the horizon on the pen's horizon, gives the line the pen's ink and its paper
half of the light it had in the evening, and leaves the pen's lake under it, dried. Two people took the
hole for anger in a letter that says sorry, so the script closes it with the paper beside it and sets a
full stop in ink there. The first attached image is `pen-early.jpg`, and the drawing
was made with the pen's own camera, so the line lies on the sheet as she would have typed it.

The house rule against lettering that can be read does not hold for the typed line in this picture. Its words are part of the story and have to be right.

The story so far: for years she has put off a letter to her son. All night a pen stood on this sheet and its ink ran out into the paper. Then she typed. This is the picture just before the last one: the same sheet from the same camera, at daybreak, and what she typed crosses it. The page dissolves from the typewriter's hammer, which stands where the pen stood, into this picture. So the hole of the full stop has to lie exactly where the point of the pen is.

The FIRST attached image is the sheet: the camera, the horizon, the light, the paper and its fibres are right and stay as they are.
The SECOND is a drawing of the geometry, not of the look: the line "I said it badly." as this low camera sees it, letter by letter, with the full stop under the point of the pen. Position, size, spacing and perspective of every letter are exact. Its flat grey, its black and its hard edges mean nothing.
The THIRD is the picture on the page now. Its mood is right: the first blue of the day at the right end of the horizon, the ink still wet at the end of the line, a full stop that went through the paper. Two things are wrong with it: nobody can read the line, so it looks like a mistake, and the hole is as wide as four letters.

TASK 1: three EDITS of the FIRST image, each made from the original in a separate call. Paper, fibres, horizon, light and framing stay in exactly the same place, pixel for pixel. The pen and its small pool are gone without a trace. Instead:
- The typed line, exactly where the drawing has it: I said it badly. Sixteen characters, no more, no fewer, in the plain slab-serif type of an old office typewriter, every letter the width of one cell. Struck into the paper by metal, through a wet cloth ribbon: the ink is deep royal blue (hue about 222 degrees, never violet), uneven, a little filled in at the corners, with the weave of the cloth in it here and there; each letter sits in a shallow dent whose far edge catches the light. One letter was hit harder than its neighbours, one stands a hair too high.
- The ink of "badly" is still wet. It has begun to creep out along the fibres, a pale blue fringe no wider than a stroke, so that the word can still be read.
- The full stop: struck so hard that it went through. A small round hole, HALF A LETTER WIDE and not more, with a fine torn rim whose fibres stand up and catch the light. Blue ink stands in its edge. It is the sharpest thing in the picture.
- Focus lies on the full stop and on "badly". Towards the left the line goes softly out of focus, but the "I" can still be made out.
- Day is about to break: along the horizon at the right a low band of deep cold blue, gone into black before the middle of the picture. The left two thirds of the sky stay empty and black.

TASK 2: one EDIT of the FIRST image that takes the pen and its pool away and adds nothing: the same empty sheet, the same light, the same black sky. Save it as plate.png.

TASK 3: two takes of the picture of task 1 photographed from nothing, with the first image and the drawing as references, so that the paper has no swirling, wormy texture anywhere.

Save the edits as take-1 to take-3 and the new photographs as take-4 and take-5. Say in the report, for each: does the line read "I said it badly." letter for letter, does the hole lie where the drawing has it, how wide is it compared with a letter, and do paper and horizon register with the first image. Say honestly which one looks like a photograph of a real typed line.

## shoe.jpg, shoe-phone.jpg and sheet.jpg

The fourth round. In the second the letter was folded, with typing nobody could read shining through,
and the hall looked like a cabin's. Somebody who saw the page for the first time took the letter for
something much worse than an apology, so now it can be read. In the third the shoe was torn and the
floor dirty, and somebody else feared for the boy. A round with her sleeping hand at dawn was left out
for the same reason.

The shoe is take 4 and the telephone's is its second take. The first image is the shoe of the round
before, and the second `tower-dawn.jpg`. `photographs.py` lays the letter on the blank sheet along its
upper edge and its folds, and darkens the door towards its top:

THIS TASK: the last shot of the film. It exists already (the FIRST image). It is strong, and it has one serious fault.

The story: a mother shouted at her twelve-year-old son. She was afraid for him. She spent the night trying to write to him, first with a pen, then on an old typewriter. Now it is morning, and the letter stands in his shoe by the front door, where he will find it before school. The last thing she writes in it is “Eat something before you go.”

THE FAULT. The shoe in the first image is torn, its lining hangs in threads, the floor is gritty and the paint is falling off the door. People who saw it thought that the boy had died, or that the place was abandoned. It has to be the opposite: a home where somebody looks after somebody. It is poor and old, and it is clean. In ten minutes a boy comes running down this hall.
The SECOND image is the building they live in: an old concrete apartment block with many families.

What one sees:
1. THE SHOES. A pair of a boy's plain dark canvas lace-up shoes. They have been worn every day for a year: the canvas is a little faded and creased where the foot bends, the rubber edge is scuffed. They are whole: no hole, no tear, no fray, no loose thread, no dirt. His mother has put them side by side, straight, laces loosened so that he can step right in. The near one holds the letter and is sharp. The other stands right beside it, half behind it, a little softer.
2. HIS SCHOOL BAG. Packed, zipped and heavy, a plain dark cloth backpack leans against the wall just behind the shoes, on the right, out of focus and dim. One recognises it as a schoolboy's backpack in half a second, by its rounded top, its zip and one padded shoulder strap that hangs down. No logo, no label, no print, no charm. It never competes with the letter.
3. THE HALL. The narrow front hall of a flat. A swept floor of old plain linoleum, dull, with a faint soft shine from years of mopping. A flat flush front door in old dark paint, whole, a little rubbed along its foot. Under the door a thin line of cold daylight, coming in from the left edge.
4. THE LIGHT. The first daylight of a clear morning. It comes from the left, low, along the floor, from the line under the door and from a kitchen window somewhere beyond the left edge. Cold and blue, soft, and there is a little more of it than in the first image: day has come. It falls on the letter from the left.
5. THE LETTER IS BLANK, and it belongs in the photograph. One sheet of soft, thin cream letter paper, about 10 by 15 centimetres, upright (portrait). It stands in the near shoe with its lower quarter inside it, leaning back against the tongue, its face turned to the camera. In the first image it looks like a card pasted onto the picture. It must not: it is paper, thin and a little limp. It bows gently from side to side, so its upper edge is a shallow curve and not a ruled line. Two soft fold lines cross it, and each third leans a little differently. The left part catches the daylight, and it falls off visibly towards the right edge, which is almost a third darker. Its foot is in the shadow of the shoe. A soft shadow of the letter lies on the tongue and the laces behind it. It is dim, no brighter than paper is in a dark hall at daybreak.
There is NOTHING on it: no writing, no lines, no stain, no mark, no shadow of writing. Her words are photographed onto it afterwards. All of its three visible edges are in the picture.
6. FRAMING. The camera is low, close to the floor, about seventy centimetres away. The letter is about a quarter of the frame wide and stands right of the middle, between 58 and 86 percent of the width. The left 45 percent of the frame is only the dark door, the line of light under it and the bare floor: words stand there.

TASK: six takes, each with its own call, photographed from nothing. Do not edit the first image: edits leave a swirling, wormy texture that no camera makes. Reject and repeat every take that shows it, whose paper has any mark on it, or whose shoe is torn.
Takes 1 to 3: landscape 16:9 as described, each from a slightly different height and distance. Take 4: the strongest of them, quieter and truer. Save them as take-1.png to take-4.png.
Then the same photograph for a telephone, portrait 9:16: the shoe with the letter in the lower half and rather large, the bag behind it, the dark door filling the upper half, the line of light under it. Save it as phone-1.png. Then make it once more, better, as phone-2.png.
It must be found, not arranged. Never sweet, never sad: an ordinary school morning, and somebody has been up all night.

Her letter is take 3: the typing of take 4 is more worn, but too faint at this size. The first image is
a drawing with every line in its place, and the second the letter of the round before:

THIS TASK is the one exception to the rule about lettering: here every word has to be read, and spelled exactly.

A mother shouted at her twelve-year-old son. She spent the night trying to write to him. She began with a fountain pen, wrote the salutation, and then the nib rested on the paper for an hour, until its ink had run out into it. So she put the same sheet into an old mechanical typewriter and typed the letter across the dried stain. Last of all she took the pen again and wrote two lines under it by hand.

The picture is that sheet, photographed from straight above, flat, filling the frame from edge to edge. It is a sheet of old, soft, thin, cream letter paper, about 10 by 15 centimetres, upright, with two faint fold lines across it and a little of the paper's own unevenness. Even, soft, cool daylight; no shadows of objects, no desk, no hand, no pen. Portrait 2:3, the largest size.

The FIRST image is a drawing of where everything stands: follow its layout, its line breaks, its sizes and its margins exactly. The drawing's fonts mean nothing.
The SECOND image is an earlier version of the same letter, and it is right in everything but its words: the same paper, the same woman's handwriting, the same typewriter, the same ink, the same stain and the same small hole. Keep all of that.

What stands on the sheet, from top to bottom:
1. By hand, with the fountain pen, in royal blue ink:  To my son,
2. Typed, in faded blue ribbon ink, all letters equally wide, four lines:
   I said it badly.
   I was afraid for you,
   and the fear did the
   shouting.
3. By hand again, with the same pen and the same hand, in the same royal blue ink:  These words are mine.
4. Under it, after a gap, by hand, a little smaller and quicker, as something she thought of at the door:  Eat something before you go.

The hand: a grown woman's ordinary, quick, joined-up handwriting. Small, upright, a little tired, not pretty: nothing of calligraphy, no flourishes, no loops for show. Darker where the pen slowed, paler where it hurried. The last line leans a little upward and is written faster than the others.
The typing: an old portable with a tired ribbon. Some letters are darker because the key was hit harder, some a little above or below the line, one or two filled in. Never a computer font, never perfect.
The stain: under the end of the first typed line, about 15 by 18 millimetres. The ink ran along the fibres and dried: a pale blue wash with a darker shore and fine feathered points, transparent, so the typed word on it is perfectly readable. The full stop after "badly" was struck so hard that it is a small round hole through the paper, in the middle of the stain.
Nothing else is on the sheet: no other word, no crossing-out, no signature, no date, no lines, no logo.

TASK: four takes, each with its own call. Check every letter of every word after each take. A take with one wrong, missing or doubled letter is thrown away and made again. Take 4 is the best of them, truer: the handwriting less even, the typing more worn. Save them as take-1.png to take-4.png.

## hand.jpg

What she writes with her pen. It is lifted off its paper and set large on the page, and small on the letter in
the shoe, where it takes the place of the hand of `sheet.jpg`, which looked like a font at that size. From top
to bottom: takes 8, 2 and 6. A second session asked for the same without the Arabic, and its hand was quicker
and prettier, and could have been anyone’s. The attached image was `sheet.jpg`. The shared prompt was cut down to its
first paragraph:

THIS TASK is the one exception to the rule about lettering: every word here has to be read, and spelled exactly.

A mother has been up all night with a letter to her twelve-year-old son. Near morning she takes her fountain pen and signs it with one line. Under it, when she has already put the cap back on, she thinks of something and writes one more. Those lines will stand very large on the last page of the site, lifted from the paper, in blue ink on black. They are the last thing a visitor sees, and the whole story leads up to them. Somebody has to believe at once that a hand wrote them, tonight, for one person.

The attached picture is an earlier version of the letter. Its words are right. Its handwriting is what is wrong: it looks like a font that imitates handwriting. Every e is the same e, the letters are evenly spaced, the line is ruler-straight and the strokes all have one weight. Keep nothing of it but the words and the royal blue ink.

WHAT THE HAND LOOKS LIKE
An ordinary grown woman's quick everyday handwriting, the one she writes shopping lists and school notes in. She learned to write Arabic first and these letters second, at another school, in another country: so they are a little upright and careful, rounder than a native hand, more often unjoined, with a firm pressure and some strokes made in the unexpected direction. Joined up where the pen was in a hurry and broken where it was not: some letters are joined, some stand alone. No two e's are alike, nor two s's. Small letters differ in height, the spaces between the words are not equal, and the line drifts a little. It stands almost upright. A little tired. It can be read at once. It is not pretty: nothing of calligraphy, no flourish, no loops for show, no swash on the T, no underline.
THE INK is what a wet fountain pen with a medium, slightly worn nib leaves: thinner on the upstrokes, broader where she pressed, pale and transparent where the pen hurried, dark where it slowed or changed direction, with a small pool where a stroke ended and the pen rested. One stroke has run a little dry. The full stop is a round, wet, dark drop: she stayed on it for a moment.

HOW IT IS PHOTOGRAPHED
Straight from above, perfectly flat, in even daylight, like a scan: plain smooth white writing paper, no texture, no lines, no folds, no shadow, no edge of the sheet, no desk, no pen, no hand. The one line of writing fills nine tenths of the width of a landscape picture and stands in its middle. Nothing else is in the picture.

TASK: eight pictures, landscape, the largest size, each with its own call. Check every letter of every word after each one: a picture with a wrong, missing or doubled letter is thrown away and made again.
take-1.png, take-2.png, take-3.png: the line  These words are mine.  Three different attempts at the hand. After each, say what still looks like a font, and mend it in the next.
take-4.png: the best of them, truer.
Then the same woman, the same pen and the same hand as in take-4 (attach it):
take-5.png: the line  Eat something before you go.  written quicker, smaller and more carelessly than the line above it, rising a little towards its end.
take-6.png: the same once more, better.
take-7.png: the line  To my son,  written slowly, hours earlier, with a hesitation before the last word. It ends in a comma.
take-8.png: the same once more, better.
