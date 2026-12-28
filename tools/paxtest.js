// Load after passenger.js, then paxtest(from, to, card) walks a whole trip by following the arrow, at high speed
window.TESTING = 1; window.paxtest = (a, b, card, stop) => {
  startPax(a, b); const P = PX, seen = []; let n = 0, still = 0, lq = 0, ln = 0, err = '', maxGap = 0;
  P.bot = () => { const g = goal(); if (!g) return null; let x, z; if (g.car) { x = g.x - P.x; z = g.z - P.z; if (Math.abs(x) < .1 && g.z === 0) return null; return Math.atan2(z, x) || 1e-9; } const p = at(P.q, P.n), t = at(g[0], g[1]); x = t.x - p.x; z = t.z - p.z; if (Math.hypot(x, z) < .15) return null; return Math.atan2(z, x) || 1e-9; };
  while (G.mode === 'run' && n++ < 90000) {
    const lv = level() + (P.car ? '' : P.inside ? '+' : ''); if (seen[seen.length - 1] !== lv) seen.push(lv); if (stop && stop(n)) break;
    for (let i = 0; i < 2 && G.mode === 'run'; i++) step(1 / 60); paxMove(1 / 30); if (G.mode !== 'run') break; if (n % 3 === 0) { if (!P.car) hall.update(.1, true); crowd.update(.1, true); chooseService(); }
    train.pose(G.s, G.dir, trackN); const A = action(); if (A && /Buy/.test(A.t)) { A.f(); $('sTk').value = b; buy(card); } else if (A && /Tap/.test(A.t)) { const g = goal(); if (Math.hypot(g[0] - P.q, g[1] - P.n) < .5) A.f(); }
    if (P.walk && P.q === lq && P.n === ln && !P.car) { if (++still > 150) { err = `stuck ${level()} q ${(P.q - P.M.st.s).toFixed(2)} n ${P.n.toFixed(2)} goal ${JSON.stringify(goal().map((v, i) => +(i ? v : v - P.M.st.s).toFixed(2)))}`; break; } } else still = 0; lq = P.q; ln = P.n;
  }
  P.bot = null; return `${a}>${b} ${G.mode === 'end' ? 'ok' : 'FAIL ' + err + ' ' + $('nEn').textContent} ${Math.round(P.t)}s ₹${P.spent} ${Math.round(P.dist)}m ${G.mode === 'end' ? '' : seen.join(' ')}`; };
