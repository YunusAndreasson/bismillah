# The photographs · 2026-12-23 and 24

Made with Codex's image generation (`codex exec -m gpt-6.3-astra` with its highest reasoning
setting, its built-in tool), several takes of each. These are the chosen takes as high-quality
JPEGs. `scripts/photographs.py` finishes them into `src/assets/photographs/`: it brings every
black to the page's, and in the pictures by day the white, fades the cut edges, gives every picture one blue ink and one grain, and
makes the tower's frames and the two films of ink that moves. Run it again after changing a
picture.

The page begins with two of them, seen from one camera: a pen rests too long on an empty sheet, and
turns into a typewriter over the same lake of ink. Then the camera goes down to that ink, until it fills the
window. The light of a laptop falls through the door of a
sleeping boy, a letter is cried on, and a page full of angry full stops is held up to a window. Near the
end a lamp is lit, by its light the typewriter comes back with one line typed across the first sheet,
its full stop falls as day breaks, and the letter stands in the boy's shoe, with the blot from the
beginning on it, signed by hand. After it, for the visitor, it gets light: the pen waits over a new sheet, and
a hand holds the ink stick the way one holds a pen.

What worked:

- Ask first for three ideas that differ in what one sees, two takes of each. Then attach the
  best take, say what is wrong with it, and ask for a rival that beats it.
- Ask for the picture again from nothing, with the best take as the reference. An edit leaves a
  fine swirling texture on skin, paper and wood that no camera makes. Edit only for light and
  colour, or to make a matched pair. Look at steel at full size too, even in a picture made from nothing.
  Where the curls stay, `photographs.py` takes them away (`brushed`, `blue_hour`).
- An edit lies on its original to the pixel. So where one thing has to change and nothing else,
  take that thing from the edit and all the rest from the original (`ribbon.jpg`). That thing can be
  the light alone (`ribbon-lamp.jpg`).
- Small words come out wrong. Photograph the thing blank, photograph the words alone from straight
  above, and let `photographs.py` lay one on the other (`shoe.jpg`, `typed.jpg`, `hand.jpg`). What
  stands large on the page is the same scan, so her words are the same letters wherever one sees them.
- A thing that only moves a little needs no second photograph. The fallen hammer is the hanging one,
  turned and lowered with its ribbon (`struck` in `photographs.py`), so every thread and rust spot is
  the same and it reads as one movement.
- Handwriting asked for as handwriting comes out as a font. Say who writes, at what hour, in what mood,
  and how the pen runs dry (`hand.jpg`). Ask for the nib as well, broad on the way down and a hair on the
  way up: two readers took strokes of one width for a computer's.
- When somebody says that a picture looks painted, ask for the camera: its lens, its film speed, how long
  it was open, and what one can still make out where the light doesn't reach (`door.jpg`).
- Tell it the story and what has just happened, not only what is in the frame.
- Where words have to be right, draw them in the picture's perspective from real type, attach the
  drawing, and say that only its geometry counts (`typed.jpg`, `charcoal.jpg`). Without a drawing it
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

## lake.jpg

Where the camera arrives when it goes down into the ink, and the one time that blue fills the window. This is
take 3, in which the ink lies thinnest: the others were darker and wetter, and the first thing one saw in them
was black. `photographs.py` deepens it, because as it came it looked like blue paint. The window that lies in
it is covered by the app's page. The first attached image was the finished `ribbon.jpg`, and the second a rough
drawing of the movement when half of it is done.

THIS TASK: the camera goes down into the ink.

The FIRST image is a photograph the page already uses: the type hammer of an old typewriter over a sheet of paper on which a pen has left a lake of wet blue ink. A window is reflected in the lake.
On the page the camera now moves down into that reflected window. As it goes it rises over the lake, until it looks straight down on it, and the pale window turns into a page of white paper on which somebody types a letter. The SECOND image is a rough mock-up of that movement when it is half done. We lay the white page there ourselves: never draw it.
What is missing is the place where the movement ends: the same lake of ink from straight above, very close, sharp and rich, filling the frame. It is the one moment in the whole film in which blue fills the screen.

