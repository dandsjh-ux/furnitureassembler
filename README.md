# Furniture Builders

A tap-to-build 3D furniture game for ESL students, made with HTML5 and [three.js](https://threejs.org/).
It has two sections: a **Primary Level** for Years 3–4 and a harder **Secondary Level** for Years 6–7.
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

## Primary Level (Years 3–4, easy → harder)

| # | Furniture | Parts | New ideas |
|---|-----------|-------|-----------|
| 1 | Stool | 4 | cylinders, counting to 3 |
| 2 | Table | 5 + 4 screws | rectangles, counting to 4, using a tool |
| 3 | Chair | 8 + 4 screws | comparing lengths (short legs vs long posts) |
| 4 | Bookshelf | 7 + 4 screws | building in order, what each part is for |
| 5 | Bed | 11 + 4 screws | tallest/shorter, counting to 5, many steps |
| 6 | Desk with drawer | 7 + 4 screws | careful reading, parts that fit inside others |

## Secondary Level (Years 6–7)

Six new, bigger builds with real flat-pack vocabulary. Each build is harder than the one before.

| # | Furniture | Parts | Steps | Tools | Language focus |
|---|-----------|-------|-------|-------|----------------|
| 1 | Bedside Cabinet | 11 | 12 | hammer, Allen key, screwdriver | *plinth, dowel, cam bolt, hinge, overhang*; "opposite side to" |
| 2 | Bunk Bed | 19 | 10 | Allen key | *upper/lower, end rail, slat base, guard rail, rung*; repeating a pattern |
| 3 | Wardrobe | 16 | 10 | hammer, Allen key | *upright, back panel, hat shelf, hanging rail*; purpose clauses ("stops it from leaning") |
| 4 | Office Chair | 16 | 11 | screwdriver, Allen key | *five-star base, castor, gas lift, mechanism, lever* |
| 5 | Picnic Table | 16 | 9 | Allen key, screwdriver, hammer | *angled, parallel, diagonal brace, bearer, cleat* |
| 6 | Chest of Drawers | 15 | 11 | hammer, Allen key, screwdriver | comparatives and superlatives: *deep → deepest, shallow → shallowest*; *anti-tip bracket* |

What makes it harder than the Primary Level:

- **Descriptive instructions.** Steps describe a part by its job, size or colour ("the low, dark base that lifts the cabinet off the floor") instead of just naming it, with sequencing words, relative clauses, comparatives and reasons.
- **Choose the right tool.** Fixing steps show a labelled tool rack (screwdriver, Allen key and hammer) at the side of the screen, or along the bottom on a phone held upright. Students must work out which one the instruction needs (screws, six-sided cam bolts, or wooden dowels and plugs). If they pick two wrong tools, tap the gold circles twice without a tool, or do nothing for about 10 seconds, the right tool glows, hops and its spoken hint plays.
- **Spots that only fit one kind of piece.** Some steps glow in several places at once (long rails and end rails, arm posts and arm pads, three different drawers). Each spot only accepts the matching piece.
- **Less help.** A wrong piece is named ("That's the shelf") but the right one is not. The second mistake in a step plays a spoken hint for that step; the third makes the right pieces bounce.
- **Check your understanding.** Each build ends with a comprehension question. A wrong answer counts as a mistake.
- **Key words.** The win screen lists the build's new vocabulary for follow-up work.

Stars work the same way in both sections (3 stars = 0 or 1 mistakes). The first build of each section is always open, so older students can go straight to the Secondary Level; the next build unlocks when the previous one has a star.

## Narration

Every instruction is spoken and shown on screen. All the lines are in [`js/narration.js`](js/narration.js).

- **Recorded voice:** the clips in `audio/` were recorded with **HeyGen Voice Turbo (free) through OpenRouter** (`heygen/heygen-voice-1-turbo:free`, voice "felicity"). The game plays a clip for every line listed in `audio/manifest.json`.
- **Secondary Level guidance:** the first secondary build opens with a spoken guide to the new rules. Every step also has a spoken hint (lines ending in `_h`), and there are spoken hints for each tool (`s_hint_hammer`, `s_hint_allen`, `s_hint_screwdriver`) and for each comprehension question (`s1_q` … `s6_q`). Secondary lines start with `s`.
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
- For a Secondary class, point students straight at the teal **Secondary Level** cards; the first build explains the new rules out loud.
- Good follow-ups: ask students to write the instructions for one build in their own words using the key words, or to explain why a part is needed (plinth, back panel, guard rail, diagonal brace, anti-tip bracket).
- "Start over" on the menu clears the stars on that device.
- The 🔊 button repeats the current instruction.

## Running locally

Any static web server works, for example:

```
python -m http.server 8000
```

Then open http://localhost:8000.
