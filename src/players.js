// Who is playing? Every player has a name, a face and a save of their own.
import { players, whoami, freeze, addPlayer, editPlayer, dropPlayer, usePlayer, peek, store, clean, MAX_PLAYERS, NAME_MAX } from './save.js';
import { sfx, speak, unlock } from './audio.js';

const COLORS = ['#ff7a2f', '#12a8ff', '#22b573', '#ff5d9e', '#8b5cff', '#ffb800'], EARS = ['M10 24L8 4l18 9zM54 24l2-20-18 9z', 'M16 22a9 11 0 01-6-19 10 10 0 0114 12zM48 22a9 11 0 006-19 10 10 0 00-14 12z', 'M19 18L13 2l14 11zM32 12l0-12 5 13zM45 18l6-16-14 11z', 'M20 20C10 8 16-4 22 0s6 10 6 16zM44 20C54 8 48-4 42 0s-6 10-6 16z', 'M22 14C20 6 14 6 12 3M42 14c2-8 8-8 10-11', 'M32 14C24 8 30 0 36 2c-3 3-2 7 0 10z'];
export const face = i => { const c = COLORS[i % 6]; return `<svg class="face" viewBox="0 0 64 64" aria-hidden="true"><path d="${EARS[i % 6]}" fill="${c}" stroke="${c}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="32" cy="37" r="24" fill="${c}"/><ellipse cx="32" cy="49" rx="13" ry="9" fill="#fff" opacity=".45"/><circle cx="23" cy="33" r="7.5" fill="#fff"/><circle cx="41" cy="33" r="7.5" fill="#fff"/><circle cx="24" cy="34" r="4" fill="#14224f"/><circle cx="40" cy="34" r="4" fill="#14224f"/><path d="M26 45q6 7 12 0" fill="none" stroke="#14224f" stroke-width="3.500" stroke-linecap="round"/></svg>`; };
export const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const box = () => document.getElementById('who'), card = html => { const b = box(); b.querySelector('.card').innerHTML = html; b.hidden = false; return b.querySelector('.card'); }, hide = () => { document.activeElement?.blur(); box().hidden = true; };
const COIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#ffc21f" stroke="#e08a00" stroke-width="2.500"/></svg>', KEY = '<svg viewBox="0 0 24 24" fill="none" stroke="#8b4dff" stroke-width="3" stroke-linecap="round" aria-hidden="true"><circle cx="7.500" cy="12" r="4.500"/><path d="M12 12h9M18 12v4"/></svg>', X = '<svg viewBox="0 0 24 24" fill="none" stroke="#14224f" stroke-width="3.500" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>', BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="#14224f" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 5l-7 7 7 7"/></svg>';
const got = id => { const s = peek(id); return `<small>${COIN}${s.coins.toLocaleString('en')}${KEY}${s.keys}</small>`; };

/** Ask for a name and a face. Gives { name, face }, or the name of another button that was tapped. */
const form = ({ title, sub = '', name = '', face: f, ok, back = true, more = '' }) => new Promise(done => {
  const c = card(`${back ? `<button class="x l" data-do="back" aria-label="Back">${BACK}</button>` : ''}<h2>${title}</h2>${sub}<form><input id="nm" maxlength="${NAME_MAX}" value="${esc(name)}" placeholder="Name" aria-label="Name" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="done"><div class="faces">${COLORS.map((_, i) => `<button type="button" data-f="${i}" class="${i === f ? 'on' : ''}" aria-label="Face ${i + 1}">${face(i)}</button>`).join('')}</div><button class="big" type="submit">${ok}</button></form>${more}`), inp = c.querySelector('#nm');
  inp.onkeydown = inp.onkeyup = e => e.stopPropagation();
  c.querySelector('form').onsubmit = e => { e.preventDefault(); const n = clean(inp.value); if (!n) { sfx('locked'); inp.classList.remove('no'); void inp.offsetWidth; inp.classList.add('no'); inp.focus(); return; } sfx('good'); done({ name: n, face: f }); };
  c.onclick = e => { const b = e.target.closest('button'); if (!b?.dataset.f && !b?.dataset.do) return; sfx('tap'); if (b.dataset.f) { f = +b.dataset.f; c.querySelectorAll('.faces button').forEach((x, i) => x.classList.toggle('on', i === f)); } else if (b.dataset.do) done(b.dataset.do); };
});
const freeFace = () => { const used = players().list.map(p => p.face); return Math.max(0, COLORS.findIndex((_, i) => !used.includes(i))); };
const newForm = () => form({ title: 'What is your name?', face: freeFace(), ok: 'Let’s go!' });