THE PICTURE. Nothing but ink, and the paper it has run into. No pen, no hammer, no ribbon, no hand, no page, no table.
- The camera hangs straight above the sheet, a few centimetres away, with a macro lens. What lies in the plane of the paper is sharp from edge to edge.
- The ink fills nearly the whole frame. Its shore is seen towards the corners and along parts of the edges, mostly left and below: long inlets and fine points where the ink ran along the fibres, and a pale fringe where only the water went. There one sees the paper, blue-grey in the night, every fibre of it.
- From the shore inwards the ink becomes deeper step by step: a clear, luminous royal blue where it lies thin on the paper and the fibres still show through it, then a deep blue, then nearly black where it stands wet. The blue has to be the first thing one sees.
- The middle, two thirds of the width and three quarters of the height, is calm and deep: that is where our page will lie. The window lies there on the still surface, four soft panes with the shadow of the bars between them, upright and level, pale and out of focus, no brighter than in the first image.
- The wet surface is alive: a skin of light along the edge where the ink stands higher than the paper, one or two fibres that lie on it.
- The light is that of the first image: a cold window at night, from the left. Honest and dim, but the blue is clear. Ink is royal blue, hue about 222 degrees, never violet, never turquoise.
It must never look like paint, like smoke or dye in water, like a galaxy, a map, a coastline seen from a satellite, marble or a wallpaper. It is a drop of ink on letter paper, seen by somebody who has bent down very close to it.

TASK: six takes, landscape 16:9, each with its own call, photographed from nothing.
Take 1: as described. Take 2: closer, so that single fibres at the shore are as thick as a finger. Take 3: the ink lies thinner, and more of the frame is clear blue than black. Take 4: the shore comes in from the left and the right, and top and bottom are ink. Take 5: the best of the four, made truer. Take 6: an EDIT of take 5 from which the reflection of the window is gone: the middle is only still, deep ink, and nothing else in the picture changes by one pixel.
Reject any take whose paper has a swirling, wormy or embossed texture. Say in the report which one you would let fill the largest screen there is, and why.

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
line of light is what the app's caret looks like, and the caret comes right after it. The first prompt
below found the picture. Somebody who saw it on the page said that it looked painted, so the second asks
for a rival, with that first picture attached for where things stand, and this is its take 5.
`photographs.py` sets the line upright, which leaned by half a degree, gives the light the caret's blue,
lets a little more of it reach the floor and the folds of his blanket, and keeps it off the wall that the
words stand on. A telephone shows the right half of the same picture.

For the first, the attached images were `shoe.jpg` and `lid.jpg`:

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

The rival:

THIS TASK: a rival for a picture that is already good.

The FIRST attached image is on the page now. A twelve-year-old boy is asleep. His mother shouted at him in the evening, and he went to bed without saying goodnight. In the next room she has just opened her laptop, and its light comes through the gap of his door: one thin, perfectly upright line, and from its foot a narrow band of light across the floor and over his blanket. The words beside it are: “He went to bed without saying goodnight. The typewriter would wake her son.”

It works: people feel it at once. Its fault, in the words of somebody who saw it: “looks painted, unlike the rest”. They are right. The wool is drawn, the wall is a flat gradient, the darkness is clean and empty, the light has hard edges as in a computer game.

Photograph it again from nothing, with the first image only as the reference for what stands where. A real bedroom, a real night, a real camera: a full-frame body on a low tripod beside the bed, a 35 mm lens at f/2, ISO 6400, a third of a second.
What makes it a photograph:
- One light only: the light through the gap. It falls off with distance. It is brightest on the edge of the door and on the floor right behind the gap, and spreads softly to both sides, because the screen behind the door is a broad source and not a point. It catches fibres, dust on the floorboards, the worn edge of the blanket, the fine hair at the back of his head.
- What it does not reach is dark, but not empty: one can just make out the panel of the door, a scuffed skirting board, a school shirt hanging on the handle of a wardrobe, the wall's old paint. Shadows are blue-black with real, fine, uneven grain.
- The blanket is an ordinary old woven one that has been washed a hundred times, with the weight of a sleeping body under it: a shoulder, a hip, a bent knee.
- Focus lies on the boy's shoulder and the blanket. The door is a trace softer, but the line of light stays sharp and thin.
What stays: the door is ajar by a finger's width, and the line of light is exactly upright, from the floor to the lintel, a little to the right of the middle of the picture, about two thirds of the way across. The boy lies in the lower right with his back to us: one sees the back of his head, short dark hair, his neck and shoulder, never his face. He is warm and safe, and he is asleep. The left two fifths of the picture are dark and quiet, because words stand there. One sock on the floor. A football may stand in a corner; if so, it is barely seen.
Never spooky, never sad, never cosy.

