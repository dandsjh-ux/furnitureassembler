# Furniture Builders

A tap-to-build 3D furniture game for Year 3/4 students, made with HTML5 and [three.js](https://threejs.org/).
It runs in any modern browser and is designed for touchscreens such as iPads, Chromebooks and interactive whiteboards.

**Play:** https://dandsjh-ux.github.io/furnitureassembler/

## How to play

1. Listen to (and read) the instruction at the top.
2. Tap the right piece. It lifts up and glows.
3. Tap the glowing blue spot where it belongs.
4. For screw steps, tap the screwdriver, then tap each gold circle.
5. Drag to turn the view and pinch to zoom.

A wrong piece gives a gentle hint ("That's the footboard. Find the headboard!"). After two wrong tries, the right pieces bounce.
You earn stars for each level (3 stars = 0 or 1 mistakes), and finishing a level unlocks the next one.

## Levels (easy → harder)

| # | Furniture | Parts | New ideas |
|---|-----------|-------|-----------|
| 1 | Stool | 4 | cylinders, counting to 3 |
| 2 | Table | 5 + 4 screws | rectangles, counting to 4, using a tool |
| 3 | Chair | 8 + 4 screws | comparing lengths (short legs vs long posts) |
| 4 | Bookshelf | 7 + 4 screws | building in order, what each part is for |
| 5 | Bed | 11 + 4 screws | tallest/shorter, counting to 5, many steps |
| 6 | Desk with drawer | 7 + 4 screws | careful reading, parts that fit inside others |

## Narration

Every instruction is spoken and shown on screen. All the lines are in [`js/narration.js`](js/narration.js).

- **Recorded voice (HeyGen):** put clips in `audio/` named `<line id>.mp3` (for example `audio/l1_legs.mp3`) and list the ids in `audio/manifest.json`. The game plays these clips when they exist.
- **Fallback:** any line without a clip is read by the device's built-in voice (Web Speech API, Australian English if it's installed), so the game always talks.

No API keys are used or stored in the page, so it is safe to host publicly.

## Teacher tips

- Add `?all` to the URL to unlock every level, e.g. `https://dandsjh-ux.github.io/furnitureassembler/?all`
- "Start over" on the menu clears the stars on that device.
- The 🔊 button repeats the current instruction.

## Running locally

Any static web server works, for example:

```
python -m http.server 8000
```

Then open http://localhost:8000.
