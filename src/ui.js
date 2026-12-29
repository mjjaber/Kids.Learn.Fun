// The thin layer of buttons on top of the 3D world.
import { save, store, reset, whoami } from './save.js';
import { choose, nameMe, face, esc } from './players.js';
import { ISLES, WORLDS } from './hub.js';
import { AGES, AGE_ORDER, RARITY, rarity, ITEMS, ROADS, buy, openBox } from './logic.js';
import { FURS } from './mango.js';
import { boost } from './rewards.js';
import { extras, TIERS } from './extras.js';
import { sfx, speak, setSound } from './audio.js';
import { HOW } from './howto.js';
const $ = id => document.getElementById(id), show = (id, on = true) => { $(id).hidden = !on; };
const COIN = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="21" r="18" fill="#d97a00"/><circle cx="20" cy="19" r="18" fill="#ffc21f"/><circle cx="20" cy="19" r="13.5" fill="#ffd95e"/><path d="M20 9l3 6.4 7 .8-5.200 4.800 1.500 6.900L20 24.400l-6.300 3.500 1.500-6.900L10 16.200l7-.8z" fill="#e88b00"/></svg>';
const STAR = (f, s) => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 8l12.500 26 28.500 3.800-21 19.700 5.300 28.300L50 72 24.700 85.800 30 57.500 9 37.800 37.500 34z" fill="${f}" stroke="${s}" stroke-width="8" stroke-linejoin="round"/></svg>`;
const GIFT = '<svg viewBox="0 0 120 120" aria-hidden="true"><rect x="18" y="50" width="84" height="60" rx="10" fill="#ff4f9a"/><rect x="51" y="50" width="18" height="60" fill="#ffd23f"/><g class="lid"><rect x="10" y="32" width="100" height="24" rx="9" fill="#ff77b3"/><rect x="51" y="32" width="18" height="24" fill="#ffe27a"/><path d="M60 32C40 30 26 20 34 11s22 4 26 21c4-17 18-30 26-21s-6 19-26 21z" fill="#ffd23f" stroke="#e8a400" stroke-width="3"/></g></svg>';
const KEYI = on => `<svg viewBox="0 0 24 40" class="${on ? 'on' : ''}" aria-hidden="true"><circle cx="12" cy="11" r="7.500"/><path d="M12 19v17M12 34h7M12 28h5"/></svg>`;
const I = p => `<svg viewBox="0 0 24 24" fill="none" stroke="#14224f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;

const helpHTML = h => `<div class="help">${h.list.map(l => `<p>${l}</p>`).join('')}</div>`; // the way to the answer, step by step

export function makeUI(app) {
  let nextRoad = false, box = null, sayT, ctaFn, tab = 'hat';
  $('home').innerHTML = I('<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" fill="#ffc21f"/>'); $('gear').innerHTML = I('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.300" fill="#ffc21f"/><circle cx="9" cy="17" r="2.300" fill="#ffc21f"/>');
  $('bag').innerHTML = I('<path d="M5 9h14l1 11H4z" fill="#ffc21f"/><path d="M8.500 9V7a3.500 3.500 0 017 0v2"/>');
  const on = (id, f) => $(id).addEventListener('click', e => { e.stopPropagation(); sfx('tap'); f(e); });
  on('home', () => app.world === app.home ? ui.shop(false) : app.world && app.go(save.world, app.key)); on('gear', () => ui.settings()); $('help').innerHTML = '?'; on('help', () => { if (app.busy || app.world === app.home || !$('how').hidden || !$('result').hidden) return; app.paused = true; ui.how(app.key).then(() => { app.paused = false; }); }); on('purse', () => { if (app.world === app.home && app.world.mode === 'play') app.world.goTo('shop'); });
  on('play', async () => { show('title', false); await nameMe(); save.age === null ? ui.age() : app.begin(); }); on('gift', () => ui.box()); on('again', () => { ui.box(true); show('result', false); if (nextRoad) app.road++; app.go(app.key, null, true); }); on('done', () => { ui.box(true); show('result', false); app.go(save.world, app.key); });
  $('set').addEventListener('click', e => { if (e.target.id === 'set') show('set', false); });
  $('roads').addEventListener('click', e => { const b = e.target.closest('.road'); if (b && !b.disabled) { show('roads', false); sfx('tap'); app.road = +b.dataset.i; app.go('math'); } else if (e.target.id === 'roads') { show('roads', false); app.ui.cta('Comet Run', 0xff4f9a, () => app.open('math')); } });
  $('ages').innerHTML = AGE_ORDER.map((i, n) => `<button class="age" style="--c:${['#22b573', '#ff7a2f', '#12a8ff', '#8b5cff'][n]}" data-i="${i}">${AGES[i]}</button>`).join('');
  $('ages').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; save.age = +b.dataset.i; save.mathLevel = [1, 1, 1]; store(); sfx('good'); show('age', false); app.begin(); });
  // The face of the player who is here: on the title and on the islands. A tap opens the list of players.
  const who = () => { const p = whoami(); $('me').innerHTML = face(p.face); $('meb').innerHTML = `${face(p.face)}<span>${esc(p.name)}</span><em>Change</em>`; return p; }, switchTo = async () => { if (app.busy || app.world !== app.home) return; app.paused = true; await choose(false); app.paused = false; who(); }; on('me', switchTo); on('meb', switchTo);
  const ui = {
    // Story mode: film bars and a skip button.
    cine(on, skip) { document.body.classList.toggle('cine', on); show('skip', on); if (on) $('skip').onclick = () => { sfx('tap'); $('say').classList.add('off'); skip(); }; },
    // A hand that taps on a spot in the world.
    hand(p, cam) { show('hand', !!p); if (!p) return; const q = p.clone().project(cam), cl = (v, m) => Math.max(m, Math.min(1 - m, v)); $('hand').style.transform = `translate(${cl(q.x * .5 + .5, .08) * innerWidth}px,${cl(.5 - q.y * .5, .1) * innerHeight}px)`; },
    title() { who(); show('title'); }, loaded() { $('load').style.opacity = 0; setTimeout(() => show('load', false), 500); }, fail(t) { $('lt').textContent = t; },
    age() { show('age'); speak('How old are you?'); },
    hud(on, game) { document.body.classList.toggle('ingame', !!game); show('purse', on); show('home', on && !!game); show('help', on && !!game && !!HOW[app.key]); show('gear', on && !game); show('me', on && !game && save.intro); who(); show('bag', on && !game && save.intro); ui.keys(on && !game); if (!on || !game) { show('dots', false); show('q', false); } if (!on) ui.cta(null); ui.coins(); },
    // The how-to-play card of a game. Resolves when the player taps Play.
    how(k) { return new Promise(done => { const h = HOW[k]; if (!h) return done(); $('howb').innerHTML = `<h2>${h.name}</h2><ol>${h.steps.map(s => `<li>${s}</li>`).join('')}</ol>${h.tip ? `<p class="tip">${h.tip}</p>` : ''}<button class="big" id="howgo" style="--c:#18b56b">Play</button>`; show('how'); $('howb').scrollTop = 0; $('howgo').onclick = e => { e.stopPropagation(); sfx('tap'); show('how', false); done(); }; $('howgo').focus({ preventScroll: true }); }); },
    // How many keys so far. Hidden once the door is open.
    keys(on) { const h = app.home, go = on && h && !h.opened; show('keys', !!go); if (go) $('keys').innerHTML = Array.from({ length: h.need }, (_, i) => KEYI(i < h.won.length)).join(''); },
    coins(hit) { $('purse').innerHTML = COIN + `<span>${save.coins}</span>`; if (hit) { $('purse').classList.remove('hit'); void $('purse').offsetWidth; $('purse').classList.add('hit'); } },
    progress(n, t) { show('dots'); $('dots').className = `abs${t > 7 ? ' many' : ''}`; $('dots').innerHTML = Array.from({ length: t }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join(''); },
    // Time left, in place of the progress dots.
    timer(f, hot) { const d = $('dots'); if (!d.querySelector('b')) { d.className = 'abs bar'; d.innerHTML = '<b></b>'; } show('dots'); d.firstChild.style.width = `${f * 100}%`; d.classList.toggle('hot', !!hot); },
    question(q, help) { show('q', false); if (!q) return; $('say').classList.add('off'); const cols = q.count > 5 ? Math.ceil(q.count / 2) : q.count; $('q').classList.toggle('long', !q.text.includes('sent') && q.text.replace(/<[^>]*>/g, '').length > 11); $('q').innerHTML = (q.label ? `<small>${q.label}</small>` : '') + (q.count ? `<div class="stars" style="grid-template-columns:repeat(${cols},auto)">${STAR('#ffc21f', '#e88b00').repeat(q.count)}</div>` : q.text.replace('= ?', '= <b>?</b>').replace(/(^|[+×,] )\?/, '$1<b>?</b>').replace(/^_|_$/, '<b class="gap"></b>')) + (help ? helpHTML(q.help) : ''); void $('q').offsetWidth; show('q'); },
    // Pick a road: one skill each, opened in order.
    roads() {
      $('roadb').innerHTML = ROADS[save.age].map((n, i) => { const open = !i || save.roads[i - 1]; return `<button class="road" data-i="${i}" style="--c:${['#8b4dff', '#ff7a4a', '#13a5b8'][i]}" ${open ? '' : 'disabled'}><span>${open ? i + 1 : '<svg viewBox="0 0 24 24" width="40" fill="#fff" aria-label="Locked"><path d="M6 10V8a6 6 0 0112 0v2h1v11H5V10zm3 0h6V8a3 3 0 00-6 0z"/></svg>'}</span>${n}<i>${[0, 1, 2].map(k => STAR(k < save.roads[i] ? '#ffc21f' : 'rgba(255,255,255,.3)', k < save.roads[i] ? '#e88b00' : 'transparent')).join('')}</i></button>`; }).join(''); show('roads'); speak('Pick a road!');
    },
    answer(a) { const b = $('q').querySelector('b'); if (b) { b.textContent = a; b.style.color = '#12a86b'; } },
    cta(label, color, fn, medal) { ctaFn = fn; show('cta', !!label); if (label) { $('cta').innerHTML = `<button class="big" style="--c:#${color.toString(16).padStart(6, '0')}">${label}${medal && medal[0] && medal[1] ? `<small><u style="background:${medal[0].color}"></u>${medal[1]}</small>` : ''}</button>`; $('cta').firstChild.onclick = () => { sfx('tap'); const f = ctaFn; ui.cta(null); f(); }; } },
    // Big words that jump out and fade: "Fast! +4".
    pop(big, small) { const e = document.createElement('div'); e.className = 'popw'; e.innerHTML = (big ? `<b>${big}</b>` : '') + (small ? `<i>${small}</i>` : ''); $('pops').replaceChildren(e); setTimeout(() => e.remove(), 950); },
    // Giant rainbow words for the biggest moments.
    epic(t) { const e = document.createElement('div'); e.className = 'epicw'; e.innerHTML = t.split(' ').map((w, i) => `<span style="--d:${i * .16}s">${w}</span>`).join(' '); $('epic').replaceChildren(e); show('epic'); setTimeout(() => { if (e.isConnected) show('epic', false); }, 3600); },
    combo(m) { const c = $('combo'); if (m < 2) return show('combo', false); c.textContent = `x${m}`; c.style.setProperty('--k', m); c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); show('combo'); },
    // The surprise box: three taps to open. `now` collects it without the show.
    box(now) {
      if (!box) return; const g = $('gift'); if (!now && ++box.taps < 3) { sfx('locked'); g.classList.remove('hop'); void g.offsetWidth; g.classList.add('hop'); g.style.setProperty('--s', 1 + box.taps * .13); navigator.vibrate?.(15); return; }
      const w = openBox(save, box.stars, Math.random, boost(save, 'box')); box = null; store(); ui.coins(true); if (now) return; const it = w.id && ITEMS.find(i => i.id === w.id), f = it && FURS[w.id];
      g.classList.add('open'); g.disabled = true; $('giftw').innerHTML = it ? `${it.kind === 'fur' ? `<u style="background:#${f.root.toString(16).padStart(6, '0')}"></u>` : `<img alt="" src="${app.pic(w.id)}">`}<span>${it.name}!</span>` : COIN + `<span>+${w.coins}</span>`; show('giftw'); sfx(w.kind === 'coins' ? 'buy' : 'power', 4); if (w.kind !== 'coins') sfx('win'); speak(it ? 'You found a new thing to wear!' : w.kind === 'jackpot' ? 'Jackpot!' : 'You found coins!');
      const n = w.kind === 'coins' ? 16 : 34; for (let i = 0; i < n; i++) { const e = document.createElement('s'), a = i / n * 6.28, r = 90 + Math.random() * 130; e.style.cssText = `--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r - 50}px;background:${['#ff4f7b', '#ffc83d', '#35d6c0', '#5aa9ff', '#9a5cff'][i % 5]}`; $('giftbox').append(e); setTimeout(() => e.remove(), 1000); }
    },
    say(t, quiet, aloud = t) { clearTimeout(sayT); $('say').textContent = t; $('say').classList.remove('off'); if (!quiet) speak(aloud); sayT = setTimeout(() => $('say').classList.add('off'), 1700 + t.length * 45); },
    result(stars, coins) { $('rt').textContent = ['Nice try!', 'Great job!', 'Superstar!'][stars - 1]; $('stars').innerHTML = [0, 1, 2].map(i => i < stars ? STAR('#ffc21f', '#e88b00') : STAR('#e3e9f6', '#c9d3ea')).join(''); $('won').innerHTML = COIN + `<span>+${coins}</span>`; nextRoad = app.key === 'math' && app.road < 2 && !save.roads[app.road + 1]; $('again').textContent = nextRoad ? 'Next road' : 'Again'; speak($('rt').textContent); box = { stars, taps: 0 }; const g = $('gift'); g.innerHTML = GIFT; g.className = ''; g.disabled = false; g.style.setProperty('--s', 1); show('giftw', false); show('result'); $('done').focus({ preventScroll: true }); },
    shop(on) { const h = app.home; if (!on) { show('shop', false); app.dress(); h.mode = 'play'; h.near = 'shop'; ui.hud(true); ui.cta('Open shop', 0x18b56b, () => app.open('shop')); return; } h.mode = 'shop'; h.v.set(0, 0, 0); h.target = null; h.face = 0; show('home'); show('gear', false); show('bag', false); ui.keys(false); show('cta', false); show('shop'); ui.drawShop(); },
    drawShop() {
      $('tabs').innerHTML = [['hat', 'Hats'], ['fur', 'Colors'], ['wings', 'Wings'], ['ride', 'Rides'], ['trail', 'Trails'], ['pet', 'Pets']].map(([k, n]) => `<button data-k="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('');
      $('items').innerHTML = ITEMS.filter(i => i.kind === tab).sort((a, b) => /^no/.test(b.id) - /^no/.test(a.id)).map(i => { const own = (!i.price && !i.from) || save.owned.includes(i.id), f = FURS[i.id], bg = f && (f.rainbow === 1 ? 'conic-gradient(#ff5a5f,#ffc21f,#3ddc84,#22b8ff,#9a5cff,#ff5a5f)' : `linear-gradient(#${f.tip.toString(16).padStart(6, '0')},#${f.root.toString(16).padStart(6, '0')})`); const R = rarity(i); return `<button class="item ${save[tab] === i.id ? 'on' : ''} ${!own && (i.from || save.coins < i.price) ? 'poor' : ''}" style="--r:${TIERS[R]}" data-id="${i.id}">${R ? `<em>${RARITY[R]}</em>` : ''}${tab !== 'fur' ? `<img alt="" src="${app.pic(i.id)}">` : `<i class="sw" style="background:${bg}"></i>`}${i.name}<span>${own ? (save[tab] === i.id ? 'On' : 'Wear') : i.from ? { quest: 'Help a friend', egg: 'From an egg' }[i.from] ?? 'Secret prize' : COIN + i.price}</span></button>`; }).join('');
    },
    settings() {
      const opt = (k, v, l, on) => `<button data-${k}="${v}" class="${on ? 'on' : ''}">${l}</button>`;
      $('setb').innerHTML = `<div class="line">Age<div>${AGE_ORDER.map(i => opt('age', i, AGES[i], save.age === i)).join('')}</div></div><div class="line">Sound<div>${opt('snd', 1, 'On', save.sound)}${opt('snd', 0, 'Off', !save.sound)}</div></div><div class="line">Player<div><button data-who="1">${esc(who().name)}</button></div></div><div class="line">Progress<div><button data-prog="1">Show</button></div></div><div class="line">Island<div>${ISLES.map((k, i) => `<button data-travel="${k}" aria-label="${WORLDS[k].name}" class="isle ${save.world === k ? 'on' : ''}">${i + 1}</button>`).join('')}</div></div><div class="line">Story<div><button data-story="1">Watch again</button></div></div><div class="line">Start over<div><button data-reset="1">Reset</button></div></div><br><button class="big" data-close="1" style="margin:auto">Back to game</button>`; show('set');
    },
  };
  extras(app, ui, { COIN, show, on });
  $('setb').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.close) return show('set', false); if (d.travel) { if (app.busy || app.world.mode !== 'play' || d.travel === save.world) return; show('set', false); app.home.guide?.done(); return app.travel(d.travel, false); } if (d.who) { show('set', false); sfx('tap'); return switchTo(); } if (d.prog) { show('set', false); sfx('tap'); return ui.progress2(); } if (d.story) { show('set', false); return app.story(); } if (d.age) { save.age = +d.age; save.roads = [0, 0, 0]; save.mathLevel = [1, 1, 1]; } if (d.snd) setSound(d.snd === '1'); if (d.reset) { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = `Erase ${who().name}’s game?`; return; } reset(); location.reload(); return; } store(); sfx('tap'); ui.settings(); });
  $('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.k; app.dress(); sfx('tap'); ui.drawShop(); } });
  $('items').addEventListener('click', e => {
    const b = e.target.closest('.item'); if (!b) return; const id = b.dataset.id, r = buy(save, id), it = ITEMS.find(i => i.id === id), left = $('items').scrollLeft;
    if (r === 'locked') { it.kind === 'pet' ? app.dragon.wear(id) : app.mango.wear({ [it.kind]: id }); sfx('locked'); ui.say({ quest: 'Help a friend to get this!', egg: 'This pet comes from a mystery egg!' }[it.from] ?? 'This is a secret prize! Keep exploring!'); }
    else if (r === 'poor') { it.kind === 'pet' ? app.dragon.wear(id) : app.mango.wear({ [it.kind]: id }); sfx('step'); ui.say(`${it.price - save.coins} more coins to get this!`, false, 'Play more games to get this!'); }
    else { app.dress(); if (r === 'bought') { sfx('buy'); app.mango.play('yay', 1.2); const p = app.mango.root.position.clone(); p.y += 2; app.fx.confetti(p, 80); } else { sfx('tap'); app.mango.bump(5); } store(); ui.coins(r === 'bought'); }
    ui.drawShop(); $('items').scrollLeft = left;
  });
  return ui;
}