TASK: five takes, landscape 16:9, the largest size, each with its own call, photographed from nothing. Do not edit the first image. After each take look at it at full size and ask one question: would a picture editor believe that somebody stood in that room with a camera? Throw away every take with drawn-looking cloth, a swirling, wormy texture, a hard-edged beam or a visible face. Save them as take-1.png to take-5.png, and say honestly whether any of them beats the first image.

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

Somebody who read the page noticed that the typewriter came back over a lake that was still wet, in
the window's cold light, right after the words had said that her lamp was lit. So here it is hours
later. These are plate 1 and lamp 3. `photographs.py` takes only their light: the paper, the ribbon and
the hammer are those of `ribbon.jpg`, and the lake has dried to the stain that `tracks.jpg` has. Her
line lies on the sheet already, all but its full stop, because somebody saw a full stop fall where there
were no words. The second image was the finished `tracks.jpg`.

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

The third round. The sheet is take 5 and the dawn above it take 4. `photographs.py` lays its horizon on
the pen's, gives its paper half of the light it had in the evening, and leaves the pen's lake in it,
dried. The typing in the photograph was ragged, and its full stop was a hole, which two readers took for
anger in a letter that says sorry. So the script closes the paper over all of it, with fibres from
further along the same rows, and lays the line there again from `typed.jpg`, in the perspective of the
drawing. Its full stop is round and in ink, and it lies under the pen's point. The first attached image
was `pen-early.jpg`, and the drawing was made with the pen's own camera, so the line lies on the sheet as
she would have typed it.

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

## shoe.jpg and shoe-phone.jpg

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

Her letter is no photograph of its own. `written` in `photographs.py` puts it together from `hand.jpg`,
`typed.jpg` and the lake that the pen left, so every word on it is one that the visitor has seen her
write, and the blot is the one from the first picture, seen from above.

## hand.jpg

What she writes with her pen, lifted off its paper: large on the page, and small on the letter in the
shoe. From top to bottom: “To my son,” (the second prompt's take 3), “These words are mine.” (the first
prompt's take 2), “Eat something before you go.” (its take 6) and “Mama” (the second prompt's take 8). A
session that asked for the same without the Arabic gave a hand that was quicker and prettier, and could
have been anyone's. An earlier “To my son,” had strokes of one width, and two readers said it was a
computer's work.

**Somebody's own hand would be better than any of them.** Write the four lines with a fountain pen and
blue ink on plain white paper, photograph them from straight above in daylight, and put them one under
the other in this file. Move the boxes in `HAND` (`photographs.py`) onto them, run the script for the five
`hand-` pictures, `shoe` and `shoe-phone`, and strike her handwriting out of the question about the
pictures in `src/copy.ts`.

The shared prompt was cut down to its first paragraph. The first image was a letter whose hand looked
like a font:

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

The first words, and her name. The first image was the lines from the prompt above, and the second the
“To my son,” that looked drawn:

THIS TASK is the one exception to the rule about lettering: every word here has to be read, and spelled exactly.

A mother has been up all night with a letter to her twelve-year-old son. The FIRST attached image is what she wrote near morning with her fountain pen, and it is right: that is her hand, her pen and her ink. Study how it is made: the steel nib opens on the downstrokes and closes on the upstrokes, so one and the same letter is thick and hairline-thin; strokes start with a small hook or a dot and leave the paper in a taper; some letters are joined and some stand alone; the slant wanders; ink is darker where the pen slowed.

Two more things in the same hand are missing: the first words of the letter, written hours before, and the name at the very end.

The SECOND attached image is an earlier attempt at the first words, and it is WRONG. Two people who saw it said it was a computer's work. They were right: every stroke has the same width from end to end, like a felt pen or a child's font; the edge of each stroke is beaded like a string of pearls; the letters are drawn, not written; and the gap before "son" is a hole, as if a word had dropped out. Keep NOTHING of it.

