// Police tests. Open index.html?cops, load this file (a script tag from the console), then: await copsBoot(); copsBust(); copsChase(7, 0, 2500)
// The game is stepped by hand at 30 frames a second, so it also runs in a hidden tab.
window.TESTING = 1;
window.errs = []; { const ce = console.error; console.error = (...a) => { errs.push(a.map(x => x && x.stack || String(x)).join(' ').slice(0, 500)); ce(...a); }; }
window.copsBoot = async (id = 'gpo') => { let b; for (let i = 0; i < 120; i++) { b = [...document.querySelectorAll('button')].find(e => /Enter the city/.test(e.textContent) && e.offsetWidth); if (b || typeof traffic !== 'undefined' && traffic && RM.on) break; await new Promise(r => setTimeout(r, 500)); } if (b) b.click(); await new Promise(r => setTimeout(r, 700)); startRoam(id); step(1); if (window.M0 === undefined) window.M0 = RM.money; return 'ready'; };
// the fines in these tests are real: put the money back when done
window.copsMoney = (m = window.M0) => { RM.money = m; step(4); return RM.money; };
window.step = (s, f) => { const n = Math.round(s * 30); for (let i = 0; i < n; i++) { roamFrame(1 / 30); if (f && f(i) === false) break; } };
window.atPost = (i, u = 14, w = 8) => { const p = COPS.posts[i]; placeAt(p.at[0] + u, p.at[1] + w, p.x, p.z); step(2); return p; };
window.getcar = (k = 'car') => { const e = roadNear(RM.x, RM.z, 200), car = addVehicle(k, e.x + e.tz * 2, e.z - e.tx * 2, Math.atan2(e.tz, e.tx)); takeVehicle({ own: car, k }); for (let i = 0; i < 400 && RIDE.busy(); i++) step(1 / 30); return car; };
// a careful driver: follows the route, slows for what is ahead and steers round it, presses R when stuck
window.autodrive = (tx, tz, vmax) => {
  let P = null, ri = 1, t = 0, stuck = 0; return () => {
    const v = RM.veh; if (!v) return; if (!P || (t -= 1 / 30) < 0 && ri >= P.length - 1) { const r = gpsRoute(v.x, v.z, tx, tz); P = r ? r.pts : null; ri = 1; t = 2; } if (!P) { RM.keys = {}; return; }
    const look = 8 + Math.abs(v.v) * .6; while (ri < P.length - 1 && Math.hypot(P[ri][0] - v.x, P[ri][1] - v.z) < look) ri++; const p = P[ri], q = P[ri - 1], hx = p[0] - q[0], hz = p[1] - q[1], l = Math.hypot(hx, hz) || 1, ax = p[0] + hz / l * 1.7, az = p[1] - hx / l * 1.7, c = Math.cos(v.yaw), s = Math.sin(v.yaw);
    let a = Math.atan2(az - v.z, ax - v.x) - v.yaw; a = ((a + Math.PI) % 6.28319 + 6.28319) % 6.28319 - Math.PI; let want = vmax * (1 - .6 * Math.min(1, Math.abs(a) / .9));
    for (const o of others(v)) { const dx = o.x - v.x, dz = o.z - v.z, g = dx * c + dz * s, la = dz * c - dx * s; if (g < 1 || g > 12 + Math.abs(v.v) * 1.2 || Math.abs(la) > 2.2) continue; a += (la > 0 ? -1 : 1) * Math.max(.1, .5 - g * .02); want = Math.min(want, Math.max(4, (o.v || 0) * (o.tx * c + o.tz * s) + 3 + g * .6)); }
    RM.keys = { w: v.v < want, s: v.v > want + 3, a: a < -.06, d: a > .06 }; if (Math.abs(v.v) < 1) { if (++stuck > 50) { unstick(); stuck = 0; P = null; } } else stuck = 0;
  };
};
const line = (i, car) => [(i / 30) | 0, 's' + COPS.stars, COPS.seen ? 'seen' : 'hid' + COPS.hide.toFixed(0), car ? Math.round(Math.abs(car.v) * 3.6) + 'kmh' : 'foot', COPS.vehicles.filter(v => v.mode === 'chase').map(v => v.kind[0] + Math.round(Math.hypot(v.x - RM.x, v.z - RM.z)) + '@' + Math.round(v.v * 3.6)).join(','), 'o' + COPS.officers.map(o => o.mode[0] + Math.round(Math.hypot(o.x - RM.x, o.z - RM.z))).join('/'), 'blk' + COPS.blocks.length].join(' ');
// one star beside a post, standing still: busted, fined, back at the post
window.copsBust = (pi = 0) => { const p = atPost(pi), m0 = RM.money; COPS.set(1); let tB = null; step(30, i => { if (COPS.busted && tB === null) tB = i / 30; if (tB !== null && !COPS.busted) return false; }); return { busted_after: tB, fine: m0 - RM.money, stars: COPS.stars, metres_from_post: Math.round(Math.hypot(RM.x - p.x, RM.z - p.z)), errs }; };
// n stars in a vehicle at a post, then drive (dx, dz) away. keep: put the stars back to n when the test driver's own crashes add more
window.copsChase = (pi = 7, dx = 0, dz = 2500, n = 2, k = 'car', secs = 150, keep = true, vmax = 30) => {
  startRoam('gpo'); atPost(pi); const car = getcar(k), drive = autodrive(RM.x + dx, RM.z + dz, vmax), log = [], x0 = RM.x, z0 = RM.z; COPS.set(n); let tFree = null, most = 0; const t0 = performance.now(); let fr = 0;
  step(secs, i => { fr++; drive(); if (keep && COPS.stars > n) COPS.set(n); most = Math.max(most, COPS.vehicles.filter(v => v.mode === 'chase').length); if (i % 150 === 0) log.push(line(i, car)); if (COPS.busted) return false; if (!COPS.stars) { tFree = i / 30; return false; } });
  return { free_after: tFree, busted: COPS.busted, went: Math.round(Math.hypot(RM.x - x0, RM.z - z0)), most_chasers: most, ms_per_frame: +((performance.now() - t0) / fr).toFixed(2), log, errs };
};
