// The shot list. keys: [t, x, y, z, focalMm, rollDeg, screenX, screenY(, aimX, aimY, aimZ)]  (see path.js)
// follow/craft: x right, y up, z behind. Places are a first pass until the city is standing; then each one is framed by eye.
const HERO = { duomo: [0, 0, 190], signoria: [-10, 420, 150], vecchio: [-240, 560, 190], croce: [560, 520, 170] };
export default {
  // long lens from ahead: the machine fills the frame, the dome slides behind it
  dome: { take: 'duomo', from: 6, seconds: 8, place: 'florence', time: 'golden', fstop: 2.8, hero: [HERO.duomo],
    keys: [[0, 9, 1.4, -46, 135, 0, -.12, .05], [4, 3, 0.6, -38, 135, -1, 0, 0], [8, -7, -.4, -33, 120, -2, .14, -.04]],
    tall: { keys: [[0, 6, 1.4, -46, 62, 0, 0, .1], [4, 2, .6, -40, 62, -1, 0, .05], [8, -5, -.4, -36, 58, -2, 0, 0]] } },
  // clamped to the left spar, looking back along the cloth at the pilot
  spar: { take: 'arno', from: 4, seconds: 6, place: 'florence', time: 'golden', mount: 'craft', aim: [0, .1, .2], fstop: 4, hand: .5, hero: [HERO.vecchio],
    keys: [[0, -3.9, .9, -2.2, 18, 0, .1, 0], [6, -3.7, .8, -2, 20, 0, .06, 0]],
    tall: { keys: [[0, -3, 1, -2.4, 16, 0, 0, 0], [6, -2.8, .9, -2.2, 17, 0, 0, 0]] } },
  // camera plane over the roofs, falling in behind as it dives
  dive: { take: 'dive', from: 3, seconds: 9, place: 'florence', time: 'morning', fstop: 5.6, hand: 1.4, hero: [HERO.duomo, HERO.signoria],
    keys: [[0, 16, 3, 10, 32, 3, -.2, 0], [4, 7, 4, 17, 28, -4, -.05, .1], [9, -3, 2.2, 13, 24, -6, .1, .1]],
    tall: { keys: [[0, 11, 3, 13, 22, 3, 0, 0], [4, 5, 4, 18, 20, -4, 0, .15], [9, -2, 2.2, 14, 18, -6, 0, .15]] } },
  // the slow heavy climb, from below against the dawn
  climb: { take: 'climb', from: 2, seconds: 8, place: 'florence', time: 'dawn', fstop: 2, hand: 1.6, hero: [HERO.croce],
    keys: [[0, 5, -6, -15, 50, 0, 0, .1], [8, -4, -8, -9, 40, 4, 0, -.05]],
    tall: { keys: [[0, 4, -7, -17, 28, 0, 0, .1], [8, -3, -9, -11, 26, 4, 0, -.05]] } },
};
