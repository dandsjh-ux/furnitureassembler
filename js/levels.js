// Furniture levels, simplest first.
// part: { id, name, shape, size, color, at:[x,y,z], rot?:[x,y,z] (radians) }
//   box size = [width, height, depth]; cyl size = [radius, height]; ball size = [radius]
//   star = [radius, arms] (chair base); ladder = [width, height, rungs];
//   slats = [width, height, depth, count]; drawer = [width, height, depth] (open box with a front)
//   Parts that share a name must be identical in shape and size: any of them fits any of their spots.
// step: { type: 'place', parts:[ids], say, hint? }
//       { type: 'screw', at:[[x,y,z]...], say }                       (primary: screwdriver only)
//       { type: 'fix', tool: 'screwdriver'|'allen'|'hammer', at:[...], say }  (secondary: choose the tool)
// section: 'primary' (Years 3-4) or 'secondary' (Years 6-7)

const WOOD = 0xe8b07a, WOOD_LIGHT = 0xf3d2a8;

function ring(n, r, y, startDeg = 90) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (startDeg + (360 / n) * i) * Math.PI / 180;
    out.push([Math.cos(a) * r, y, -Math.sin(a) * r]);
  }
  return out;
}
const corners = (x, y, z) => [[-x, y, -z], [x, y, -z], [-x, y, z], [x, y, z]];
function many(prefix, name, shape, size, color, positions) {
  return positions.map((at, i) => ({ id: prefix + (i + 1), name, shape, size, color, at }));
}
const ids = (prefix, n) => Array.from({ length: n }, (_, i) => prefix + (i + 1));