WHAT IT HAS TO LOOK LIKE
The same woman as in the first image, the same slightly worn medium steel nib, the same royal blue ink. An ordinary grown woman's everyday handwriting. She learned to write Arabic first and these letters second, so they are a little upright and careful, now and then with a stroke made in the unexpected direction. Clear contrast between thick and thin: a downstroke is about three times as wide as the upstroke beside it. Smooth, clean stroke edges, as wet ink on good paper has them, never beaded, never bumpy, never furry. Ink a little transparent where the pen was quick, deep where it paused, a small pool where a stroke ended. No two o's are alike. Nothing of calligraphy: no swash, no loop for show, no underline, no flourish. Not pretty, not childish, not neat. It must be possible to feel the speed of the pen.

THE WORDS
"To my son,"  The three words that begin the letter. She wrote them slowly, because she did not know what came next, but in one go, so they belong together: the space between two words is as wide as one letter o, not more, and the same both times. The line rises a little. It ends in a comma, and there the pen stayed for a moment: the comma is the darkest place.
"Mama"  Her name, as the boy calls her, at the end of the letter. She has signed a hundred notes on the kitchen table with it. Quick, small and joined up, written in one second. A capital M, then a, m, a. No full stop, no line under it, no heart.

HOW IT IS PHOTOGRAPHED
Straight from above, perfectly flat, in even daylight, like a scan: plain smooth white writing paper, no texture, no lines, no folds, no shadow, no edge of the sheet, no desk, no pen, no hand. The writing fills nine tenths of the width of a landscape picture and stands in its middle. Nothing else is in the picture.

TASK: nine pictures, landscape, the largest size, each with its own call and with the FIRST image attached as the reference for the hand (never the second one). Check every letter after each one: a picture with a wrong, missing or doubled letter is thrown away and made again.
take-1.png to take-5.png: "To my son,". Five honest attempts. After each, say what still looks like a font or a felt pen, and mend it in the next. If a take has strokes of even width or a beaded edge, it does not count: make it again.
take-6.png: the best of them, truer.
take-7.png, take-8.png, take-9.png: "Mama".

## typed.jpg

What her typewriter writes, take 3. The page types it one letter at a time, `tracks.jpg` and the lamp's
picture have its first line in the perspective of their sheet, and the letter in the shoe has all four.
The letters came out equally wide, 70.8 pixels each, so the page can uncover them in steps (`TYPED` in
`photographs.py`). The first image was the typing of an earlier letter, and the second a drawing of the
lines:

THIS TASK is the one exception to the rule about lettering: every word here has to be read, and spelled exactly.

A mother has been up all night with a letter to her twelve-year-old son. At six in the morning she types what is left of it on her father's typewriter: an old mechanical portable from the sixties with a tired blue cloth ribbon. These four lines will stand very large on the site, lifted from the paper, in blue ink on black. They are the turn of the whole story. Somebody has to see at once that metal struck them through a ribbon, one key after the other, by a tired hand, and that they are not a font.

The FIRST attached image shows the same four lines as the same machine typed them, small and photographed from afar: that is its typeface, a plain slab-serif office type (pica), and its ink. Keep the letterforms.
The SECOND attached image is a drawing of the layout: which word stands in which line, and how the lines fill the picture. Its font means nothing.

THE FOUR LINES, exactly:
I said it badly.
I was afraid for you,
and the fear did the
shouting.

HOW A TYPEWRITER WRITES
- Every character, also the space, the comma and the full stop, is exactly one cell wide, and all cells are equal. The columns stand straight above one another from line to line.
- Struck by metal through cloth: each letter is a little different every time. Some keys were hit harder: broader, darker, with the counters of a, e and d half filled. Some were hit lightly: thin, broken, with one serif missing. The fine weave of the ribbon shows as tiny pale dots inside the strokes. Here and there the edge of the metal left a faint second outline.
- Two or three letters stand a hair above or below the line, and one leans. The "a" of this machine always stands a little low.
- The strokes are full and strong, so that the words can be read from across a room. The ribbon is tired, not dead.
- The ink is one colour, a deep royal blue, and it sits in the paper: sharp at some edges, with a hair of feathering along the fibres at others. No blur, no glow, no shadow, no relief.
- The full stop after "badly" was struck calmly and firmly: a round, full, dark dot, never a hole.

