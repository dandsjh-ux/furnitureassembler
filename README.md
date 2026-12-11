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

- **Recorded voice:** the clips in `audio/` were recorded with **HeyGen Voice Turbo (free) through OpenRouter** (`heygen/heygen-voice-1-turbo:free`, voice "felicity"). The game plays a clip for every line listed in `audio/manifest.json`.
- **Fallback:** any line without a clip is read by the device's built-in voice (Web Speech API), so the game always talks.

The clips are recorded once, ahead of time, so **no API key is in the page or the repo** and the game works offline-friendly on any device.

### Changing the words or the voice

1. Edit the line in `js/narration.js`.
2. Re-record on your own computer (needs Python and ffmpeg):

```
$env:OPENROUTER_API_KEY = "sk-or-..."      # PowerShell; never commit this
python tools/record_narration.py --only l1_legs --force
```

Use `--voice nadine` (or another HeyGen voice) with `--force` to re-record everything in a different voice, and `--sample` to hear a test clip first.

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
