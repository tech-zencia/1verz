/* Voices: what people on the street shout at you, and the mission lines of jobs.js spoken aloud.
   Free and offline-friendly: the browser's own speech (speechSynthesis) reads the lines. A Hindi voice (hi-IN) reads the Hindi
   spelling, an Indian English voice (en-IN) reads the Roman spelling; with neither, street lines appear as a small caption only.
   Recorded clips can replace the built-in voice line by line: give a line a `file` (see LINES and SAID). Nothing is downloaded.
   Uses only: ROAM.on, RM, roaming(), traffic (walkers and cars of city.js), S.on, store, #jobSay of jobs.js, #bSnd. */
'use strict';
const VOICE = (() => {
  /* ---------- the one table of street lines ----------
     hi = Hindi spelling (for a Hindi voice), en = the same in Roman letters (for an Indian English voice and the caption),
     g = 'm' or 'f' if only men or only women say it, file = a recorded clip instead of the built-in voice:
     a path such as 'voice/miss1.mp3', or { m: 'voice/miss1-m.mp3', f: 'voice/miss1-f.mp3' }. Keep them mild: no slurs, no names. */
  const LINES = {
    miss: [                                              // you drove past very close
      { hi: 'अरे भैया!', en: 'Arre bhaiya!' },
      { hi: 'देख के चलो!', en: 'Dekh ke chalo!' },
      { hi: 'अंधा है क्या?', en: 'Andha hai kya?' },
      { hi: 'अरे अरे अरे! संभाल के!', en: 'Arre arre arre! Sambhaal ke!' },
      { hi: 'इतनी जल्दी किस बात की है?', en: 'Itni jaldi kis baat ki hai?' },
      { hi: 'आराम से भैया, आराम से!', en: 'Aaraam se bhaiya, aaraam se!' },
      { hi: 'बाल बाल बचे!', en: 'Baal baal bache!' },
      { hi: 'ये सड़क है, रेस का मैदान नहीं!', en: 'Yeh sadak hai, race ka maidaan nahin!' },
      { hi: 'हे भगवान!', en: 'Hey bhagwaan!', g: 'f' },
      { hi: 'आँखें खोल के चलाओ!', en: 'Aankhen khol ke chalao!' },
    ],
    horn: [                                              // you pressed the horn at them
      { hi: 'हाँ हाँ, सुन लिया!', en: 'Haan haan, sun liya!' },
      { hi: 'बजाते रहो, बजाते रहो!', en: 'Bajaate raho, bajaate raho!' },
      { hi: 'अरे जा रहे हैं भाई!', en: 'Arre ja rahe hain bhai!' },
      { hi: 'हॉर्न से रास्ता नहीं खुलता!', en: 'Horn se raasta nahin khulta!' },
      { hi: 'कान फोड़ोगे क्या?', en: 'Kaan phodoge kya?' },
      { hi: 'थोड़ा सब्र करो!', en: 'Thoda sabr karo!' },
      { hi: 'उड़ के जाऊँ क्या?', en: 'Ud ke jaoon kya?' },
    ],
    bump: [                                              // you hit their vehicle
      { hi: 'अरे! ये क्या किया?', en: 'Arre! Yeh kya kiya?' },
      { hi: 'गाड़ी ठोक दी!', en: 'Gaadi thok di!' },
      { hi: 'चलाना नहीं आता क्या?', en: 'Chalaana nahin aata kya?' },
      { hi: 'नई गाड़ी थी भैया!', en: 'Nayi gaadi thi bhaiya!' },
      { hi: 'लाइसेंस कहाँ से लिया?', en: 'License kahaan se liya?' },
      { hi: 'अब इसका खर्चा कौन देगा?', en: 'Ab iska kharcha kaun dega?' },
      { hi: 'ब्रेक भी होता है गाड़ी में!', en: 'Brake bhi hota hai gaadi mein!' },
      { hi: 'पूरा बम्पर तोड़ दिया!', en: 'Poora bumper tod diya!' },
      { hi: 'ये क्या तरीका है चलाने का?', en: 'Yeh kya tareeka hai chalaane ka?' },
    ],
    nudge: [                                             // crash.js: you only touched their vehicle
      { hi: 'अरे, धीरे!', en: 'Arre, dheere!' },
      { hi: 'गाड़ी लग गई भैया!', en: 'Gaadi lag gayi bhaiya!' },
      { hi: 'थोड़ी दूरी रखो!', en: 'Thodi doori rakho!' },
      { hi: 'अरे, टच हो गया!', en: 'Arre, touch ho gaya!' },
      { hi: 'पीछे से मत घुसो!', en: 'Peeche se mat ghuso!' },
    ],
    spill: [                                             // crash.js: you knocked a rider off their two-wheeler
      { hi: 'आह! गिरा दिया रे!', en: 'Aah! Gira diya re!' },
      { hi: 'अरे मेरी गाड़ी!', en: 'Arre meri gaadi!' },
      { hi: 'उफ़! हाथ छिल गया!', en: 'Uff! Haath chhil gaya!' },
      { hi: 'हाय! मेरा घुटना!', en: 'Haay! Mera ghutna!' },
      { hi: 'अरे देख के चलाओ यार!', en: 'Arre dekh ke chalao yaar!' },
      { hi: 'पागल हो क्या? गिरा दिया!', en: 'Paagal ho kya? Gira diya!' },
      { hi: 'आह! पूरी बाइक गिरा दी!', en: 'Aah! Poori bike gira di!' },
    ],
    up: [                                                // the same rider, getting up again
      { hi: 'ठीक हूँ, ठीक हूँ।', en: 'Theek hoon, theek hoon.' },
      { hi: 'हेलमेट ने बचा लिया।', en: 'Helmet ne bacha liya.' },
      { hi: 'अब गाड़ी कौन ठीक कराएगा?', en: 'Ab gaadi kaun theek karaayega?' },
      { hi: 'अगली बार देख के चलाना।', en: 'Agli baar dekh ke chalaana.' },
      { hi: 'उफ़, कपड़े ख़राब हो गए।', en: 'Uff, kapde kharaab ho gaye.' },
    ],
    see: [                                               // someone on the footpath saw you crash, or jumped out of the way
      { hi: 'अरे बाप रे!', en: 'Arre baap re!' },
      { hi: 'संभाल के भैया!', en: 'Sambhaal ke bhaiya!' },
      { hi: 'हाय राम!', en: 'Haay Raam!', g: 'f' },
      { hi: 'ये क्या हो रहा है?', en: 'Yeh kya ho raha hai?' },
      { hi: 'बच के! बच के!', en: 'Bach ke! Bach ke!' },
      { hi: 'धीरे चलाओ ना!', en: 'Dheere chalao na!' },
    ],
    hit: [                                               // crash.js: you knocked this person over
      { hi: 'आह! गिरा दिया!', en: 'Aah! Gira diya!' },
      { hi: 'उफ़! मेरा पैर!', en: 'Uff! Mera pair!' },
      { hi: 'दिखता नहीं क्या?', en: 'Dikhta nahin kya?' },
      { hi: 'अरे बाप रे! मार ही डालोगे!', en: 'Arre baap re! Maar hi daaloge!' },
      { hi: 'हाय! मेरी कमर!', en: 'Haay! Meri kamar!' },
    ],
    block: [                                             // you stand in front of a waiting vehicle
      { hi: 'अरे हटो ना आगे से!', en: 'Arre hato na aage se!' },
      { hi: 'रास्ता दो भाई!', en: 'Raasta do bhai!' },
      { hi: 'यहीं घर बसाओगे क्या?', en: 'Yahin ghar basaoge kya?' },
      { hi: 'चलो चलो, आगे बढ़ो!', en: 'Chalo chalo, aage badho!' },
      { hi: 'पूरा जाम लगा दिया!', en: 'Poora jaam laga diya!' },
      { hi: 'भैया, साइड में लगाओ!', en: 'Bhaiya, side mein lagao!' },
      { hi: 'ऑफ़िस के लिए देर हो रही है!', en: 'Office ke liye der ho rahi hai!' },
    ],
    walk: [                                              // you ran into someone on foot
      { hi: 'अरे, धक्का मत दो!', en: 'Arre, dhakka mat do!' },
      { hi: 'देख के चलो भैया!', en: 'Dekh ke chalo bhaiya!' },
      { hi: 'आराम से!', en: 'Aaraam se!' },
      { hi: 'जगह बहुत है, उधर से जाओ!', en: 'Jagah bahut hai, udhar se jao!' },
      { hi: 'अरे अरे!', en: 'Arre arre!' },
    ],
    road: [                                              // you are on foot in the road and a vehicle comes
      { hi: 'सड़क से हटो!', en: 'Sadak se hato!' },
      { hi: 'बीच सड़क में क्यों खड़े हो?', en: 'Beech sadak mein kyon khade ho?' },
      { hi: 'फ़ुटपाथ पे चलो भैया!', en: 'Footpath pe chalo bhaiya!' },
      { hi: 'अरे, किनारे हो जाओ!', en: 'Arre, kinaare ho jao!' },
    ],
  };
  /* mission speakers of jobs.js: g = voice, p = pitch, r = speed. Anyone not listed gets a voice from their name. */
  const WHO = { Guddu: { g: 'm', p: 1, r: 1.06 }, Meena: { g: 'f', p: 1.02, r: 1.04 }, Zoya: { g: 'f', p: 1.22, r: 1.14 }, Nani: { g: 'f', p: .78, r: .9 }, Bablu: { g: 'm', p: .74, r: 1 } };
  /* recorded mission lines: the exact subtitle text -> a clip, e.g. 'Perfect. Now we can call it a morning.': 'voice/guddu03.mp3' */
  const SAID = {};
  /* seconds before the same kind of event is answered again */
  const WAIT = { miss: 5, horn: 4, bump: 3.5, nudge: 7, spill: 1.5, up: 3, see: 6, hit: 2.5, block: 10, walk: 6, road: 7 };
  const FAR = 24;                                        // metres: nobody further away is heard

  const synth = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;
  const save = typeof store !== 'undefined' ? store : { get: (k, d) => d, set() { } };
  const V = { on: save.get('voice', true) !== false, lines: LINES, who: WHO, said: SAID, log: [], kind: 'none', caption: true, rec: true, recorded: 0 };
  const sound = () => typeof S === 'undefined' || S.on;
  const live = () => V.on && sound();

  /* ---------- which voices this device has ---------- */
  const MAN = /hemant|madhur|ravi|prabhat|rishi|aarav|arjun|kunal|rehaan|david|mark|george|daniel|james|guy|\bmale/i,
    WOMAN = /kalpana|swara|heera|neerja|lekha|veena|ananya|aashi|kavya|zira|hazel|susan|samantha|aria|jenny|female|google/i;
  let got = null;
  function voices() {
    if (got) return got; const o = { hi: [], in: [], en: [] }; if (!synth) return o; let L = []; try { L = synth.getVoices(); } catch { }
    for (const v of L) { const l = v.lang.replace('_', '-').toLowerCase(), g = MAN.test(v.name) && !/female/i.test(v.name) ? 'm' : WOMAN.test(v.name) ? 'f' : '', e = { v, g }; if (l.startsWith('hi')) o.hi.push(e); else if (l === 'en-in') o.in.push(e); else if (l.startsWith('en')) o.en.push(e); }
    for (const k in o) o[k].sort((a, b) => (b.v.localService ? 1 : 0) - (a.v.localService ? 1 : 0));   // voices on the device first: they also work offline
    V.kind = o.hi.length ? 'hi' : o.in.length ? 'en-IN' : o.en.length ? 'en' : 'none'; if (L.length) got = o; return o;
  }
  if (synth) { try { synth.addEventListener('voiceschanged', () => { got = null; voices(); }); } catch { } voices(); }
  /* a voice from the first group that has any; pitch makes up for a missing man or woman */
  function voiceFor(groups, g, p) {
    const o = voices(); for (const k of groups) { const L = o[k]; if (!L.length) continue; const e = L.find(q => q.g === g) || L[0], has = e.g || 'f'; return { v: e.v, k, pitch: has === g ? p : g === 'm' ? p * .62 : Math.min(2, p * 1.55) }; } return null;
  }

  /* ---------- recorded clips: voice/pack.js lists the ones that exist, named by a hash of who speaks and the text ---------- */
  let clipDir = '', clipSet = new Set();
  const clipKey = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return ('0000000' + h.toString(16)).slice(-8); };   // as key() in tools/voicegen.py
  const clip = k => { const h = clipKey(k); return V.rec && clipSet.has(h) ? clipDir + h + '.mp3' : null; };
  V.clips = (dir, list) => { clipDir = dir; clipSet = new Set(list.split(' ')); V.recorded = clipSet.size; };

  /* ---------- saying something ---------- */
  let now = null, clips = [], capT = 0, cap = null;      // now = what the built-in voice is saying: { pri, u }
  const busy = () => !!now || clips.length > 0 || !!(synth && (synth.speaking || synth.pending));
  function hush(all) { if (now && (all || now.pri < 2)) { now = null; try { synth.cancel(); } catch { } } for (const c of clips.slice()) if (all || c.pri < 2) { try { c.a.pause(); } catch { } clips.splice(clips.indexOf(c), 1); } }
  function note(o, how) { V.log.push({ t: typeof RM !== 'undefined' ? +RM.t.toFixed(1) : 0, why: o.why, who: o.who || '', g: o.g, text: o.en || o.text, vol: +o.vol.toFixed(2), how }); if (V.log.length > 40) V.log.shift(); }
  function caption(t) {
    if (!V.caption || typeof document === 'undefined') return; if (!cap) { cap = document.createElement('div'); cap.id = 'vSay'; cap.setAttribute('aria-hidden', 'true'); cap.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:132px;z-index:6;padding:4px 12px;border-radius:12px;background:#14110fb8;color:#fff;font:italic 15px/1.3 system-ui,sans-serif;pointer-events:none;transition:opacity .3s;max-width:80vw;text-align:center'; document.body.append(cap); }
    cap.textContent = '\u201C' + t + '\u201D'; cap.style.opacity = 1; capT = 2.2;
  }
  /* o: { hi, en } or { text } (English, missions), file, g, vol 0..1, p pitch, r rate, pri 1 street / 2 mission, why, who */
  function speak(o) {
    if (!live()) return false; const f = o.file && (typeof o.file === 'string' ? o.file : o.file[o.g] || o.file.m || o.file.f);
    if (f && typeof Audio !== 'undefined') {
      if (o.pri > 1) hush(true); else if (clips.length > 0 || now) return false;
      const a = new Audio(f), c = { a, pri: o.pri }; a.volume = clamp(o.vol * .85, 0, 1); try { a.preservesPitch = false; a.playbackRate = o.pri > 1 ? 1 : clamp(1 + (o.p - 1) * .55, .88, 1.12); } catch { }
      if (o.pri > 1 && o.text) a.onloadedmetadata = () => { const room = 1.9 + o.text.length * .055; if (a.duration > room) try { a.preservesPitch = true; a.playbackRate = Math.min(1.22, a.duration / room); } catch { } };   // jobs.js shows a line for 1.6 s + .055 s a letter; the clip ends in half a second of silence
      const end = () => { const i = clips.indexOf(c); if (i >= 0) clips.splice(i, 1); }; a.onended = end; a.onerror = () => { end(); speak({ ...o, file: null }); }; clips.push(c); const pl = a.play(); if (pl && pl.catch) pl.catch(end); note(o, 'clip'); return true;
    }
    const pick = o.text ? voiceFor(['in', 'hi', 'en'], o.g, o.p) : voiceFor(['hi', 'in'], o.g, o.p);
    if (!pick || typeof SpeechSynthesisUtterance === 'undefined') { if (!o.text) { caption(o.en); note(o, 'caption'); } return false; }
    if (o.pri < 2 && busy()) return false; if (o.pri > 1 && clips.length) hush(true);
    let t = o.text || (pick.k === 'hi' ? o.hi : o.en); if (o.text && pick.k !== 'hi') t = t.replace(/\s*\([^)]*[^\x00-\x7f][^)]*\)/g, ''); t = t.replace(/₹\s*/g, 'rupees ');
    const u = new SpeechSynthesisUtterance(t); u.voice = pick.v; u.lang = pick.v.lang; u.volume = clamp(o.vol, 0, 1); u.pitch = clamp(pick.pitch, .1, 2); u.rate = clamp(o.r || 1, .6, 1.6);
    const me = { pri: o.pri, u }, done = () => { if (now === me) now = null; }; u.onend = u.onerror = done; u.onstart = () => { me.go = 1; };
    const cut = !!now || synth.speaking || synth.pending; if (cut) { now = null; try { synth.cancel(); } catch { } } now = me; me.t = 2 + t.length * .12;
    const go = () => { if (now !== me) return; try { synth.resume(); synth.speak(u); } catch { done(); } }; if (cut) setTimeout(go, 90); else go();   // Chrome drops a line spoken straight after cancel()
    note(o, pick.k); return true;
  }

  /* ---------- street reactions ---------- */
  const bag = {}, cool = {}; let quiet = 0, scanT = 0, blockT = 0, n0 = 0;
  const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };
  function line(why, g) { let b = bag[why]; for (let k = 0; k < 2; k++) { if (!b || !b.length) { b = bag[why] = LINES[why].map((_, i) => i).sort(() => Math.random() - .5); if (b.length > 1 && b[b.length - 1] === bag[why + '0']) b.unshift(b.pop()); } const j = b.findIndex(i => !LINES[why][i].g || LINES[why][i].g === g); if (j >= 0) { const i = b.splice(j, 1)[0]; bag[why + '0'] = i; return LINES[why][i]; } b = null; } return null; }
  const lady = p => p.kind ? /kurti|saree|jeans/.test(p.kind) : !!p.lady;
  /* who = a walker or a traffic vehicle (anything with x, z); it will not speak again for a while */
  /* force: this person was just hit, so they speak even if they or someone else spoke a moment ago (a mission line still wins) */
  function react(why, who, d, isCar, force) {
    if (!live() || cool[why] > 0 || !LINES[why]) return false; const t = RM.t;
    if (force) { if (now && now.pri > 1 || clips.some(c => c.pri > 1)) return false; hush(); }
    else if (quiet > 0 || now || clips.length > 0 || synth && (synth.speaking || synth.pending) || who.vt && t - who.vt < 20) return false;
    const vol = clamp(1.15 - d / FAR, 0, 1) ** 1.6 * (isCar && !RM.veh ? .9 : 1) * (RM.veh && RM.first ? .85 : 1); if (vol < .06) return false;
    if (who.vg === undefined) { const sd = isCar && typeof who.seed === 'number' ? n => { const q = Math.sin(who.seed * 12.9898 + n * 78.233) * 43758.5453; return q - Math.floor(q); } : Math.random; who.vg = isCar ? (sd(1) < .14 ? 'f' : 'm') : lady(who) ? 'f' : 'm'; who.vp = .84 + sd(2) * .32; who.vr = .98 + sd(3) * .2; }
    const l = line(why, who.vg); if (!l) return false; cool[why] = WAIT[why] || 5; quiet = 2.2 + Math.random() * 1.6; who.vt = t;
    speak({ hi: l.hi, en: l.en, file: l.file || clip('s|' + who.vg + '|' + l.en), g: who.vg, vol, p: who.vp, r: who.vr, pri: 1, why }); return true;
  }
  function walkers(f) { const c = typeof traffic !== 'undefined' && traffic && traffic.c; if (c) for (const p of c.list) if (p.r) f(p); }
  function cars(f) { if (typeof traffic !== 'undefined' && traffic && traffic.kinds) for (const K of traffic.kinds) for (const c of K.a) if (c.r && c.on) f(c); }
  function nearest(each, test) { let b = null, bd = 1e9; each(o => { const dx = o.x - RM.x, dz = o.z - RM.z, d = Math.hypot(dx, dz); if (d < bd && !(o.vt && RM.t - o.vt < 20) && (!test || test(o, dx, dz, d))) { bd = d; b = o; } }); return b && { o: b, d: bd }; }
  function scan(dt) {
    const v = RM.veh, sp = RM.speed || 0, hx = Math.cos(v ? v.yaw : RM.yaw), hz = Math.sin(v ? v.yaw : RM.yaw);
    if (v && sp > 5) {                                   // a close pass at speed
      const half = v.g && typeof VEHICLES !== 'undefined' && VEHICLES[v.kind] ? VEHICLES[v.kind].wid / 2 : .8;
      const w = nearest(walkers, (p, dx, dz) => Math.abs(dx * hx + dz * hz) < 3.5 && Math.abs(dz * hx - dx * hz) < half + 1.5); if (w && react('miss', w.o, w.d)) return;
      const c = nearest(cars, (c, dx, dz, d) => d < 6 && Math.abs(dz * hx - dx * hz) < half + 1.9 && Math.abs(sp * hx - c.v * Math.cos(c.yaw)) + Math.abs(sp * hz - c.v * Math.sin(c.yaw)) > 6); if (c && Math.random() < .5 && react('miss', c.o, c.d, 1)) return;
    }
    if (!v && sp > 3) { const w = nearest(walkers, (p, dx, dz, d) => d < .8); if (w && react('walk', w.o, w.d)) return; }
    if (!v && typeof onRoad === 'function' && onRoad(RM.x, RM.z, -.6)) { const c = nearest(cars, (c, dx, dz, d) => d < 9 && c.v > 2.5 && -(dx * Math.cos(c.yaw) + dz * Math.sin(c.yaw)) > 1 && Math.abs(dz * Math.cos(c.yaw) - dx * Math.sin(c.yaw)) < 2.2); if (c && react('road', c.o, c.d, 1)) return; }
    /* a vehicle is waiting right behind you */
    const held = sp < .7 && nearest(cars, (c, dx, dz, d) => d < 12 && c.v < .8 && -(dx * Math.cos(c.yaw) + dz * Math.sin(c.yaw)) > 1.5 && Math.abs(dz * Math.cos(c.yaw) - dx * Math.sin(c.yaw)) < 2.4);
    if (held) { blockT += dt; if (blockT > 4 && react('block', held.o, held.d, 1)) blockT = -4; } else blockT = Math.max(0, blockT - dt * 2);
  }
  function horn() {                                      // H: somebody ahead answers, not every time
    if (!RM.veh || !roaming() || Math.random() < .3) return; const v = RM.veh, hx = Math.cos(v.yaw), hz = Math.sin(v.yaw), front = (o, dx, dz, d) => d < 16 && dx * hx + dz * hz > -1;
    const w = nearest(walkers, front), c = nearest(cars, front), a = w && (!c || w.d < c.d + 2) ? w : c; if (a) { const q = quiet; quiet = Math.min(quiet, 0); if (!react('horn', a.o, a.d, a === c)) quiet = q; }
  }
  function crash(v, k) {                                 // a hit: the other driver if there is one, else whoever saw it
    if (!roaming()) return; const c = nearest(cars, (c, dx, dz, d) => d < 7); quiet = Math.min(quiet, .2);
    if (c) { setTimeout(() => { if (RM.t - struckT > 1.2) react('bump', c.o, c.d, 1); }, 350); return; }   // crash.js speaks for traffic it saw being hit if (k > 4) { const w = nearest(walkers, (p, dx, dz, d) => d < 14); if (w) setTimeout(() => { if (RM.t - struckT > 1.2) react('see', w.o, w.d); }, 450); }
  }
  /* crash.js: 'spill'(c, speed) a traffic two-wheeler went down with its rider, 'bump'(c, speed) another traffic vehicle was hit (under 3.2 m/s a nudge).
     The rider cries out, and may say something milder when getting up; a driver shouts after the horn. Waits are in game time. */
  const later = []; let struckT = -9;
  const after = (s, f) => later.push({ t: RM.t + s, f }), far = c => Math.hypot(c.x - RM.x, c.z - RM.z);
  function spill(c, sp) {
    if (!roaming() || !c) return; struckT = RM.t; const up = (c.stun > 0 ? c.stun : 4.5) + .3;
    after(.4, () => react('spill', c, far(c), 1, 1)); if (Math.random() < .65) { let n = 0; const go = () => { if (now || clips.length) { if (n++ < 6) after(.3, go); return; } quiet = Math.min(quiet, 0); const vt = c.vt; c.vt = 0; if (!react('up', c, far(c), 1)) c.vt = vt; }; after(up, go); }   // waits for a line that is still being spoken
  }
  function bumped(c, sp) {
    if (!roaming() || !c) return; struckT = RM.t; const hard = !(sp < 3.2); if (!hard && Math.random() < .35) return;
    after(.5, () => { if (hard) react('bump', c, far(c), 1, 1); else { if (quiet < 1.2) quiet = Math.min(quiet, 0); react('nudge', c, far(c), 1); } });
  }
  /* crash.js tells of a walker who jumped away ('scare') or was knocked over ('hit'), and of things sent flying ('knock'): the person speaks, or someone who stood near */
  function other(why, a) { if (!roaming()) return; const at = a && typeof a.x === 'number' && typeof a.z === 'number' ? a : null, w = at && at.r && 'q' in at ? { o: at, d: Math.hypot(at.x - RM.x, at.z - RM.z) } : nearest(walkers, (p, dx, dz, d) => d < 14 && (!at || Math.hypot(p.x - at.x, p.z - at.z) < 6)); if (w) { quiet = Math.min(quiet, .2); react(why, w.o, w.d); } }

  /* ---------- mission lines: whatever jobs.js shows in #jobSay ---------- */
  let box = null, last = '';
  function mission() {
    if (!box) return; const name = box.firstChild ? box.firstChild.textContent : '', text = box.lastChild ? box.lastChild.textContent : '';
    if (box.hidden || !text) { last = ''; if (now && now.pri === 2 || clips.some(c => c.pri === 2)) hush(true); return; } const key = name + '|' + text; if (key === last) return; last = key;
    if (typeof TESTING !== 'undefined' && TESTING && !V.test) return;
    const w = WHO[name] || { g: hash(name === 'Passenger' ? text : name) % 5 < 2 ? 'f' : 'm', p: .88 + hash(name + text) % 30 / 100, r: 1.04 };
    quiet = Math.max(quiet, 2.5); speak({ text, file: SAID[text] || clip('j|' + name + '|' + text.replace(/ \([^)]*[^\x00-\x7f][^)]*\)$/, '')), g: w.g, vol: 1, p: w.p, r: w.r, pri: 2, why: 'job', who: name });
  }
  function watch() { if (box || typeof document === 'undefined' || typeof MutationObserver === 'undefined') return; box = document.getElementById('jobSay'); if (!box) return; new MutationObserver(mission).observe(box, { attributes: true, attributeFilter: ['hidden'], childList: true, characterData: true, subtree: true }); }

  /* ---------- the setting: a Voices button beside the sound button; it is silent whenever sound is off ---------- */
  let btn = null, shown = '';
  function label() { if (!btn) return; const t = V.on ? 'Voices on' : 'Voices off', k = t + sound(); if (k === shown) return; shown = k; btn.textContent = t; btn.style.opacity = sound() ? '' : '.5'; btn.title = (sound() ? '' : 'Sound is off. ') + 'Street shouts and spoken mission lines' + (V.kind === 'none' ? '. This device has no voice for them, so they stay as text' : ''); btn.setAttribute('aria-pressed', V.on); }
  V.set = v => { V.on = !!v; save.set('voice', V.on); if (!V.on) hush(true); label(); };
  function button() { if (btn || typeof document === 'undefined') return; const s = document.getElementById('bSnd'); if (!s) return; btn = document.createElement('button'); btn.id = 'bVoice'; btn.onclick = () => { V.set(!V.on); btn.blur(); }; s.after(btn); label(); }

  if (typeof ROAM !== 'undefined') {
    ROAM.on('start', () => { button(); watch(); voices(); quiet = 3; blockT = 0; later.length = 0; struckT = -9; for (const k in cool) cool[k] = 0; });
    ROAM.on('stop', () => { hush(true); later.length = 0; if (cap) cap.style.opacity = 0; });
    ROAM.on('tick', dt => {
      quiet -= dt; for (const k in cool) cool[k] -= dt; for (let i = later.length - 1; i >= 0; i--) if (RM.t >= later[i].t) later.splice(i, 1)[0].f(); if (now) { now.t -= dt; if (now.t < 0 && !(synth.speaking || synth.pending)) now = null; else if (now.t < -12) { now = null; try { synth.cancel(); } catch { } } }   // a lost end event must not block the street for good
      if (!sound() && (now || clips.length)) hush(true); if (!box && (n0 += dt) > 1) { n0 = 0; watch(); }
      if ((scanT -= dt) < 0) { scanT = .15; if (roaming() && live()) scan(.15); }
    });
    ROAM.on('hud', dt => { label(); if (cap && capT > 0 && (capT -= dt) <= 0) cap.style.opacity = 0; });
    ROAM.on('key', k => { if (k === 'h') horn(); });
    ROAM.on('crash', crash); ROAM.on('spill', spill); ROAM.on('bump', bumped); ROAM.on('scare', a => other('see', a)); ROAM.on('hit', a => other('hit', a)); ROAM.on('knock', (k, x, z) => { if (Math.random() < .35) other('see', { x, z }); });
  }
  if (typeof document !== 'undefined') { button(); watch(); }
  V.say = speak; V.react = react; V.voices = voices; V.busy = busy; V.hush = hush;
  return V;
})();