HOW IT IS PHOTOGRAPHED
Straight from above, perfectly flat, in even daylight, like a high-resolution scan: plain smooth WHITE paper, no texture, no lines, no folds, no stain, no shadow, no edge of the sheet, no machine, no hand. The lines are exactly horizontal. The longest line fills nine tenths of the width of a landscape picture, and the block stands in its middle. Nothing else is in the picture.

TASK: six pictures, landscape 16:9, the largest size, each with its own call. Check every letter, every space and both punctuation marks after each one: a picture with one wrong, missing or doubled letter is thrown away and made again.
take-1.png, take-2.png, take-3.png: the four lines. After each, say where it still looks like a "typewriter font" (every e the same, an even texture laid over it, letters too clean or too evenly worn), and mend it in the next.
take-4.png: the best of them, truer.
take-5.png, take-6.png: only the first line, "I said it badly.", as large as the picture allows (it fills nine tenths of the width), from the same machine.

## morning.jpg and morning-blue.jpg

The first picture again, and the night is over. The page stands still while black, the blue hour and day
dissolve into one another. The day is take 5, photographed from nothing: the edits of the night had kept its
wormy paper. The blue hour is take 1 of its own round, an edit of that day, and lies three pixels too low.
`photographs.py` makes the sheet the page's own white all over, so that only shadows are left on it, and lets the
blue light fall on the fibres of the sheet by day, because the edit's own had curls. The steel had them in
both, so each point of the pen becomes the mean of a stroke along its edges (`brushed`). The attached images
were `pen-late.jpg` and `pen-early.jpg`:

THIS TASK: the last picture of the film. It is the first one again, by day.

The FIRST image opens the page. It is night, and an old steel pen has rested so long on an empty sheet that its ink has run out into a lake. The SECOND image is the same moment two minutes earlier. Then the page tells of one night: a mother sits over a letter to her son, and at daybreak it stands in his shoe. For the whole length of the page everything around the pictures is black.
Now it is morning. The page turns to the visitor and says: “Now write yours.” And for the first and only time the black page becomes white paper.

THE PICTURE. The same camera, as low as an ant, the same framing, the same pen in the same place. But it is day, and the sheet is a new one, and empty.
- The pen is the same old steel nib, dry now, with a little of the night's blue left in its slit and along its edge. Its point is where it was, but it doesn't touch: it waits a hair's breadth over the paper, and its soft shadow comes to meet it there. Nothing has been written yet. One sees that somebody is about to begin.
- There is no lake and no blot, and no mark on the paper anywhere.
- The light is the clear, cool, quiet light of a bright winter morning, from a large window at the far left. It runs low over the sheet, so that one sees its real fibres and the slight unevenness of good letter paper. The paper is white: a soft, slightly warm white, about #F7F6F2 where the light falls on it, never yellow, never cream, never grey, and nowhere burnt out.
- Behind the sheet there is only light. Where the black sky was, there is now the same white, a little softer, and the horizon between them is only a breath. No room, no window frame, no blurred objects, no bokeh.
- The upper left, two thirds of the width and half of the height, is empty and even: large dark blue words stand there. The lowest quarter of the picture is even white paper too, because it runs on into the page under it.
- The steel is the one dark thing in the picture. It has the whole range from bright to nearly black, so that it is as strong here as it was at night.
The rule above that every picture is taken at night, with true blacks, doesn't hold for this one. All the other rules do. It must not look like an advertisement for a pen, like a wedding invitation or like a product on a white background. It is a relief, like opening the curtains after a night without sleep.

TASK: six takes, landscape 16:9, each with its own call.
Takes 1 to 3 are EDITS of the FIRST image: camera, framing, horizon and nib stay in exactly the same place, pixel for pixel, so that night can dissolve into morning. Only the light, the paper and the ink change, and the point is lifted by a hair.
Takes 4 and 5 are photographed from nothing, with the best edit as the reference, so that no swirling, wormy texture is anywhere. Take 6: the best of all of them, made truer.
Say in the report how well each registers with the first image, and which one you would end a film with, and why.