const PRIMARY = [
  {
    key: 'stool', title: 'Stool', icon: '🪑', cam: 4.2, intro: 'l1_intro',
    parts: [
      ...many('leg', 'leg', 'cyl', [0.045, 0.6], WOOD, ring(3, 0.28, 0.3)),
      { id: 'seat', name: 'round seat', shape: 'cyl', size: [0.45, 0.08], color: 0xff8a80, at: [0, 0.64, 0] },
    ],
    steps: [
      { type: 'place', parts: ids('leg', 3), say: 'l1_legs' },
      { type: 'place', parts: ['seat'], say: 'l1_seat' },
    ],
  },
  {
    key: 'table', title: 'Table', icon: '🟩', cam: 4.4, intro: 'l2_intro',
    parts: [
      ...many('leg', 'leg', 'box', [0.08, 0.7, 0.08], WOOD, corners(0.52, 0.35, 0.32)),
      { id: 'top', name: 'table top', shape: 'box', size: [1.2, 0.08, 0.8], color: 0x81c784, at: [0, 0.74, 0] },
    ],
    steps: [
      { type: 'place', parts: ids('leg', 4), say: 'l2_legs' },
      { type: 'place', parts: ['top'], say: 'l2_top' },
      { type: 'screw', at: corners(0.52, 0.785, 0.32), say: 'l2_screws' },
    ],
  },
  {
    key: 'chair', title: 'Chair', icon: '💺', cam: 4.6, intro: 'l3_intro',
    parts: [
      ...many('leg', 'short leg', 'box', [0.07, 0.5, 0.07], WOOD, corners(0.3, 0.25, 0.3)),
      { id: 'seat', name: 'square seat', shape: 'box', size: [0.7, 0.07, 0.7], color: 0x64b5f6, at: [0, 0.535, 0] },
      ...many('post', 'back post', 'box', [0.07, 0.62, 0.07], WOOD, [[-0.3, 0.88, -0.3], [0.3, 0.88, -0.3]]),
      { id: 'back', name: 'backrest', shape: 'box', size: [0.53, 0.26, 0.05], color: 0x64b5f6, at: [0, 1.04, -0.3] },
    ],
    steps: [
      { type: 'place', parts: ids('leg', 4), say: 'l3_legs' },
      { type: 'place', parts: ['seat'], say: 'l3_seat' },
      { type: 'screw', at: corners(0.3, 0.575, 0.3), say: 'l3_screws' },
      { type: 'place', parts: ids('post', 2), say: 'l3_posts' },
      { type: 'place', parts: ['back'], say: 'l3_back' },
    ],
  },
  {
    key: 'bookshelf', title: 'Bookshelf', icon: '📚', cam: 5.0, intro: 'l4_intro',
    parts: [
      ...many('side', 'tall side panel', 'box', [0.05, 1.5, 0.35], 0xffd54f, [[-0.475, 0.75, 0], [0.475, 0.75, 0]]),
      { id: 'bottom', name: 'bottom shelf', shape: 'box', size: [0.9, 0.05, 0.35], color: WOOD, at: [0, 0.1, 0] },
      { id: 'back', name: 'back panel', shape: 'box', size: [0.9, 1.45, 0.02], color: 0xfff3e0, at: [0, 0.75, -0.165] },
      ...many('shelf', 'middle shelf', 'box', [0.9, 0.04, 0.32], WOOD, [[0, 0.55, 0.01], [0, 0.98, 0.01]]),
      { id: 'top', name: 'top', shape: 'box', size: [1.0, 0.05, 0.36], color: 0xffd54f, at: [0, 1.525, 0] },
    ],
    steps: [
      { type: 'place', parts: ids('side', 2), say: 'l4_sides' },
      { type: 'place', parts: ['bottom'], say: 'l4_bottom' },
      { type: 'place', parts: ['back'], say: 'l4_back' },
      { type: 'place', parts: ids('shelf', 2), say: 'l4_shelves' },
      { type: 'place', parts: ['top'], say: 'l4_top' },
      { type: 'screw', at: corners(0.475, 1.553, 0.1), say: 'l4_screws' },
    ],
  },
  {
    key: 'bed', title: 'Bed', icon: '🛏️', cam: 5.4, intro: 'l5_intro',
    parts: [
      { id: 'head', name: 'headboard', shape: 'box', size: [1.2, 0.9, 0.08], color: 0xba68c8, at: [0, 0.45, -0.95] },
      { id: 'foot', name: 'footboard', shape: 'box', size: [1.2, 0.5, 0.08], color: 0xba68c8, at: [0, 0.25, 0.95] },
      ...many('rail', 'long side rail', 'box', [0.06, 0.15, 1.82], WOOD, [[-0.57, 0.3, 0], [0.57, 0.3, 0]]),
      ...many('slat', 'slat', 'box', [1.08, 0.03, 0.12], WOOD_LIGHT, [-0.7, -0.35, 0, 0.35, 0.7].map(z => [0, 0.36, z])),
      { id: 'mattress', name: 'mattress', shape: 'box', size: [1.08, 0.18, 1.78], color: 0xfafafa, at: [0, 0.465, 0] },
      { id: 'pillow', name: 'pillow', shape: 'box', size: [0.6, 0.1, 0.3], color: 0x90caf9, at: [0, 0.605, -0.68] },
    ],
    steps: [
      { type: 'place', parts: ['head'], say: 'l5_head' },
      { type: 'place', parts: ['foot'], say: 'l5_foot' },
      { type: 'place', parts: ids('rail', 2), say: 'l5_rails' },
      { type: 'screw', at: corners(0.57, 0.378, 0.86), say: 'l5_screws' },
      { type: 'place', parts: ids('slat', 5), say: 'l5_slats' },
      { type: 'place', parts: ['mattress'], say: 'l5_mattress' },
      { type: 'place', parts: ['pillow'], say: 'l5_pillow' },
    ],
  },
  {
    key: 'desk', title: 'Desk', icon: '🗄️', cam: 5.0, intro: 'l6_intro',
    parts: [
      ...many('side', 'side panel', 'box', [0.06, 0.75, 0.6], 0x4db6ac, [[-0.62, 0.375, 0], [0.62, 0.375, 0]]),
      { id: 'beam', name: 'back beam', shape: 'box', size: [1.18, 0.12, 0.04], color: 0x4db6ac, at: [0, 0.65, -0.27] },
      { id: 'top', name: 'desk top', shape: 'box', size: [1.36, 0.05, 0.64], color: WOOD, at: [0, 0.775, 0] },
      { id: 'drawer', name: 'drawer box', shape: 'box', size: [0.5, 0.12, 0.5], color: WOOD_LIGHT, at: [0.3, 0.63, 0.03] },
      { id: 'front', name: 'drawer front', shape: 'box', size: [0.54, 0.16, 0.03], color: 0xff8a65, at: [0.3, 0.63, 0.295] },
      { id: 'knob', name: 'knob', shape: 'ball', size: [0.035], color: 0xffc107, at: [0.3, 0.63, 0.33] },
    ],
    steps: [
      { type: 'place', parts: ids('side', 2), say: 'l6_sides' },
      { type: 'place', parts: ['beam'], say: 'l6_beam' },
      { type: 'place', parts: ['top'], say: 'l6_top' },
      { type: 'screw', at: corners(0.62, 0.803, 0.22), say: 'l6_screws' },
      { type: 'place', parts: ['drawer'], say: 'l6_drawer' },
      { type: 'place', parts: ['front'], say: 'l6_front' },
      { type: 'place', parts: ['knob'], say: 'l6_knob' },
    ],
  },
];
PRIMARY.forEach(L => { L.section = 'primary'; });

