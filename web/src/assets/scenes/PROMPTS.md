# The photographs · 2026-12-21

Made with Codex's image generation (`codex exec -m gpt-6.3-astra`, its built-in tool), several
takes of each. These are the chosen takes, unretouched, as high-quality JPEGs.
`scripts/photographs.py` finishes them into `src/assets/photographs/`: it lays the app's
real screens on the blank displays, brings every black to the page's, fades the cut edges
and makes the tower's frames. Run it again after changing a picture or a screen.

Look at every new picture at full size for hands, keyboard rows, ports, lettering, logos
and visible eyes. A keyboard's space bar is what the model gets wrong most often.

Each prompt was sent after the shared one below, with stills of the film from
`media/stills/` attached for its light (02 and 03 for the hero, 13 for the lid, 21 for the
palm, 01 and 18 for the tower).

## Shared

Use your built-in image generation tool (the imagegen skill, built-in mode; never the CLI fallback). The attached images are references for the world, light and grade only: do not copy their framing. Ask for the largest size and highest quality the tool allows. Make each take with a separate call. After each take look at it critically at full size (hands, fingers, laptop hinge, keyboard rows, ports, fabric, stray letters, logos, visible eyes) and let the next take fix the worst fault. Copy every take, unmodified, into the current directory as take-1.png, take-2.png and so on. Do not resize, sharpen or filter them. Finish with one line per take: what is wrong with it, bluntly, and which is best.

House rules for every picture: a real photograph from a full-frame camera, available light only, honest exposure with true blacks, restrained fine grain, natural lens falloff. An ordinary, slightly worn rented flat in a residential block. Nothing decorative: no plants, no coffee, no candles, no styled objects, no amber cosiness. Not a stock photograph and not an advertisement. No visible face and no visible eyes, ever. The woman is an adult and wears a loose black abaya and black niqab, sleeves to the wrist. No lettering, no logos, no brand marks, no neon, no futuristic design, no glow effects, no particles, no light rays, no teal-and-orange grade.

## hero.jpg

The attached earlier take was a first try, with a flatter view through an open window.

The LAST attached image is an earlier take of this same hero: keep its square-on laptop, blank display and hands, but its background is too tame and too flat. The new idea:

TASK: four takes of one landscape 16:9 photograph. A headline will sit in the upper third and a real screenshot will later be composited onto the laptop display.

Midnight in an ordinary worn flat. Camera directly behind a seated woman at eye level, square on. A heavy matt black roller blind has been pulled down over the wide window until its straight hem hangs just above the top edge of the laptop lid. The blind fills the whole upper third of the picture, almost pure black, with only the faintest weave, one slightly crooked hem and a pull cord. Below the hem, and above the dark table, the window is a long horizontal opening across the full width of the picture. Through that opening, very close and compressed by a long lens, stands a colossal residential tower that fills the opening edge to edge: many small windows, floor after floor, at least fifty visible, nearly all lit by the same sickly cold blue-white light of screens, uneven, with different curtains and clutter, some dark. No sky and no roofline. The tower is slightly out of focus.

