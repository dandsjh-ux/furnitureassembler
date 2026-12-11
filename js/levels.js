// Furniture levels, simplest first.
// part: { id, name, shape: 'box'|'cyl'|'ball', size, color, at:[x,y,z] }
//   box size = [width, height, depth]; cyl size = [radius, height]; ball size = [radius]
// step: { type: 'place', parts:[ids], say } or { type: 'screw', at:[[x,y,z]...], say }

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

export const LEVELS = [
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