For the blue hour, with take 5 and `pen-late.jpg` attached:

THIS TASK: the same sheet and the same pen, three quarters of an hour before sunrise.

The FIRST image is the last picture of a page: a pen by day over a new white sheet. The SECOND is the first picture of that page: the same pen at night. For the whole length of the page everything has been black. At its end the page stands still, and while the visitor scrolls it gets light: first black, then the picture you make now, then the FIRST image. The three dissolve into one another, so they have to lie on top of each other.

THE PICTURE: the FIRST image, with only its light changed. It is the blue hour of a clear winter morning. The sun isn't up. The one source is the sky in a large window at the far left.
- Everything is lit by that sky, and so everything is blue: the white sheet is a deep, clear blue, like ink that has been thinned with water (hue about 221 degrees, never violet, never turquoise). At the left edge, nearest the window, it is lightest, about #6D8FD6. It falls off across the sheet as real light does, faster at first and then slowly, to about #14234A at the right edge.
- The light runs very low over the paper, lower than by day, so the paper has a landscape: single fibres catch it, small swells of the sheet throw long faint shadows to the right. It has to be a photograph of paper in blue light, never a gradient.
- Behind the sheet there is only dim blue air, a little darker than the paper. The horizon is a breath.
- The pen is nearly black. A thin line of cold light runs along its left edge and into the slit, and a point of light sits on the tip. Its shadow to the right is long and soft, and lies on the sheet in the same place as by day.
- No sun, no warm colour, no lamp, no glow, no rays, no stars, no grain that looks like snow.

TASK: four takes, each with its own call, each an EDIT of the FIRST image itself, never of another take. The camera, the framing, the pen, its outline, its shadow's place and the horizon stay in exactly the same place, pixel for pixel. Take 1 as described. Take 2 darker, ten minutes earlier. Take 3 with the light even lower, so that the paper's surface is what one looks at. Take 4 the best of them, made truer. Say in the report how well each registers with the FIRST image, and which one you would put between night and day, and why.

## morning-phone.jpg and morning-phone-blue.jpg

On a phone the wide picture was a piece of black steel, so the pen was photographed again with the camera
turned upright. The day is take 4, with the finished wide picture attached, and the blue hour take 1, an edit
of it.

THIS TASK: the last picture of the page, for a phone held upright.

The FIRST image is that picture for a wide window: morning, an old steel pen a hair's breadth above a new, empty white sheet. The page has been black for its whole length, and here for the first time it becomes white paper. On a phone the wide picture is cut so hard that only a piece of black steel is left. So it is photographed once more, by the same photographer, in the same minute, with the camera turned upright.

THE PICTURE. Portrait, 9:16, as tall as the tool allows.
- The same pen: the same old steel nib with its round hole and its long slit, dry, with a little of the night's blue left in the slit. The same light: clear, cool, quiet, from a large window at the left. The same paper: white, #F7F6F2 where the light falls on it, with real fine fibres, never yellow, never grey, nowhere burnt out.
- The camera is as low as in the FIRST image, and a little further away. The pen comes in from the RIGHT edge and points down to the left. Its point waits a hair's breadth over the sheet, at about 36 percent of the width and 74 percent of the height, and its soft shadow comes to meet it there from the right.
- The whole pen lies in the lower half: it leaves the picture through the right edge, between 46 and 62 percent of the height, and nowhere touches the upper edge. It lies flatter than in the FIRST image, as a pen does that rests in a hand.
- The upper 44 percent of the picture is empty, even, white light, without any object, shadow or horizon in it: large dark blue words stand there. The lowest tenth is empty, even paper, because it runs on into the page.
- The steel is the one dark thing in the picture, and has the whole range from bright to nearly black.
The rule above that every picture is taken at night, with true blacks, doesn't hold for this one. All the other rules do. It must not look like an advertisement for a pen or like a product on a white background.

TASK: four takes, each with its own call, photographed from nothing with the FIRST image as the reference for the pen, the paper and the light. Takes 1 and 2 differ in how flat the pen lies. Take 3 is the best of them with its worst fault mended. Take 4 is a rival that beats it. No swirling, wormy or embossed texture on steel or paper: look at both at full size, and throw a take away and make it again when there is one. Say in the report where the point lies in each take, in percent, where the pen leaves the frame, and which one you would end a film with, and why.