In front of the opening, centred, her open plain graphite PC laptop: display 56 to 60 percent of the picture width, perfectly frontal, a true 16:10 rectangle, ALL FOUR CORNERS visible, thin black bezel, completely blank and evenly lit in one flat dark charcoal grey (#151515 slightly lifted), no reflections. Her hands rest low on the keys at the bottom edge, natural anatomy, not covering the display. At the extreme right, large and close to the camera, the back of her head and shoulder in heavy black cloth, a monumental dark shape with real folds and visible weave, edged by a thin line of the cold light from the opening. She occupies about the right fifth of the frame and covers no part of the display. No face, no eyes.

The table is dark, scratched and bare. Mood: a siege. Outside, everyone is lit by the same light. Inside, one person is working. Severe, symmetrical, quiet, photographed not rendered.

## hero-phone.jpg

TASK: three takes of one PORTRAIT 2:3 photograph, the phone version of a website hero. The LAST attached image shows the landscape idea's laptop and hands; the new picture has a different, stronger window.

Midnight in an ordinary worn flat. Camera directly behind a seated woman at eye level, square on. A heavy matt black roller blind is pulled down over the window until its straight, slightly crooked hem hangs a little above the laptop lid. The blind fills the whole upper 42 percent of the picture, almost pure black. Below the hem the window is a horizontal opening across the full width, and through it, compressed by a long lens, stands a colossal residential tower filling the opening edge to edge: many small windows, floor after floor, nearly all lit by the same sickly cold blue-white light of screens, uneven, with curtains and clutter, some dark. No sky, no roofline, slightly out of focus.

In front of it, her open plain graphite PC laptop. Its display is 84 percent of the picture width, perfectly frontal, a true rectangle in landscape proportion about 1.25 to 1, ALL FOUR CORNERS visible and unobstructed, thin black bezel, completely blank and evenly lit in one flat dark charcoal grey (#151515 slightly lifted), no reflections. Leave a clear band of lit tower windows visible between the blind's hem and the lid. Below, the first rows of the keyboard and her two hands low on the keys, natural anatomy, sleeves of loose black cloth to the wrist. The edge of her black head covering and shoulder enters at the extreme right, close and out of focus, with visible weave and a thin line of cold light. No face, no eyes. The table is dark, scratched and bare.

## lid.jpg

An edit of an earlier take, whose space bar was split in two. The first prompt:

TASK: four takes of one very wide landscape photograph (as wide as the tool allows, 16:9 or wider). It should be the picture a visitor remembers tomorrow: a laptop in the last instant before it closes.

The camera is exactly level with the keyboard, at table height, looking straight into the narrowing opening between lid and keyboard from the front edge of an ordinary graphite PC laptop. Full-frame, 100mm macro, f/8. The lid is about twelve degrees from closed. The underside of the lid fills the upper darkness and the table the lower darkness. Between them runs a strip of cold, dirty-white screen light that catches only the tops of the keys in long receding rows, so they look like the lit windows of a tower block at night. The light falls off honestly; there is no artificial glowing line. Dust in the hinge, a slight polish on the space bar. The key caps carry no legible letters at this angle.

At the right edge a woman's fingertips press down on the edge of the lid from above, calm and deliberate, with a little loose black woven sleeve. One fingernail catches the light. Correct hand anatomy: natural nails without polish. The room has disappeared completely. The screen is too shallow to read and shows only light.

The left half of the picture must stay simple and mostly black so that short text can stand in it.

The edit:

TASK: three takes, each an EDIT of the LAST attached image (a laptop about to close). Load it with view_image first if needed. Keep its framing, very wide format, darkness, light, hand position, sleeve, table and the empty black left third exactly.
Change only this:
1. The front key row is wrong: replace the two wide keys in the middle with ONE long continuous space bar, slightly polished, between ordinary modifier keys. All other keys stay regular, in correct staggered PC laptop rows.
2. The light on the keys comes from the display above them: dirty white and cool, a little uneven, strongest at the back row and falling off towards the front. Less green. The key tops should read like rows of lit windows in a tower at night.
3. The three visible fingertips stay relaxed and natural, resting on the lid's edge as if about to press it the last centimetres. Real skin, short natural nails, no polish.
No text on the keys, no logo.

## palm.jpg

TASK: two takes of one landscape 3:2 photograph.

A woman's open palm, seen from slightly above, 90mm macro, f/5.6, resting on a worn dark table at night. An inexpensive, slightly scratched, plain matt black plastic USB-A stick lies across it, lit by one weak cold light from a window at the side. Brushed steel connector with correct USB-A geometry (flat rectangular shell with two square holes), faint scratches, a little dust in the seam. Natural skin creases, no jewellery, no nail polish. The loose black woven sleeve falls away into darkness. It is a cheap object, held as something that matters. The surroundings are almost black. No logo, no text, no capacity marking.

## tower-night.jpg and tower-dawn.jpg

The second pair. They register to within a pixel.

TASK: a registered pair, twice. First a landscape 16:9 night photograph, then an EDIT of that exact photograph.

Photograph A (night-1): shot with a 200mm lens straight on across a dark courtyard, compressing the façade of a big ordinary residential tower until it fills the whole frame edge to edge. About eight floors and ten to twelve bays of windows and small balconies. Nearly every window is lit by the same cold blue-white light of a screen, but uneven in brightness: different curtains, blinds, drying racks, clutter, a few windows dark. Stained concrete, realistic irregularity, no perfect repetition, no people, no readable signs. One window slightly right of centre, about two thirds up, is lit instead by one small warm tungsten lamp behind a thin curtain, no brighter than the others.

Photograph B (dawn-1): edit photograph A. Keep the camera, framing, every window, balcony, curtain and object in exactly the same place, pixel for pixel. Change only the light: just before dawn, every cold window is now dark, the concrete is barely readable in deep blue-black, and the single warm window remains lit exactly as before.

Then make a second pair, night-2 and dawn-2, improving on what was wrong. Save them as night-1.png, dawn-1.png, night-2.png, dawn-2.png instead of take-N.png. For each pair state whether the two frames really register.
