// Flight Sandbox target solver: tap a spot, get the least-effort throw. Each answer must actually get there.
const S = require('path').join(__dirname, '..', 'engines') + '/';
const P = require(S + 'flightline-physics.js'), CT = require(S + 'ddm-contact.js'), M = require(S + 'ddm-materials.js'), TG = require(S + 'flightline-target.js');
const TOUCH = ['land', 'skip', 'hop', 'skuttle', 'roll', 'tombstone', 'dig', 'splash', 'fall'];
const runner = (disc, hz) => t => {
  const sv = P.CAL.stepHz; P.CAL.stepHz = hz;
  const r = P.simulate({ disc, hand: 'RHBH', armSpeed: t.arm, spin: Math.round(300 + 16 * t.arm), hyzer: t.hyzer, nose: t.nose, launchAngle: t.launch, aim: t.aim,
    releaseHeight: 4.6, tempF: 59, seed: 7, groundFt: () => 0, contact: CT.create({ materials: M, solidMaterials: M.solids, solids: [], surfaceAt: () => 'short_grass_dry', seed: 7 }) });
  P.CAL.stepHz = sv;
  const land = r.events.find(e => TOUCH.includes(e.type)); let last = r.samples[r.samples.length - 1];
  for (let i = r.samples.length - 1; i >= 0; i--) if (!r.samples[i].post) { last = r.samples[i]; break; }
  return { land: land ? { x: land.x, y: land.y } : { x: last.x, y: last.y }, rest: { x: last.x, y: last.y } };
};
let fail = 0;
const disc = { speed: 9, glide: 5, turn: -1, fade: 2 };
for (const [goal, T] of [['rest', { x: 0, y: 200 }], ['rest', { x: -60, y: 280 }], ['land', { x: 40, y: 250 }]]) {
  const s = TG.solveNow({ run: runner(disc, 150), target: T, goal, launch: 10 }), b = s.best;
  const full = runner(disc, 400)(b)[goal], err = Math.hypot(full.x - T.x, full.y - T.y);
  const ok = b.reach && err <= s.tol * 1.5;
  if (!ok) fail++;
  console.log(ok ? 'ok  ' : 'FAIL', goal, JSON.stringify(T), 'arm', b.arm.toFixed(1), 'hyzer', b.hyzer, 'aim', b.aim.toFixed(1), 'miss at full detail', err.toFixed(1), 'ft');
}
// a spot no arm can reach is reported as out of reach, not faked
const far = TG.solveNow({ run: runner(disc, 150), target: { x: 0, y: 900 }, goal: 'rest', launch: 10 });
if (far.best.reach) { fail++; console.log('FAIL 900 ft reported reachable'); } else console.log('ok   900 ft out of reach');
if (fail) process.exit(1);