For the blue hour, with take 4 and the wide blue hour attached:

THIS TASK: the tall picture for a phone, three quarters of an hour before sunrise.

The FIRST image is the last picture of a page on a phone held upright: a pen by day over a new white sheet. The SECOND image is how the same minute before sunrise looks in the wide picture of the same pen, and is already chosen. On the phone the page stands still, and while the visitor scrolls it gets light: first black, then the picture you make now, then the FIRST image. They dissolve into one another, so they have to lie on top of each other.

THE PICTURE: the FIRST image, with only its light changed to the light of the SECOND.
- The blue hour of a clear winter morning. The sun isn't up. The one source is the sky in a large window at the far left. Everything is lit by it, and so everything is blue: a deep, clear blue, like ink that has been thinned with water, hue about 221 degrees, never violet, never turquoise, exactly the blues of the SECOND image.
- It is lightest at the left edge, about #6D8FD6 at the height of the pen, and falls off to the right as real light does, to about #14234A at the right edge. Upwards it gets slowly darker as well, so that the top of the picture is about #1C3264.
- The light runs very low over the sheet: near the point of the pen single fibres catch it. It has to be a photograph of paper in blue light, never a gradient, and never with a skin like worms, leather or marble.
- The horizon is a breath, in the same place as by day.
- The pen is nearly black, and smooth: old steel with a fine even grain. A thin line of cold light runs along its upper left edge and into the slit, and a point of light sits on the tip. Its shadow to the right is long and soft, in the same place as by day.
- No sun, no warm colour, no lamp, no glow, no rays, no stars, no noise that looks like snow.

TASK: three takes, each with its own call, each an EDIT of the FIRST image itself, never of another take. The camera, the framing, the size of the picture (941 x 1672), the pen, its outline, its shadow's place and the horizon stay in exactly the same place, pixel for pixel. Take 1 as described. Take 2 the same, with the light even lower over the sheet. Take 3 the best of them, made truer. Measure how well each registers with the FIRST image (the point of the pen, the round hole, where the pen leaves the frame, in pixels), and say in the report which one you would put between night and day, and why.

## stick.jpg

What the visitor can have. At first the stick lay in an open palm, and somebody said that the hand looked dead.
Then a hand held it as one holds a pen, at night, with `lid.jpg` and `pen-late.jpg` for the light. On white
paper that was a black hole, so the same grip was photographed again in the morning, and this is take 5. The
night one is in git (8938261), and this is how it was asked for:

THIS TASK: the first picture after the story is over.

The story so far: a mother shouted at her son, sat up all night with a letter to him, and left it in his school shoe at daybreak. Now the page turns to the visitor and says: “Now write yours. Any pen will do. Or turn your laptop into a typewriter.” What it offers is a small USB stick. One starts a laptop from it, and then the laptop can do nothing but write. It is called the ink stick.

The FIRST attached image is the picture on the page now. Somebody who saw it said: “the hand looks dead”. They were right: it lies there palm up, limp, pale and cold. The new picture has to be the opposite: a living hand that is about to do something, in the light of the first morning.
The SECOND image is her hand from earlier in the night. It is the same woman: about forty, brown skin, short plain nails without polish, dry knuckles, a little blue ink beside one nail, a plain black sleeve down to the wrist.
The THIRD image is the first picture of the page, for its angle and its darkness: an old pen comes down from the upper right onto a sheet of paper.

THE IDEA (takes 1 to 4). She holds the stick exactly as one holds a pen: between thumb and forefinger, resting on the middle finger, the metal plug pointing down and to the left where the nib would be, just above a sheet of paper. The hand comes in from the right. One understands it in half a second and smiles a little: this is something to write with. It is a real, ordinary grip of a hand that writes every day, relaxed, not posed: the ring finger and the little finger rest on the paper. There is a blue smudge on the inside of the middle finger, where a pen rubs, and a trace beside the thumbnail. Ink on skin is a thin transparent stain in the pores and creases, never paint, never polish, never a bruise.
The stick is a cheap plain matt black plastic one, scratched from a pocket, without any logo or lettering, its metal USB-A plug a little dull. Correct in every detail: a flat rectangular metal shell with two square holes in its upper side, about 12 millimetres wide; the body is as wide as a thumb and as long as the last two joints of the forefinger. No cap, no cord, no light.
The sheet under it is plain cream letter paper, empty, out of focus towards the back.

