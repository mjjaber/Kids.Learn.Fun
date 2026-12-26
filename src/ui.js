// The thin layer of buttons on top of the 3D world.
import { save, store, reset } from './save.js';
import { AGES, ITEMS, buy } from './logic.js';
import { FURS } from './mango.js';
import { sfx, speak, setSound } from './audio.js';
const $ = id => document.getElementById(id), show = (id, on = true) => { $(id).hidden = !on; };
const COIN = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="21" r="18" fill="#d97a00"/><circle cx="20" cy="19" r="18" fill="#ffc21f"/><circle cx="20" cy="19" r="13.5" fill="#ffd95e"/><path d="M20 9l3 6.4 7 .8-5.200 4.800 1.500 6.900L20 24.400l-6.300 3.500 1.500-6.900L10 16.200l7-.8z" fill="#e88b00"/></svg>';
const STAR = (f, s) => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 8l12.500 26 28.500 3.800-21 19.700 5.300 28.300L50 72 24.700 85.800 30 57.500 9 37.800 37.500 34z" fill="${f}" stroke="${s}" stroke-width="8" stroke-linejoin="round"/></svg>`;
const I = p => `<svg viewBox="0 0 24 24" fill="none" stroke="#14224f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;

export function makeUI(app) {
  let sayT, ctaFn, tab = 'hat', thumbs;
  $('home').innerHTML = I('<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" fill="#ffc21f"/>'); $('gear').innerHTML = I('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.300" fill="#ffc21f"/><circle cx="9" cy="17" r="2.300" fill="#ffc21f"/>');
  const on = (id, f) => $(id).addEventListener('click', e => { e.stopPropagation(); sfx('tap'); f(e); });
  on('home', () => app.world === app.worlds.hub ? ui.shop(false) : app.world && app.go('hub', app.key)); on('gear', () => ui.settings()); on('purse', () => { if (app.world === app.worlds.hub && app.world.mode === 'play') app.world.goTo('shop'); });
  on('play', () => { show('title', false); save.age === null ? ui.age() : app.begin(); }); on('again', () => { show('result', false); app.go(app.key, null, true); }); on('done', () => { show('result', false); app.go('hub', app.key); });
  $('set').addEventListener('click', e => { if (e.target.id === 'set') show('set', false); });
  $('ages').innerHTML = AGES.map((a, i) => `<button class="age" style="--c:${['#ff7a2f', '#12a8ff', '#8b5cff'][i]}" data-i="${i}">${a}</button>`).join('');
  $('ages').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; save.age = +b.dataset.i; save.level = [1, 0]; store(); sfx('good'); show('age', false); app.begin(); });
  const ui = {
    title() { show('title'); }, loaded() { $('load').style.opacity = 0; setTimeout(() => show('load', false), 500); }, fail(t) { $('lt').textContent = t; },
    age() { show('age'); speak('How old are you?'); },
    hud(on, game) { document.body.classList.toggle('ingame', !!game); show('purse', on); show('home', on && !!game); show('gear', on && !game); if (!on || !game) { show('dots', false); show('q', false); } if (!on) ui.cta(null); ui.coins(); },
    coins(hit) { $('purse').innerHTML = COIN + `<span>${save.coins}</span>`; if (hit) { $('purse').classList.remove('hit'); void $('purse').offsetWidth; $('purse').classList.add('hit'); } },
    progress(n, t) { show('dots'); $('dots').innerHTML = Array.from({ length: t }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join(''); },
    question(q) { show('q', false); if (!q) return; const cols = q.count > 5 ? Math.ceil(q.count / 2) : q.count; $('q').innerHTML = q.count ? `<div class="stars" style="grid-template-columns:repeat(${cols},auto)">${STAR('#ffc21f', '#e88b00').repeat(q.count)}</div>` : `${q.text} = <b>?</b>`; void $('q').offsetWidth; show('q'); },
    answer(a) { const b = $('q').querySelector('b'); if (b) { b.textContent = a; b.style.color = '#12a86b'; } },
    cta(label, color, fn) { ctaFn = fn; show('cta', !!label); if (label) { $('cta').innerHTML = `<button class="big" style="--c:#${color.toString(16).padStart(6, '0')}">${label}</button>`; $('cta').firstChild.onclick = () => { sfx('tap'); const f = ctaFn; ui.cta(null); f(); }; } },
    say(t, quiet) { clearTimeout(sayT); $('say').textContent = t; $('say').classList.remove('off'); if (!quiet) speak(t); sayT = setTimeout(() => $('say').classList.add('off'), 1700 + t.length * 45); },
    result(stars, coins) { $('rt').textContent = ['Nice try!', 'Great job!', 'Superstar!'][stars - 1]; $('stars').innerHTML = [0, 1, 2].map(i => i < stars ? STAR('#ffc21f', '#e88b00') : STAR('#e3e9f6', '#c9d3ea')).join(''); $('won').innerHTML = COIN + `<span>+${coins}</span>`; show('result'); $('done').focus({ preventScroll: true }); },
    shop(on) { const h = app.worlds.hub; if (!on) { show('shop', false); app.mango.wear(save); h.mode = 'play'; h.near = 'shop'; ui.hud(true); ui.cta('Open shop', 0xff8a3d, () => app.open('shop')); return; } h.mode = 'shop'; h.v.set(0, 0, 0); h.target = null; h.face = 0; show('home'); show('gear', false); show('cta', false); thumbs ??= app.thumbs(); show('shop'); ui.drawShop(); },
    drawShop() {
      $('tabs').innerHTML = [['hat', 'Hats'], ['fur', 'Colors']].map(([k, n]) => `<button data-k="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('');
      $('items').innerHTML = ITEMS.filter(i => i.kind === tab).map(i => { const own = save.owned.includes(i.id), f = FURS[i.id], bg = f && (f.rainbow ? 'conic-gradient(#ff5a5f,#ffc21f,#3ddc84,#22b8ff,#9a5cff,#ff5a5f)' : `linear-gradient(#${f.tip.toString(16).padStart(6, '0')},#${f.root.toString(16).padStart(6, '0')})`); return `<button class="item ${save[tab] === i.id ? 'on' : ''} ${!own && save.coins < i.price ? 'poor' : ''}" data-id="${i.id}">${tab === 'hat' ? `<img alt="" src="${thumbs[i.id]}">` : `<i class="sw" style="background:${bg}"></i>`}${i.name}<span>${own ? (save[tab] === i.id ? 'On' : 'Wear') : COIN + i.price}</span></button>`; }).join('');
    },
    settings() {
      const pc = ([a, b]) => b ? `${a} of ${b} first try` : 'Not played yet', s = save.stats, opt = (k, v, l, on) => `<button data-${k}="${v}" class="${on ? 'on' : ''}">${l}</button>`;
      $('setb').innerHTML = `<div class="line">Age<div>${AGES.map((a, i) => opt('age', i, a, save.age === i)).join('')}</div></div><div class="line">Sound<div>${opt('snd', 1, 'On', save.sound)}${opt('snd', 0, 'Off', !save.sound)}</div></div><div class="line">Math<span>${pc(s.math)}</span></div><div class="line">Spelling<span>${pc(s.words)}</span></div><div class="line">Puzzles<span>${s.light[1] ? s.light[1] + ' solved' : 'Not played yet'}</span></div><div class="line">Start over<div><button data-reset="1">Reset</button></div></div><br><button class="big" data-close="1" style="margin:auto">Back to game</button>`; show('set');
    },
  };
  $('setb').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.close) return show('set', false); if (d.age) { save.age = +d.age; save.level = [1, 0]; } if (d.snd) setSound(d.snd === '1'); if (d.reset) { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to erase'; return; } reset(); location.reload(); return; } store(); sfx('tap'); ui.settings(); });
  $('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.k; app.mango.wear(save); sfx('tap'); ui.drawShop(); } });
  $('items').addEventListener('click', e => {
    const b = e.target.closest('.item'); if (!b) return; const id = b.dataset.id, r = buy(save, id), it = ITEMS.find(i => i.id === id), left = $('items').scrollLeft;
    if (r === 'poor') { app.mango.wear({ [it.kind]: id }); sfx('step'); ui.say(`${it.price - save.coins} more coins to get this!`); }
    else { app.mango.wear(save); if (r === 'bought') { sfx('buy'); app.mango.play('yay', 1.2); const p = app.mango.root.position.clone(); p.y += 2; app.fx.confetti(p, 80); } else { sfx('tap'); app.mango.bump(5); } store(); ui.coins(r === 'bought'); }
    ui.drawShop(); $('items').scrollLeft = left;
  });
  return ui;
}
