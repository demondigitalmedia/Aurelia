/* =====================================================================
   FLIGHTLINE · TARGET SOLVER  (v0.1)
   Pick a spot, get the throw. Given a disc and the conditions, find the release that
   puts the disc on the spot (where it comes to rest, or where it first lands) with the
   least arm speed. "Most efficient" means least effort: the slowest arm that gets there.

   It tries a set of lines (hyzer through flat to anhyzer), and for each one solves arm
   speed and aim together: bisect the arm speed on distance, nudge the aim on the miss to
   the side. The best line then gets a launch angle check (lower and higher).

   It does no physics itself. The caller passes run(throw) which flies one throw with the
   real engine and returns { land: {x, y}, rest: {x, y} } in feet, tee at the origin,
   +y downrange, +x to the right. So it honors whatever the caller simulates: wind,
   slope, surface, temperature, release height.

   solve() is a generator: it yields after every simulated throw so a page can spread the
   work across frames and stay smooth. solveNow() runs it to the end in one go.
   ===================================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FlightlineTarget = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const DEG = 180 / Math.PI;
  const LINES = [-40, -30, -20, -12, -6, 0, 6, 12, 20, 30, 40];   // disc angle: − hyzer, + anhyzer
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // opts: { run, target: {x, y}, goal: 'rest' | 'land', launch, noseOffset, minMph, maxMph, maxAim, lines }
  function* solve(opts) {
    const T = opts.target, goal = opts.goal === 'land' ? 'land' : 'rest';
    const dist = Math.hypot(T.x, T.y), ux = T.x / dist, uy = T.y / dist;
    const direct = Math.atan2(T.x, T.y) * DEG;
    const minMph = opts.minMph || 5, maxMph = opts.maxMph || 95, maxAim = opts.maxAim || 30;
    const noseOff = opts.noseOffset != null ? opts.noseOffset : -2;
    const tol = Math.max(4, 0.03 * dist);
    let sims = 0;
    const fly = function* (t) { sims++; const r = opts.run(t); yield sims; return r; };
    // where it ends up relative to the spot: along the line to the spot, and off to its side (+ right)
    const read = r => { const p = r[goal] || r.rest; return { along: p.x * ux + p.y * uy, side: p.x * uy - p.y * ux, err: Math.hypot(p.x - T.x, p.y - T.y), p }; };

    function* line(hyzer, launch, seed) {
      let aim = seed ? seed.aim : direct, lo = minMph, hi = maxMph, best = null;
      const take = (mph, r) => { const q = read(r); if (!best || q.err < best.err) best = { arm: mph, aim, err: q.err, p: q.p, res: r }; return q; };
      // can it get there at all? (full arm, aimed straight at the spot)
      let q = take(hi, yield* fly({ arm: hi, hyzer, launch, nose: launch + noseOff, aim }));
      aim = clamp(aim - Math.atan2(q.side, Math.max(dist, q.along)) * DEG * 0.9, -maxAim, maxAim);
      if (q.along < dist - tol) return Object.assign(best, { hyzer, launch, nose: launch + noseOff, reach: false });
      for (let i = 0; i < 11; i++) {
        const mid = (lo + hi) / 2;
        q = take(mid, yield* fly({ arm: mid, hyzer, launch, nose: launch + noseOff, aim }));
        if (q.along < dist) lo = mid; else hi = mid;
        aim = clamp(aim - Math.atan2(q.side, Math.max(dist, q.along)) * DEG * 0.9, -maxAim, maxAim);
        if (hi - lo < 0.4) break;
      }
      // settle the aim at the found speed
      for (let i = 0; i < 2; i++) {
        q = take(hi, yield* fly({ arm: hi, hyzer, launch, nose: launch + noseOff, aim }));
        if (q.err < tol * 0.4) break;
        aim = clamp(aim - Math.atan2(q.side, Math.max(dist, q.along)) * DEG, -maxAim, maxAim);
      }
      return Object.assign(best, { hyzer, launch, nose: launch + noseOff, reach: best.err <= tol });
    }

    const la = opts.launch != null ? opts.launch : 10;
    const found = [];
    for (const h of (opts.lines || LINES)) found.push(yield* line(h, la));
    // efficiency: least arm speed among the lines that get there; a hair of preference for flatter releases
    const score = s => s.arm + 0.04 * Math.abs(s.hyzer) + (s.reach ? 0 : 1000 + s.err);
    found.sort((a, b) => score(a) - score(b));
    let top = found[0];
    // launch check on the winner: a little lower and a little higher
    if (top.reach) for (const d of [-4, 4]) {
      const s = yield* line(top.hyzer, clamp(la + d, 0, 30), top);
      if (s.reach && score(s) < score(top) - 0.3) { found.push(s); top = s; }
    }
    found.sort((a, b) => score(a) - score(b));
    const fam = f => found.filter(s => s.reach && f(s.hyzer)).sort((a, b) => score(a) - score(b))[0] || null;
    return {
      best: found[0], target: T, goal, dist, tol, sims,
      lines: { hyzer: fam(h => h < -3), flat: fam(h => Math.abs(h) <= 3), anhyzer: fam(h => h > 3) },
      all: found,
    };
  }

  function solveNow(opts) { const g = solve(opts); let s; do s = g.next(); while (!s.done); return s.value; }

  return { solve, solveNow, LINES, version: '0.1' };
});