THE LIGHT. The night is over. The first clear daylight of a cold morning comes low from a kitchen window at the left: soft, cool, and clean. It shapes the hand: warm living skin on the lit side, with blood under it, true soft shadow on the other side. The background falls off into a deep blue-black, and the upper left and the whole left third of the picture are nearly black and empty, because words stand there. Never grey, never flat.

THE SECOND IDEA (takes 5 and 6). The same hand, in the same light, pushes the stick into the side of an old closed-down black laptop on a kitchen table: thumb and forefinger, the plug already half inside the port. One sees only the corner of the laptop, no screen, no keys, no logo.

FRAMING: landscape 3:2. The hand stands in the right half to two thirds and is large. Nothing of her but the hand and the sleeve.

TASK: six takes, each with its own call, photographed from nothing. Takes 1 to 3 differ in the camera: level with the table and close; a little higher; from the front left, so that one looks along the stick. Take 4 is the best of them, truer. Takes 5 and 6 are the second idea. Count the fingers, look at every nail and at the plug: throw a take away and make it again when anything is wrong.

And by day, with that picture, its original and the morning attached:

THIS TASK: the hand with the ink stick, in the light of the morning.

The page tells of one night, and everything around its pictures is black. At its end morning comes: the page turns to white paper, and on it lies the THIRD image, the pen of the first picture by day, over a new empty sheet. Under it stands: “Turn your laptop into a typewriter.” What does that is a small USB stick, called the ink stick, and one holds it as one holds a pen.
The FIRST image is that picture as it is now, at night. The hand, its grip and the stick are right, and people like it. On white paper it would be a black hole. So it is photographed again, a minute after the curtains were opened.
The SECOND image is the same photograph before it was darkened for the page: look at it for the grip, the skin and the stick.

THE PICTURE. The same hand, the same grip, the same stick, the same black sleeve, from the same camera.
- She holds the stick exactly as one holds a pen: between thumb and forefinger, resting on the middle finger, the metal plug pointing down and to the left where the nib would be, just above the sheet. The ring finger and the little finger rest on the paper. A relaxed, ordinary grip of a hand that writes every day.
- The hand of a woman of about forty: brown skin, short plain nails without polish, dry knuckles, a blue smudge on the inside of the middle finger where a pen rubs, and a trace beside the thumbnail. Ink on skin is a thin transparent stain in the pores, never paint, never polish, never a bruise. A plain black sleeve down to the wrist.
- The stick is a cheap plain matt black plastic one, scratched, without logo or lettering, its metal USB-A plug a little dull: a flat rectangular metal shell with two square holes in its upper side. No cap, no cord, no light.
- The light is that of the THIRD image: the clear, cool, quiet light of a bright winter morning from a large window at the far left. The skin is warm and alive in it, with true soft shadows on the right side. The hand throws a soft shadow on the sheet.
- The sheet is white letter paper, a soft, slightly warm white, about #F7F6F2 where the light falls on it, never yellow, never grey, nowhere burnt out, with real fine fibres. Behind it there is only the same white light: no table edge, no room, no window, no blurred objects. All four edges of the picture end in that same even white, except where the sleeve leaves it at the right, because the picture runs on into a white page.
- The left half of the picture is empty, even and white: large dark blue words stand there.
The rule above that every picture is taken at night, with true blacks, doesn't hold for this one. All the other rules do. It must not look like an advertisement, a product on a white background or a hand model. It is a real hand that is about to write something.

TASK: five takes, landscape 16:9, each with its own call. Takes 1 and 2 are EDITS of the FIRST image, extended to 16:9 on its left side: hand and stick stay as they are, only light, paper and background change. Takes 3 and 4 are photographed from nothing, with the first image for the grip and the third for the light. Take 5: the best of them, made truer. Count the fingers, look at every nail and at the plug, and throw a take away and make it again when anything is wrong.
