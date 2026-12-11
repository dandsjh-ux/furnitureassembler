// Every line the narrator can say. The same text is shown on screen,
// so students can read along. Audio files live in audio/<id>.mp3
// (recorded with HeyGen Voice). If a file is missing, the browser's
// built-in speech voice reads the line instead.
export const LINES = {
  // general
  welcome: "Welcome, builder! Pick a piece of furniture to build. Start with the stool.",
  pick: "Pick a piece first, then tap the glowing spot.",
  spot: "Now tap a glowing spot.",
  tryagain: "Oops, not that one. Try again!",
  hint: "Look for the piece that is wiggling.",
  tool: "Tap the screwdriver first.",
  good1: "Great job!",
  good2: "Well done!",
  good3: "Awesome building!",
  done: "You did it! Your furniture is finished. Tap next to build something harder.",
  alldone: "Amazing! You built everything. You are a master builder!",

  // level 1 - stool
  l1_intro: "Let's build a stool. A stool has a round seat and three legs.",
  l1_legs: "Tap a leg. Legs are long, thin cylinders. Then tap a glowing spot to put it there. We need three legs.",
  l1_seat: "Now tap the round seat, then tap the glowing spot on top.",

  // level 2 - table
  l2_intro: "Now let's build a table. It has a rectangle top and four legs.",
  l2_legs: "Put the four legs in place. Count them: one, two, three, four!",
  l2_top: "Now put the rectangle table top on the legs.",
  l2_screws: "Tap the screwdriver. Then tap each gold circle to add a screw. We need four screws.",

  // level 3 - chair
  l3_intro: "Time to build a chair. A chair has more parts than a table.",
  l3_legs: "First, put the four short legs in place.",
  l3_seat: "Now add the square seat.",
  l3_screws: "Use the screwdriver to fix four screws into the seat.",
  l3_posts: "Add the two back posts. They are longer than the legs.",
  l3_back: "Last, put the backrest between the two posts.",

  // level 4 - bookshelf
  l4_intro: "Let's build a bookshelf. A bookshelf needs to be strong to hold heavy books.",
  l4_sides: "Stand up the two tall side panels.",
  l4_bottom: "Put the bottom shelf between the side panels.",
  l4_back: "Add the thin back panel. It stops books falling out the back.",
  l4_shelves: "Add the two middle shelves.",
  l4_top: "Put the top on the bookshelf.",
  l4_screws: "Fix four screws into the top to make it strong.",

  // level 5 - bed
  l5_intro: "Wow, a bed! This is a big job. Let's go step by step.",
  l5_head: "Find the headboard. It is the tallest end of the bed. Put it at the back.",
  l5_foot: "Now find the footboard. It is shorter than the headboard.",
  l5_rails: "Join the ends with the two long side rails.",
  l5_screws: "Fix four screws, one at each corner.",
  l5_slats: "Lay the five slats across the bed. Count to five!",
  l5_mattress: "Put the soft mattress on top of the slats.",
  l5_pillow: "Finally, put the pillow at the headboard end.",

  // level 6 - desk
  l6_intro: "The last challenge: a desk with a drawer! Read each step carefully.",
  l6_sides: "Stand up the two side panels.",
  l6_beam: "Put the back beam between the sides at the back. It stops the desk from wobbling.",
  l6_top: "Put the big desk top on.",
  l6_screws: "Fix four screws into the desk top.",
  l6_drawer: "Slide the drawer box in under the desk top.",
  l6_front: "Add the drawer front.",
  l6_knob: "Finish with the knob, so you can open the drawer!",
};

// Groups used when recording (one HeyGen call per group, split afterwards).
export const GROUPS = {
  general: ["welcome", "pick", "spot", "tryagain", "hint", "tool", "good1", "good2", "good3", "done", "alldone"],
  l1: ["l1_intro", "l1_legs", "l1_seat"],
  l2: ["l2_intro", "l2_legs", "l2_top", "l2_screws"],
  l3: ["l3_intro", "l3_legs", "l3_seat", "l3_screws", "l3_posts", "l3_back"],
  l4: ["l4_intro", "l4_sides", "l4_bottom", "l4_back", "l4_shelves", "l4_top", "l4_screws"],
  l5: ["l5_intro", "l5_head", "l5_foot", "l5_rails", "l5_screws", "l5_slats", "l5_mattress", "l5_pillow"],
  l6: ["l6_intro", "l6_sides", "l6_beam", "l6_top", "l6_screws", "l6_drawer", "l6_front", "l6_knob"],
};
