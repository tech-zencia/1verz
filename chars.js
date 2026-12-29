/* The ready characters. Each player picks one in the start screen ("Character"); friends in the same room see that one.
   Sanjay (sanjay.js), two more with his clothes recoloured, the police inspector (police.js) and Sheru Bhai (sheru.js). The low-poly kurta man is for crowds only.
   A new one: tools/characters/autorig.py and mk_static.py make the file, then one line in the list below. The player's own avatar (me.js), where there is one, is drawn only on the player's own
   screen: friends see Sanjay in its place, and nobody else can pick it.
   CHARS.list: [{ id, name, about, say, by, model, ... }] · CHARS.get(id) · CHARS.mine (the choice, 'me' = own avatar) · CHARS.send() the id friends are told
   CHARS.own: there is an own avatar · CHARS.self: its entry for the character page (charpage.js), which the "Character" button in the start screen opens */
'use strict';
const CHARS = (() => {
  const S = typeof SANJAY !== 'undefined' ? SANJAY : null, K = typeof KURTA !== 'undefined' ? KURTA : null, own = typeof ME_MODEL !== 'undefined';
  const every = [
    { id: 'a', name: 'Sanjay', about: 'jacket and glasses', say: 'The Lucknow regular in his brown jacket.', by: 'Mrxxx', model: S },
    { id: 'b', name: 'Arjun', about: 'green jacket', say: 'Sanjay\'s build in a green jacket, without the glasses.', by: 'Mrxxx, recoloured for this game', model: S, hue: 'hue-rotate(95deg) saturate(1.25)', hide: /glasses/, skin: [.9, .84, .8] },
    { id: 'c', name: 'Kabir', about: 'blue jacket', say: 'Blue jacket and lighter hair, without the glasses.', by: 'Mrxxx, recoloured for this game', model: S, hue: 'hue-rotate(205deg) saturate(1.3)', hide: /glasses/, hair: [.62, .5, .42] },
    { id: 'h', npc: true, name: 'Inspector', about: 'khaki police uniform', say: 'In khaki from cap to boots.', by: 'ayushcodemate', skin: [.8, .64, .54], cloth: [.8, .72, .58], model: typeof POLICE !== 'undefined' ? POLICE : null },
    { id: 'i', name: 'Claudia', about: 'white shirt and trousers', say: 'Office clothes, city shoes, always on time.', by: 'Renderpeople', model: typeof CLAUDIA !== 'undefined' ? CLAUDIA : null },
    { id: 'j', name: 'Rehan', about: 'blue kurta', say: 'Blue kurta, white pyjama, ready for Eid any day.', by: 'Himanshuvaid', model: typeof KURTAMAN !== 'undefined' ? KURTAMAN : null },
    { id: 'k', name: 'Faraz', about: 'maroon salwar kameez', say: 'Embroidered maroon kameez, loose salwar, bare feet.', by: 'Chenzoss', model: typeof SALWAR !== 'undefined' ? SALWAR : null },
    { id: 'g', name: 'Sheru Bhai', about: 'lion in a suit', say: 'A lion in a sharp suit. Too proud for a helmet.', by: 'game_developer_', bare: true, model: typeof SHERU !== 'undefined' ? SHERU : null }].filter(c => c.model), list = every.filter(c => !c.npc);   /* npc: only the game's own people wear it (the police, cops.js); players cannot pick it */
  const get = id => list.find(c => c.id === id) || list[0] || null, me = { list, get, npc: id => every.find(c => c.id === id) || null, mine: 'a', own, send: () => me.mine === 'me' ? 'a' : me.mine };
  me.self = { id: 'me', name: 'My own avatar', about: 'your own face and clothes', say: 'You, made from your own photos. Drawn on your screen only.', by: 'you, on Avaturn' };
  const set = (id, save) => { id = id === 'me' && own ? 'me' : (get(id) || {}).id || 'a'; if (HERO.pick(id === 'me' ? null : get(id)) === false) return false; me.mine = id; if (save) try { store.set('char', id); } catch (e) { } const s = document.getElementById('bChar'); if (s) s.textContent = 'Character: ' + (id === 'me' ? me.self.name : get(id).name) + ' \u203a'; return true; };
  me.set = id => set(id, true);
  addEventListener('load', () => {
    const q = new URLSearchParams(location.search).get('ch'); let first = own ? 'me' : 'a'; try { first = store.get('char', first); } catch (e) { }
    const at = document.getElementById('sGfx'), row = at && at.closest('.two');
    if (row && list.length) {
      const d = document.createElement('div'); d.className = 'two'; d.style.gridTemplateColumns = '1fr'; const b = document.createElement('button'); b.id = 'bChar'; b.className = 'alt'; b.type = 'button'; b.style.textAlign = 'left'; b.style.padding = '0 14px';
      b.addEventListener('click', () => { if (typeof CHARPAGE !== 'undefined') CHARPAGE.open(); }); d.append(b); row.after(d);
    }
    set(q || first, false);
  });
  return me;
})();