/** Erasing needs the player's name, so nobody loses a game by a stray tap. */
const erase = p => new Promise(done => {
  const c = card(`<button class="x l" data-do="back" aria-label="Back">${BACK}</button><h2>Erase ${esc(p.name)}’s game?</h2>${got(p.id)}<p class="sub">It cannot come back. To erase it, type the name <b>${esc(p.name)}</b></p><form><input id="nm" maxlength="${NAME_MAX}" placeholder="Name" aria-label="Type the name to erase" autocomplete="off" autocorrect="off" spellcheck="false"><button class="big" type="submit" style="--c:#ff3d5a" disabled>Erase</button></form>`), inp = c.querySelector('#nm'), go = c.querySelector('[type=submit]'), same = () => clean(inp.value).toLowerCase() === p.name.toLowerCase();
  inp.onkeydown = inp.onkeyup = e => e.stopPropagation(); inp.oninput = () => { go.disabled = !same(); };
  c.querySelector('form').onsubmit = e => { e.preventDefault(); if (same()) done(true); }; c.onclick = e => { if (e.target.closest('[data-do]')) { sfx('tap'); done(false); } };
});

// After a switch the page loads again as the new player, and does not ask a second time.
const PICKED = 'mango-picked', session = f => { try { return f(sessionStorage); } catch { return null; } };
const swap = () => { freeze(); session(s => s.setItem(PICKED, '1')); location.reload(); return new Promise(() => { /* the page is leaving */ }); };

/** The list of players. In the game (boot = false) picking someone else loads the game again; resolves when this player stays. */
export async function choose(boot) {
  let edit = false; const me = whoami().id; if (!boot) speak('Who is playing?');
  for (;;) {
    const { list } = players(), what = await new Promise(done => {
      const c = card(`${boot ? '' : `<button class="x" data-do="close" aria-label="Close">${X}</button>`}<h2>${edit ? 'Change a player' : 'Who is playing?'}</h2><div class="who">${list.map(p => `<button data-id="${p.id}" class="${!boot && !edit && p.id === me ? 'on' : ''}">${face(p.face)}<b>${esc(p.name)}</b>${edit ? '<small class="pen">Change</small>' : got(p.id)}</button>`).join('')}${edit || list.length >= MAX_PLAYERS ? '' : '<button class="new" data-do="new"><i>+</i><b>New player</b></button>'}</div><button class="link" data-do="edit">${edit ? 'Done' : 'Change a player'}</button>`);
      c.onclick = e => { const b = e.target.closest('button'); if (!b) return; unlock(); sfx('tap'); done(b.dataset.id !== undefined ? { id: b.dataset.id } : b.dataset.do); };
    });
    if (what === 'close') return hide();
    if (what === 'edit') { edit = !edit; continue; }
    if (what === 'new') { const r = await newForm(); if (r === 'back') continue; if (!boot) store(); addPlayer(r.name, r.face); if (boot) return hide(); return swap(); }
    const p = list.find(p => p.id === what.id);
    if (edit) {
      const r = await form({ title: 'Change a player', name: p.named ? p.name : '', face: p.face, ok: 'Save', more: '<button class="link red" data-do="erase">Erase this player</button>' });
      if (r === 'erase') { if (await erase(p)) { dropPlayer(p.id); if (!boot && p.id === me) return swap(); } } else if (r !== 'back') editPlayer(p.id, r);
      edit = false; continue;
    }
    if (!boot && p.id === me) return hide();
    if (!boot) store(); usePlayer(p.id); if (boot) return hide(); return swap();
  }
}
/** When the page opens: with two players or more, ask who is there before anything loads. */
export async function whoIsThere() { const picked = session(s => { const v = s.getItem(PICKED); s.removeItem(PICKED); return v; }); if (!picked && players().list.length > 1) await choose(true); }
/** The first time a game has no name yet. A game that already has coins or keys asks for its owner, so a new child does not take it over. */
export async function nameMe() {
  const p = whoami(); if (p.named) return; const s = peek(p.id), old = s.intro; speak(old ? 'Whose game is this?' : 'What is your name?');
  for (;;) {
    const r = await form({ title: old ? 'Whose game is this?' : 'What is your name?', sub: old ? got(p.id) : '', face: p.face, ok: old ? 'This is my game!' : 'Let’s go!', back: false, more: old ? '<button class="link" data-do="new">I am a new player</button>' : '' });
    if (r === 'new') { const n = await newForm(); if (n === 'back') continue; store(); addPlayer(n.name, n.face); return swap(); }
    editPlayer(p.id, r); return hide();
  }
}
