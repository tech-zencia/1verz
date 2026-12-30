/* The real streets along the way, stretch by stretch: road1.js .. road4.js each push one object on ROADSIDE and touch no
   other file.  All parts are optional:
   { name, hide(x, z) -> true where the made-up houses must go, hit(x, z) -> true where the city's own trees must go,
     y(x, z) -> ground height or null, paved(x, z) -> true where wheels count as on a road,
     lamps() pushes on LAMPS, build(put, lit) draws everything, plant(kinds, leafM, frondM) puts up trees }
   A stretch that fails is reported in the console and left out; the rest of the game goes on.  Load after residency.js. */
'use strict';
const ROADSIDE = [];
const rdTry = (o, f, ...a) => { if (!o[f]) return null; try { return o[f](...a); } catch (e) { console.error('ROADSIDE ' + o.name + ' ' + f, e); return null; } };
const rdAny = (f, x, z) => { for (const o of ROADSIDE) if (o[f] && o[f](x, z)) return true; return false; };
const rdHide = g => { const f = g.get; g.get = (x, z) => rdAny('hide', x, z) ? new B() : f.call(g, x, z); }, rdHit = (x, z) => rdAny('hit', x, z), rdPaved = (x, z) => rdAny('paved', x, z);
const rdY = (x, z) => { for (const o of ROADSIDE) if (o.y) { const h = o.y(x, z); if (h !== null && h !== undefined) return h; } return null; };
function rdLamps() { for (const o of ROADSIDE) rdTry(o, 'lamps'); }
function rdPlant(...a) { for (const o of ROADSIDE) rdTry(o, 'plant', ...a); }
function rdBuild(put, lit) { for (const o of ROADSIDE) hbOwn(() => rdTry(o, 'build', put, lit), 0); for (let i = CITYBOX.length - 6; i >= 0; i -= 6) if (rdAny('hide', CITYBOX[i], CITYBOX[i + 1])) CITYBOX.splice(i, 6); }
