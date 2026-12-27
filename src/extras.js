// More screens on top of the 3D world: talking friends and their puzzles, prizes, today's missions, the sticker book, the house tray, and progress for grown-ups.
import { save, store } from './save.js';
import { PAGES, PAGE_COINS, MISSIONS, MISSION_COINS, ALL_COINS, giftCoins, newDay, FURNITURE, WALLS, FLOORS, rare, buyHome, FOOD, feed, POWERS, PET_POWER, STAGES, GROW, stage, boost, layEgg, eggsLeft, EGG_WINS, EGG_PRICE, SKILLS, MEDALS } from './rewards.js';
import { flipLamp } from './logic3.js';
import { ITEMS, RARITY } from './logic.js';
import { sfx, speak } from './audio.js';

const $ = id => document.getElementById(id), GEM = [['#ff3d6e', 'M50 8L92 50 50 92 8 50z'], ['#18a8ff', 'M50 10a40 40 0 100 80 40 40 0 100-80z'], ['#ffc21f', 'M50 6l13 28 31 4-23 21 6 31-27-15-27 15 6-31L6 38l31-4z'], ['#22c06a', 'M14 14h72v72H14z'], ['#9a5cff', 'M50 10l42 76H8z']];
const gem = i => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${GEM[i][1]}" fill="${GEM[i][0]}" stroke="#fff" stroke-width="5" stroke-linejoin="round"/></svg>`, wait = ms => new Promise(r => setTimeout(r, ms)), TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-label="Done"><path d="M5 13l5 5 9-11"/></svg>';
export const TIERS = ['#9fb4dc', '#2f9aff', '#a04dff', '#ff9d0a'];