/* ------------------------------------------------------------------ */
/* Secondary Level (Years 6-7): technical vocabulary, descriptive      */
/* instructions, tool choice, mixed spots that only fit one kind of    */
/* piece, and a comprehension question at the end of every build.      */
/* ------------------------------------------------------------------ */
const BIRCH = 0xf3d2a8, OAK = 0xc8955c, WALNUT = 0x8d6e63, HARDBOARD = 0xd7ccc8,
  METAL = 0x90a4ae, CHARCOAL = 0x455a64, BLACK = 0x37474f, OUTDOOR = 0xb9844f;
const A = Math.atan2(0.43, 0.72);   // picnic-table leg lean
const B = Math.atan2(0.27, 0.48);   // picnic-table brace slope

const SECONDARY = [
  {
    key: 'cabinet', title: 'Bedside Cabinet', icon: '🗃️', intro: ['s_guide', 's1_intro'],
    words: ['plinth', 'dowel', 'cam bolt', 'Allen key', 'hinge', 'overhang'],
    parts: [
      { id: 'plinth', name: 'plinth', shape: 'box', size: [0.5, 0.06, 0.34], color: WALNUT, at: [0, 0.03, -0.01] },
      { id: 'bottom', name: 'bottom panel', shape: 'box', size: [0.46, 0.02, 0.38], color: BIRCH, at: [0, 0.07, 0] },
      ...many('side', 'side panel', 'box', [0.02, 0.54, 0.4], BIRCH, [[-0.24, 0.33, 0], [0.24, 0.33, 0]]),
      { id: 'shelf', name: 'shelf', shape: 'box', size: [0.46, 0.018, 0.28], color: BIRCH, at: [0, 0.34, 0.04] },
      { id: 'back', name: 'back panel', shape: 'box', size: [0.46, 0.52, 0.006], color: HARDBOARD, at: [0, 0.34, -0.197] },
      { id: 'top', name: 'top', shape: 'box', size: [0.54, 0.025, 0.44], color: OAK, at: [0, 0.6125, 0.01] },
      ...many('hinge', 'hinge', 'box', [0.012, 0.05, 0.03], METAL, [[-0.224, 0.5, 0.185], [-0.224, 0.18, 0.185]]),
      { id: 'door', name: 'door', shape: 'box', size: [0.48, 0.52, 0.018], color: 0x9ccc65, at: [0, 0.34, 0.209] },
      { id: 'handle', name: 'handle', shape: 'box', size: [0.016, 0.1, 0.02], color: CHARCOAL, at: [0.19, 0.34, 0.228] },
    ],
    steps: [
      { type: 'place', parts: ['plinth'], say: 's1_plinth', hint: 's1_plinth_h' },
      { type: 'fix', tool: 'hammer', at: corners(0.17, 0.06, 0.1), say: 's1_dowels' },
      { type: 'place', parts: ['bottom'], say: 's1_bottom', hint: 's1_bottom_h' },
      { type: 'place', parts: ids('side', 2), say: 's1_sides', hint: 's1_sides_h' },
      { type: 'fix', tool: 'allen', at: corners(0.19, 0.08, 0.13), say: 's1_cams' },
      { type: 'place', parts: ['shelf'], say: 's1_shelf', hint: 's1_shelf_h' },
      { type: 'place', parts: ['back'], say: 's1_back', hint: 's1_back_h' },
      { type: 'place', parts: ['top'], say: 's1_top', hint: 's1_top_h' },
      { type: 'fix', tool: 'screwdriver', at: corners(0.2, 0.625, 0.15), say: 's1_screws' },
      { type: 'place', parts: ids('hinge', 2), say: 's1_hinges', hint: 's1_hinges_h' },
      { type: 'place', parts: ['door'], say: 's1_door', hint: 's1_door_h' },
      { type: 'place', parts: ['handle'], say: 's1_handle', hint: 's1_handle_h' },
    ],
    quiz: { say: 's1_q', answer: 0, options: [
      'It lifts the cabinet off the floor.', 'It holds the door shut.', 'It makes the shelf stronger.'] },
  },
  {
    key: 'bunk', title: 'Bunk Bed', icon: '🪜', intro: 's2_intro',
    words: ['upper', 'lower', 'end rail', 'slat base', 'guard rail', 'rung'],
    // the bed runs left to right; the ladder side faces the player and the wall is at the back
    parts: [
      ...many('post', 'corner post', 'box', [0.07, 1.6, 0.07], WOOD, corners(0.92, 0.8, 0.44)),
      ...many('long', 'long rail', 'box', [1.77, 0.14, 0.04], OAK,
        [[0, 0.3, -0.44], [0, 0.3, 0.44], [0, 1.1, -0.44], [0, 1.1, 0.44]]),
      ...many('end', 'end rail', 'box', [0.04, 0.14, 0.81], OAK,
        [[-0.92, 0.3, 0], [0.92, 0.3, 0], [-0.92, 1.1, 0], [0.92, 1.1, 0]]),
      ...many('slats', 'slat base', 'slats', [0.84, 0.025, 1.76, 11], WOOD_LIGHT, [[0, 0.245, 0], [0, 1.045, 0]])
        .map(p => ({ ...p, rot: [0, Math.PI / 2, 0] })),
      { id: 'gfull', name: 'long guard rail', shape: 'box', size: [1.77, 0.12, 0.04], color: 0x4fc3f7, at: [0, 1.33, -0.44] },
      { id: 'gshort', name: 'short guard rail', shape: 'box', size: [1.15, 0.12, 0.04], color: 0x4fc3f7, at: [-0.29, 1.33, 0.44] },
      { id: 'ladder', name: 'ladder', shape: 'ladder', size: [0.42, 1.32, 5], color: WOOD, at: [0.6, 0.66, 0.48] },
      ...many('mat', 'mattress', 'box', [1.72, 0.14, 0.82], 0xfafafa, [[0, 0.3275, 0], [0, 1.1275, 0]]),
    ],
    steps: [
      { type: 'place', parts: ids('post', 4), say: 's2_posts', hint: 's2_posts_h' },
      { type: 'place', parts: ['long1', 'long2', 'end1', 'end2'], say: 's2_lowframe', hint: 's2_frame_h' },
      { type: 'fix', tool: 'allen', at: corners(0.8, 0.37, 0.44), say: 's2_lowbolts' },
      { type: 'place', parts: ['slats1'], say: 's2_lowslats', hint: 's2_slats_h' },
      { type: 'place', parts: ['long3', 'long4', 'end3', 'end4'], say: 's2_upframe', hint: 's2_frame_h' },
      { type: 'fix', tool: 'allen', at: corners(0.8, 1.17, 0.44), say: 's2_upbolts' },
      { type: 'place', parts: ['slats2'], say: 's2_upslats', hint: 's2_slats_h' },
      { type: 'place', parts: ['gfull', 'gshort'], say: 's2_guards', hint: 's2_guards_h' },
      { type: 'place', parts: ['ladder'], say: 's2_ladder', hint: 's2_ladder_h' },
      { type: 'place', parts: ids('mat', 2), say: 's2_mattress', hint: 's2_mattress_h' },
    ],
    quiz: { say: 's2_q', answer: 0, options: [
      'So nobody rolls out of the top bunk.', 'To hold the ladder in place.', 'To make the bed longer.'] },
  },
  {
    key: 'wardrobe', title: 'Wardrobe', icon: '🚪', intro: 's3_intro',
    words: ['upright', 'back panel', 'hat shelf', 'hanging rail', 'hinge', 'lean'],
    parts: [
      { id: 'bottom', name: 'bottom panel', shape: 'box', size: [0.96, 0.02, 0.53], color: BIRCH, at: [0, 0.1, 0] },
      { id: 'plinth', name: 'plinth', shape: 'box', size: [0.96, 0.09, 0.02], color: WALNUT, at: [0, 0.045, 0.24] },
      ...many('side', 'side panel', 'box', [0.02, 1.8, 0.55], BIRCH, [[-0.49, 0.9, 0], [0.49, 0.9, 0]]),
      { id: 'back', name: 'back panel', shape: 'box', size: [0.96, 1.7, 0.006], color: HARDBOARD, at: [0, 0.95, -0.272] },
      { id: 'top', name: 'top panel', shape: 'box', size: [1.02, 0.025, 0.57], color: OAK, at: [0, 1.8125, 0.005] },
      { id: 'shelf', name: 'hat shelf', shape: 'box', size: [0.96, 0.02, 0.5], color: BIRCH, at: [0, 1.55, 0.015] },
      { id: 'rail', name: 'hanging rail', shape: 'cyl', size: [0.014, 0.96], color: METAL, at: [0, 1.45, 0], rot: [0, 0, Math.PI / 2] },
      ...many('hinge', 'hinge', 'box', [0.012, 0.06, 0.035], METAL,
        [[-0.474, 1.5, 0.2575], [-0.474, 0.35, 0.2575], [0.474, 1.5, 0.2575], [0.474, 0.35, 0.2575]]),
      ...many('door', 'door', 'box', [0.495, 1.68, 0.02], 0x80cbc4, [[-0.2475, 0.94, 0.285], [0.2475, 0.94, 0.285]]),
      ...many('handle', 'handle', 'box', [0.02, 0.28, 0.03], CHARCOAL, [[-0.05, 0.95, 0.31], [0.05, 0.95, 0.31]]),
    ],
    steps: [
      { type: 'place', parts: ['bottom', 'plinth'], say: 's3_base', hint: 's3_base_h' },
      { type: 'fix', tool: 'hammer', at: corners(0.42, 0.11, 0.18), say: 's3_dowels' },
      { type: 'place', parts: ids('side', 2), say: 's3_sides', hint: 's3_sides_h' },
      { type: 'place', parts: ['back'], say: 's3_back', hint: 's3_back_h' },
      { type: 'place', parts: ['top'], say: 's3_top', hint: 's3_top_h' },
      { type: 'fix', tool: 'allen', at: corners(0.42, 1.825, 0.18), say: 's3_cams' },
      { type: 'place', parts: ['shelf', 'rail'], say: 's3_inside', hint: 's3_inside_h' },
      { type: 'place', parts: ids('hinge', 4), say: 's3_hinges', hint: 's3_hinges_h' },
      { type: 'place', parts: ids('door', 2), say: 's3_doors', hint: 's3_doors_h' },
      { type: 'place', parts: ids('handle', 2), say: 's3_handles', hint: 's3_handles_h' },
    ],
    quiz: { say: 's3_q', answer: 0, options: [
      'The back panel.', 'The hanging rail.', 'The handles.'] },
  },
  {
    key: 'office', title: 'Office Chair', icon: '🧑‍💻', intro: 's4_intro',
    words: ['five-star base', 'castor', 'gas lift', 'mechanism', 'lever', 'armrest'],
    parts: [
      { id: 'base', name: 'five-star base', shape: 'star', size: [0.33, 5], color: BLACK, at: [0, 0.09, 0] },
      ...many('castor', 'castor', 'ball', [0.04], 0x263238, ring(5, 0.3, 0.04)),
      { id: 'gas', name: 'gas lift', shape: 'cyl', size: [0.025, 0.32], color: METAL, at: [0, 0.29, 0] },
      { id: 'mech', name: 'seat mechanism', shape: 'box', size: [0.22, 0.05, 0.22], color: CHARCOAL, at: [0, 0.475, 0] },
      { id: 'lever', name: 'height lever', shape: 'box', size: [0.14, 0.015, 0.02], color: 0x263238, at: [0.18, 0.47, 0.06] },
      { id: 'seat', name: 'seat cushion', shape: 'box', size: [0.5, 0.08, 0.48], color: 0x42a5f5, at: [0, 0.54, 0.01] },
      { id: 'support', name: 'back support', shape: 'box', size: [0.06, 0.5, 0.03], color: BLACK, at: [0, 0.7, -0.255] },
      { id: 'backrest', name: 'backrest', shape: 'box', size: [0.46, 0.48, 0.07], color: 0x42a5f5, at: [0, 1.0, -0.305] },
      ...many('post', 'arm post', 'box', [0.04, 0.22, 0.04], BLACK, [[-0.27, 0.69, 0], [0.27, 0.69, 0]]),
      ...many('pad', 'arm pad', 'box', [0.08, 0.035, 0.3], 0x263238, [[-0.27, 0.8175, 0.02], [0.27, 0.8175, 0.02]]),
    ],
    steps: [
      { type: 'place', parts: ['base'], say: 's4_base', hint: 's4_base_h' },
      { type: 'place', parts: ids('castor', 5), say: 's4_castors', hint: 's4_castors_h' },
      { type: 'place', parts: ['gas'], say: 's4_gaslift', hint: 's4_gaslift_h' },
      { type: 'place', parts: ['mech'], say: 's4_mech', hint: 's4_mech_h' },
      { type: 'place', parts: ['lever'], say: 's4_lever', hint: 's4_lever_h' },
      { type: 'place', parts: ['seat'], say: 's4_seat', hint: 's4_seat_h' },
      { type: 'fix', tool: 'screwdriver', at: corners(0.17, 0.58, 0.15), say: 's4_screws' },
      { type: 'place', parts: ['support'], say: 's4_support', hint: 's4_support_h' },
      { type: 'place', parts: ['backrest'], say: 's4_backrest', hint: 's4_backrest_h' },
      { type: 'place', parts: ['post1', 'post2', 'pad1', 'pad2'], say: 's4_arms', hint: 's4_arms_h' },
      { type: 'fix', tool: 'allen', at: [[-0.27, 0.835, 0.13], [0.27, 0.835, 0.13], [-0.27, 0.835, -0.09], [0.27, 0.835, -0.09]], say: 's4_armbolts' },
    ],
    quiz: { say: 's4_q', answer: 0, options: [
      'It moves the seat up or down.', 'It locks the castors.', 'It folds the backrest.'] },
  },
  {
    key: 'picnic', title: 'Picnic Table', icon: '🧺', intro: 's5_intro', yaw: 0.7,
    words: ['angled', 'parallel', 'bearer', 'cleat', 'diagonal brace', 'wobble'],
    parts: [
      ...many('leg', 'angled leg', 'box', [0.05, 0.84, 0.08], OUTDOOR, [[-0.6, 0.36, 0.335], [0.6, 0.36, 0.335], [-0.6, 0.36, -0.335], [0.6, 0.36, -0.335]])
        .map((p, i) => ({ ...p, rot: [i < 2 ? -A : A, 0, 0] })),
      ...many('short', 'short bearer', 'box', [0.05, 0.07, 0.75], OUTDOOR, [[-0.65, 0.69, 0], [0.65, 0.69, 0]]),
      ...many('long', 'long bearer', 'box', [0.05, 0.07, 1.5], OUTDOOR, [[-0.65, 0.39, 0], [0.65, 0.39, 0]]),
      { id: 'cleat', name: 'centre cleat', shape: 'box', size: [0.3, 0.05, 0.7], color: OUTDOOR, at: [0, 0.7, 0] },
      { id: 'brace1', name: 'diagonal brace', shape: 'box', size: [0.55, 0.05, 0.05], color: OUTDOOR, at: [-0.36, 0.555, 0], rot: [0, 0, B] },
      { id: 'brace2', name: 'diagonal brace', shape: 'box', size: [0.55, 0.05, 0.05], color: OUTDOOR, at: [0.36, 0.555, 0], rot: [0, 0, -B] },
      ...many('board', 'tabletop board', 'box', [1.7, 0.035, 0.24], OAK, [-0.25, 0, 0.25].map(z => [0, 0.7425, z])),
      ...many('seat', 'seat board', 'box', [1.4, 0.035, 0.24], OAK, [[0, 0.4425, -0.6], [0, 0.4425, 0.6]]),
    ],
    steps: [
      { type: 'place', parts: ids('leg', 4), say: 's5_legs', hint: 's5_legs_h' },
      { type: 'place', parts: ['short1', 'short2', 'long1', 'long2'], say: 's5_bearers', hint: 's5_bearers_h' },
      { type: 'fix', tool: 'allen', at: corners(0.65, 0.426, 0.3), say: 's5_bolts' },
      { type: 'place', parts: ['cleat'], say: 's5_cleat', hint: 's5_cleat_h' },
      { type: 'place', parts: ['brace1', 'brace2'], say: 's5_braces', hint: 's5_braces_h' },
      { type: 'place', parts: ids('board', 3), say: 's5_tabletop', hint: 's5_tabletop_h' },
      { type: 'fix', tool: 'screwdriver', at: corners(0.65, 0.761, 0.25), say: 's5_screws' },
      { type: 'place', parts: ids('seat', 2), say: 's5_seats', hint: 's5_seats_h' },
      { type: 'fix', tool: 'hammer', at: corners(0.65, 0.461, 0.6), say: 's5_plugs' },
    ],
    quiz: { say: 's5_q', answer: 0, options: [
      'They stop the table from wobbling.', 'They hold up the seats.', 'They make the table taller.'] },
  },
  {
    key: 'drawers', title: 'Chest of Drawers', icon: '🧰', intro: 's6_intro',
    words: ['divider rail', 'deep', 'deepest', 'shallowest', 'anti-tip bracket', 'tip over'],
    parts: [
      { id: 'bottom', name: 'bottom panel', shape: 'box', size: [0.76, 0.02, 0.44], color: BIRCH, at: [0, 0.07, 0] },
      { id: 'plinth', name: 'plinth', shape: 'box', size: [0.76, 0.06, 0.02], color: WALNUT, at: [0, 0.03, 0.2] },
      ...many('side', 'side panel', 'box', [0.02, 0.9, 0.45], BIRCH, [[-0.39, 0.5, 0], [0.39, 0.5, 0]]),
      ...many('div', 'divider rail', 'box', [0.76, 0.02, 0.42], BIRCH, [[0, 0.44, 0], [0, 0.74, 0]]),
      { id: 'back', name: 'back panel', shape: 'box', size: [0.76, 0.88, 0.006], color: HARDBOARD, at: [0, 0.51, -0.222] },
      { id: 'top', name: 'top panel', shape: 'box', size: [0.84, 0.03, 0.48], color: OAK, at: [0, 0.965, 0.01] },
      { id: 'deep', name: 'deep drawer', shape: 'drawer', size: [0.74, 0.34, 0.42], color: 0xffcc80, at: [0, 0.255, 0.015] },
      { id: 'medium', name: 'medium drawer', shape: 'drawer', size: [0.74, 0.27, 0.42], color: 0xffcc80, at: [0, 0.59, 0.015] },
      { id: 'shallow', name: 'shallow drawer', shape: 'drawer', size: [0.74, 0.19, 0.42], color: 0xffcc80, at: [0, 0.85, 0.015] },
      ...many('handle', 'handle', 'box', [0.16, 0.025, 0.03], CHARCOAL, [0.255, 0.59, 0.85].map(y => [0, y, 0.24])),
      { id: 'bracket', name: 'anti-tip bracket', shape: 'box', size: [0.2, 0.02, 0.06], color: METAL, at: [0, 0.99, -0.19] },
    ],
    steps: [
      { type: 'place', parts: ['bottom', 'plinth'], say: 's6_base', hint: 's6_base_h' },
      { type: 'fix', tool: 'hammer', at: corners(0.33, 0.08, 0.15), say: 's6_dowels' },
      { type: 'place', parts: ids('side', 2), say: 's6_sides', hint: 's6_sides_h' },
      { type: 'place', parts: ids('div', 2), say: 's6_dividers', hint: 's6_dividers_h' },
      { type: 'place', parts: ['back'], say: 's6_back', hint: 's6_back_h' },
      { type: 'place', parts: ['top'], say: 's6_top', hint: 's6_top_h' },
      { type: 'fix', tool: 'allen', at: corners(0.33, 0.98, 0.15), say: 's6_cams' },
      { type: 'place', parts: ['deep', 'medium', 'shallow'], say: 's6_drawers', hint: 's6_drawers_h' },
      { type: 'place', parts: ids('handle', 3), say: 's6_handles', hint: 's6_handles_h' },
      { type: 'place', parts: ['bracket'], say: 's6_bracket', hint: 's6_bracket_h' },
      { type: 'fix', tool: 'screwdriver', at: [[-0.075, 1.0, -0.19], [0.075, 1.0, -0.19]], say: 's6_screws' },
    ],
    quiz: { say: 's6_q', answer: 0, options: [
      'To stop the chest tipping over.', 'To help the drawers slide.', 'To hold the handles on.'] },
  },
];
SECONDARY.forEach(L => { L.section = 'secondary'; L.toolChoice = true; });

export const LEVELS = [...PRIMARY, ...SECONDARY];
export const SECTIONS = [
  { key: 'primary', title: 'Primary Level', sub: 'Years 3–4', label: 'Level' },
  { key: 'secondary', title: 'Secondary Level', sub: 'Years 6–7', label: 'Build' },
];