export function extras(app, ui, { COIN, show, on }) {
  // One toast at a time, and none on top of a prize.
  const line = []; let showing = false; const next = () => { showing = line.length > 0; if (!showing) return; if (!$('prize').hidden) return void setTimeout(next, 500); ui.toast1(line.shift()); setTimeout(next, 2500); };
  let close = null, page = 0, tab = 'floor';
  const card = (id, html) => { $(id).querySelector('.card').innerHTML = html; show(id); }, X = '<button class="x" data-x="1" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="#14224f" stroke-width="3.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
  const pics = () => { for (const e of document.querySelectorAll('img[data-p]')) { e.src = app.pic(e.dataset.p); e.removeAttribute('data-p'); } }, img = id => `<img alt="" data-p="${id}">`;
  Object.assign(ui, {
    /** Is a sheet covering the game? */
    sheet: () => [...document.querySelectorAll('.sheet')].some(e => !e.hidden),
    /* ---------- a friend talks ---------- */
    talk(name, text, buttons) { return new Promise(done => { $('talk').innerHTML = `<b>${name}</b><p>${text}</p><div class="row">${buttons.map((b, i) => `<button class="big" data-i="${i}" style="--c:${i ? '#8fa0c8' : '#22b573'}">${b}</button>`).join('')}</div>`; show('talk'); $('say').classList.add('off'); speak(text); const end = v => { show('talk', false); close = null; done(v); }; close = () => end(false); $('talk').onclick = e => { const b = e.target.closest('button'); if (b) { sfx('tap'); end(b.dataset.i === '0'); } }; }); },
    talkOff() { close?.(); show('puzzle', false); },
    /* ---------- puzzles: resolves true when solved, false when the player leaves ---------- */
    puzzle(q, name) {
      return new Promise(done => {
        const head = { riddle: 'Here is my riddle!', row: 'What comes next?', spell: 'Spell the magic word!', lamps: 'Turn on all the lamps!' }[q.kind]; let busy = false, typed = [], lamps = q.on;
        const body = () => q.kind === 'riddle' ? `<p class="rid">${q.text}</p><div class="opts">${q.options.map((o, i) => `<button class="big" data-o="${i}" style="--c:${['#ff4f9a', '#12a8ff', '#8b4dff'][i]}">${o}</button>`).join('')}</div>` : q.kind === 'row' ? `<div class="gems">${q.row.map(gem).join('')}<i>?</i></div><div class="opts flat">${q.options.map((o, i) => `<button class="tile" data-o="${i}">${gem(o)}</button>`).join('')}</div>` : q.kind === 'spell' ? `<p class="rid">${q.clue}</p><div class="slots">${[...q.word].map((_, i) => `<i>${typed[i] !== undefined ? q.mix[typed[i]] : ''}</i>`).join('')}</div><div class="keys">${q.mix.map((c, i) => `<button class="tile" data-l="${i}" ${typed.includes(i) ? 'disabled' : ''}>${c}</button>`).join('')}</div>` : `<p class="rid small">A tap changes a lamp and the ones next to it.</p><div class="lamps">${lamps.map((o, i) => `<button data-b="${i}" class="${o ? 'on' : ''}" aria-label="Lamp ${i + 1}, ${o ? 'on' : 'off'}"></button>`).join('')}</div>`;
        const draw = () => card('puzzle', X + `<h2>${head}</h2>${body()}`), end = v => { close = null; show('puzzle', false); done(v); }; draw(); close = () => end(false); speak(head); if (q.kind === 'riddle') setTimeout(() => !$('puzzle').hidden && speak(q.text), 1900);
        const wrong = async () => { sfx('bad'); const c = $('puzzle').querySelector('.card'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); }, right = async () => { busy = true; sfx('win'); $('puzzle').querySelector('.card').classList.add('yes'); speak('You solved it!'); await wait(1100); $('puzzle').querySelector('.card').classList.remove('yes'); end(true); };
        $('puzzle').onclick = e => {
          const b = e.target.closest('button'); if (!b || busy) return; const d = b.dataset; if (d.x) { sfx('tap'); return end(false); }
          if (d.o !== undefined) { if (q.options[d.o] === q.right) { if (q.kind === 'row') $('puzzle').querySelector('.gems i').innerHTML = gem(q.right); b.classList.add('ok'); right(); } else { b.disabled = true; wrong(); } }
          if (d.l !== undefined) { typed.push(+d.l); sfx('snap', typed.length); if (typed.length < q.word.length) return draw(); const w = typed.map(i => q.mix[i]).join(''); draw(); if (w === q.word) { speak(q.word.toLowerCase()); return right(); } wrong(); busy = true; setTimeout(() => { let k = 0; while (w[k] === q.word[k]) k++; typed = typed.slice(0, k); busy = false; draw(); }, 550); }
          if (d.b !== undefined) { lamps = flipLamp(lamps, +d.b); sfx('snap', lamps.filter(Boolean).length % 9); draw(); if (lamps.every(Boolean)) right(); }
        };
      });
    },
    /* ---------- a prize: resolves when it is collected ---------- */
    prize({ title, what, coins, line }) { return new Promise(done => { card('prize', `<h2>${title}</h2>${what ? `<div class="glowy">${img(what.id)}</div><p class="nm">${what.name}</p>` : ''}${coins ? `<div class="sum">${COIN}<span>+${coins}</span></div>` : ''}<p class="rid small">${line}</p><button class="big" data-x="1">Yes!</button>`); pics(); sfx('win'); speak(line); $('prize').onclick = e => { if (!e.target.closest('button')) return; sfx('buy'); show('prize', false); done(); }; }); },
    toast(text, coins) { line.push([text, coins]); if (!showing) next(); },
    toast1([text, coins]) { const e = document.createElement('div'); e.className = 'toast'; e.innerHTML = `<u>${TICK}</u><span>${text}</span>${coins ? `<b>+${coins}</b>` : ''}`; $('toasts').append(e); setTimeout(() => e.remove(), 3100); },
    /* ---------- the bag ---------- */
    dot() { newDay(save); const d = save.daily; $('bag').classList.toggle('new', !d.gift); },
    bag() { const d = save.daily; card('menu', X + `<h2>My things</h2><div class="bigs"><button data-go="house" style="--c:#ff7a4a">${img('h-sofa')}My house</button><button data-go="book" style="--c:#8b4dff">${img('fish')}Stickers<small>${save.stickers.length} of ${PAGES.reduce((n, p) => n + p.list.length, 0)}</small></button><button data-go="today" style="--c:#12a8ff">${img('gift')}Today<small>${d.gift ? `${d.list.filter(m => m.paid).length} of 3` : 'A gift for you!'}</small></button></div>`); pics(); },
    today() {
      newDay(save); store(); const d = save.daily; card('menu', X + `<h2>Today</h2><button class="gift1 ${d.gift ? 'got' : ''}" data-gift="1" ${d.gift ? 'disabled' : ''}>${img('gift')}<span>${d.gift ? 'Come back tomorrow for a new gift!' : 'Tap to open your gift!'}</span></button>${d.list.map(m => { const q = MISSIONS.find(x => x.id === m.id); return `<div class="mis ${m.paid ? 'done' : ''}"><u>${m.paid ? TICK : ''}</u><div><span>${q.text}</span><i><b style="width:${Math.min(1, m.n / q.n) * 100}%"></b></i></div><em>${COIN}${MISSION_COINS}</em></div>`; }).join('')}<p class="rid small">${d.all ? 'All done! Great job!' : `Do all three for ${ALL_COINS} more coins!`}</p>`); pics();
    },
    book() { const p = PAGES[page]; card('menu', X + `<h2>Sticker book</h2><div class="pts">${PAGES.map((q, i) => `<button data-pg="${i}" class="${i === page ? 'on' : ''}">${q.name}<small>${q.list.filter(s => save.stickers.includes(s.id)).length}/${q.list.length}</small></button>`).join('')}</div><div class="stick">${p.list.map(s => save.stickers.includes(s.id) ? `<div>${img(s.id)}${s.name}</div>` : `<div class="no"><b>?</b>${p.id === 'secrets' ? s.name : '???'}</div>`).join('')}</div><p class="rid small">${p.list.every(s => save.stickers.includes(s.id)) ? 'This page is full! Wow!' : `${p.how}. Full page: ${PAGE_COINS} coins!`}</p>`); pics(); },
    /* ---------- the house ---------- */
    room(on) { document.body.classList.toggle('room', on); show('tray', on); if (on) { show('dots', false); ui.tray(); } },
    tray() {
      const h = save.house, tabs = [['floor', 'Furniture'], ['wall', 'Walls'], ['ground', 'Floor'], ['pet', 'Pet']], cost = p => p ? COIN + p : 'Free', item = (i, own, state, pic) => `<button class="item ${state === 'In room' || state === 'On' ? 'on' : ''} ${!own && save.coins < i.price ? 'poor' : ''}" style="--r:${TIERS[rare(i.price)]}" data-id="${i.id}">${pic}${i.name}<span>${own ? state : cost(i.price)}</span></button>`, x = $('trayi').scrollLeft; $('trayt').innerHTML = tabs.map(([k, n]) => `<button data-k="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('');
      const own = i => !i.price || save.owned.includes(i.id), sw = i => `<i class="sw" style="background:linear-gradient(135deg,#${i.a.toString(16).padStart(6, '0')} 50%,#${i.b.toString(16).padStart(6, '0')} 50%)"></i>`; let html = '';
      if (tab === 'floor') html = FURNITURE.map(i => item(i, own(i), h.put[i.id] ? 'In room' : 'Put in', img(i.id))).join(''); if (tab === 'wall') html = WALLS.map(i => item(i, own(i), i.id === 'w-' + h.wall ? 'On' : 'Paint', sw(i))).join(''); if (tab === 'ground') html = FLOORS.map(i => item(i, own(i), i.id === 'f-' + h.floor ? 'On' : 'Use', sw(i))).join('');
      if (tab === 'pet') { const p = PET_POWER[save.pet], xp = save.fed[save.pet] ?? 0, s = stage(xp), it = ITEMS.find(i => i.id === save.pet), eggy = save.egg !== null ? save.egg >= EGG_WINS ? 'Ready!' : `${EGG_WINS - save.egg} more ${EGG_WINS - save.egg > 1 ? 'wins' : 'win'}` : eggsLeft(save).length ? cost(EGG_PRICE) : 'All found!'; html = (p ? `<div class="petc">${img(save.pet)}<div><b>${STAGES[s]} ${it.name}</b><i><b style="width:${s > 1 ? 100 : (xp - GROW[s]) / (GROW[s + 1] - GROW[s]) * 100}%"></b></i><span>${POWERS[p]}: x${boost(save, p)}</span></div></div>` + (s > 1 ? '' : FOOD.map(f => item(f, false, '', img('food-' + f.id))).join('')) : '<div class="petc"><div><b>No pet yet</b><span>Get one in the shop, or hatch an egg!</span></div></div>') + `<button class="item ${save.egg !== null ? 'on' : save.coins < EGG_PRICE ? 'poor' : ''}" style="--r:${TIERS[2]}" data-egg="1">${img('egg')}Mystery egg<span>${eggy}</span></button>`; }
      $('trayi').innerHTML = html; pics(); $('trayi').scrollLeft = x;
    },
    /* ---------- for grown-ups: what is going well ---------- */
    progress2() {
      const sum = ks => ks.reduce((a, k) => { const t = save.tally[k]; return t ? [a[0] + t[0], a[1] + t[1]] : a; }, [0, 0]), rows = SKILLS.map(([n, ks]) => { const [g, b] = sum(ks); return { n, all: g + b, p: g + b ? g / (g + b) : 0 }; }), known = rows.filter(r => r.all >= 10).sort((a, b) => b.p - a.p), m = Object.values(save.medals).reduce((a, t) => a + t, 0), hr = Math.floor(save.time / 3600), mn = Math.round(save.time % 3600 / 60);
      card('menu', X + `<h2>Progress</h2><div class="prog">${rows.map(r => `<div><span>${r.n}</span><i><b style="width:${r.p * 100}%"></b></i><em>${r.all ? Math.round(r.p * 100) + '%' : 'Not yet'}</em></div>`).join('')}</div><p class="rid small">The bar shows how many answers were right.${known.length > 1 ? `<br>Going best: <b>${known[0].n}</b>.<br>Practice next: <b>${known.at(-1).n}</b>.` : ''}<br>${hr ? hr + ' h ' : ''}${mn} min played on ${save.days} ${save.days === 1 ? 'day' : 'days'}. ${m} ${m === 1 ? 'medal' : 'medals'}, ${save.keys.length} ${save.keys.length === 1 ? 'key' : 'keys'}. ${save.review.length ? `${save.review.length} hard ${save.review.length > 1 ? 'questions' : 'question'} will come back soon.` : ''}</p>`);
    },
  });
  on('bag', () => { if (app.world === app.home && app.world.mode === 'play') ui.bag(); });
  $('menu').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) { if (e.target.id === 'menu') show('menu', false); return; } const d = b.dataset; sfx('tap'); if (d.x) return show('menu', false); if (d.go === 'house') { show('menu', false); return app.go('house'); } if (d.go === 'book') return ui.book(); if (d.go === 'today') return ui.today(); if (d.pg) { page = +d.pg; return ui.book(); }
    if (d.gift) { const n = giftCoins(save); save.daily.gift = true; store(); show('menu', false); ui.dot(); app.earn(n); await ui.prize({ title: 'Your gift!', what: null, coins: n, line: 'Your gift is full of coins!' }); ui.today(); }
  });
  $('trayt').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.k; sfx('tap'); $('trayi').scrollLeft = 0; ui.tray(); } });
  $('trayi').addEventListener('click', e => {
    const b = e.target.closest('button'), H = app.world, h = save.house; if (!b || !H.place) return; const { id, egg } = b.dataset, poor = p => { sfx('step'); ui.say(`${p - save.coins} more coins to get this!`, false, 'Play more games to get this!'); };
    if (egg) { if (save.egg !== null) { sfx('snap', 3); ui.say('Win games to hatch the egg!'); } else if (!eggsLeft(save).length) sfx('step'); else if (save.coins < EGG_PRICE) poor(EGG_PRICE); else { layEgg(save); save.coins -= EGG_PRICE; sfx('buy'); app.mango.play('yay', 1); ui.say('An egg! Win three games to hatch it!'); } }
    else if (tab === 'pet') { const r = feed(save, id), f = FOOD.find(x => x.id === id); if (r === 'poor') poor(f.price); else { sfx('coin', 3); app.fx.burst(app.dragon.p.clone(), 20, { colors: [0xff5fa0, 0xffb0d0], v: 3, vy: 2, size: .5, kind: 2, life: 1, k: 1.8 }); app.dress(); if (r === 'grew') { sfx('win'); app.fx.confetti(app.dragon.p.clone(), 90); ui.say('Wow! Your pet is bigger now!'); app.mango.play('yay', 1.6); } } }
    else { const i = [...FURNITURE, ...WALLS, ...FLOORS].find(x => x.id === id), r = buyHome(save, i); if (r === 'poor') poor(i.price); else { if (r === 'bought') { sfx('buy'); ui.coins(true); } if (i.where === 'paint') { h.wall = id.slice(2); sfx('whoosh'); H.dress(); } else if (i.where === 'ground') { h.floor = id.slice(2); sfx('whoosh'); H.dress(); } else if (h.put[id]) H.away(id); else H.place(id); } }
    store(); ui.coins(); ui.tray();
  });
  $('medal') && ($('medal').innerHTML = '');
  /** The medal line on the result card. */
  ui.medalRow = (got, next, goal) => { const m = (t, c) => `<svg viewBox="0 0 64 70" class="${c}" aria-hidden="true"><path d="M18 2h12l8 26-12 3z" fill="#ff4f6e"/><path d="M46 2H34l-8 26 12 3z" fill="#3f8aff"/><circle cx="32" cy="44" r="23" fill="#14224f"/><circle cx="32" cy="44" r="19" fill="${MEDALS[t].color}"/><path d="M32 31l4 8.500 9 1-6.700 6 1.900 9L32 51l-8.200 4.500 1.900-9-6.700-6 9-1z" fill="#fff"/></svg>`; $('medal').innerHTML = got >= 0 ? `${m(got, 'new')}<span>${MEDALS[got].name} medal!<small>+${MEDALS[got].coins} coins</small></span>` : next < 3 ? `${m(next, 'dim')}<span class="nx">${MEDALS[next].name} medal<small>${goal}</small></span>` : `${m(2, '')}<span>Gold medal<small>The best there is!</small></span>`; };
}
export { RARITY };
