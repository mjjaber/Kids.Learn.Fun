const KEY = 'mango-sky-egg-v1';
const GAMES = ['math', 'words', 'build', 'feed', 'pads', 'catch', 'pairs', 'clock', 'pizza', 'train', 'flip', 'tune', 'board', 'snow', 'slide', 'code', 'meteor', 'forge', 'cannon', 'pipes', 'graph', 'truth', 'scale', 'market', 'dive', 'sub', 'dig', 'stomp', 'who', 'boss'];
// keys: games won so far. doors: islands whose door is open. seen: islands visited. won: the Shadow King is beaten. party: the first party was held.
const V = 2; // 2: questions for ages 10 and up
const fresh = () => ({ v: V, age: null, coins: 0, owned: ['none', 'mango', 'nopet', 'nowings', 'notrail', 'noride'], hat: 'none', fur: 'mango', pet: 'nopet', intro: false, world: 'hub', keys: [], doors: [], seen: [], won: false, party: false, sound: true, stats: Object.fromEntries(GAMES.map(k => [k, [0, 0]])), roads: [0, 0, 0], mathLevel: [1, 1, 1], wings: 'nowings', trail: 'notrail', ride: 'noride', medals: {}, stickers: [], fed: {}, egg: null, daily: null, days: 0, helped: [], rescued: 0, review: [], tally: {}, time: 0, house: { put: {}, wall: 'sky', floor: 'wood' } });
const read = k => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : null; } catch { return null; } }; // private mode: play without saving
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };
// The players on this device. Player 0 uses the save from before there were players; every other player has a save of their own.
export const NAME_MAX = 12, MAX_PLAYERS = 8;
const PLAYERS = 'mango-players-v1', slot = id => id === '0' ? KEY : `${KEY}-${id}`;
export const clean = t => [...String(t ?? '').replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('').trim();
let book = null, mine, gone = false;
export const players = () => {
  const b = read(PLAYERS) ?? book ?? {}, list = (Array.isArray(b.list) ? b.list : []).filter(p => p && typeof p.id === 'string').map((p, i) => ({ id: p.id, named: !!clean(p.name), name: clean(p.name) || `Player ${i + 1}`, face: p.face | 0 }));
  if (!list.length) list.push({ id: '0', named: false, name: 'Player 1', face: 0 }); return { on: list.some(p => p.id === b.on) ? b.on : list[0].id, list };
};
const keep = (on, list) => { book = { on, list: list.map(p => ({ id: p.id, name: p.named ? p.name : '', face: p.face })) }; write(PLAYERS, book); };
/** Coins and keys of any player, to show in the list. */
export const peek = id => { const s = id === mine ? save : read(slot(id)); return { coins: s?.coins || 0, keys: (s?.keys ?? s?.lights ?? []).length, intro: !!s?.intro }; };
export const save = {};
function load(id) {
  mine = id; gone = false;
  for (const k of Object.keys(save)) delete save[k]; Object.assign(save, fresh(), { v: 0 });
  Object.assign(save, read(slot(id)) ?? {});
  // Saves from earlier versions: lights became keys, and a hatched dragon stays as a pet.
  if (save.lights) { save.keys = [...new Set(save.lights.map(k => k === 'light' ? 'build' : k))]; if (save.hatched) { save.owned = [...new Set([...save.owned, 'teal'])]; if (save.pet === 'nopet') save.pet = 'teal'; } else save.pet = 'nopet'; }
  // Before there were more islands, one door and one treasure were enough.
  if (!Array.isArray(save.doors)) save.doors = []; if (save.door) save.doors = [...new Set([...save.doors, 'hub'])]; if (save.chest) save.doors = [...new Set([...save.doors, 'glow'])]; if (!Array.isArray(save.seen)) save.seen = save.seen ? ['glow'] : [];
  { const f = fresh(); for (const k of ['medals', 'fed', 'house', 'tally']) if (!save[k] || typeof save[k] !== 'object') save[k] = f[k]; for (const k of ['stickers', 'review', 'owned', 'helped']) if (!Array.isArray(save[k])) save[k] = f[k]; for (const o of f.owned) if (!save.owned.includes(o)) save.owned.push(o); }
  save.stats = { ...fresh().stats, ...save.stats }; for (const k of ['lights', 'hatched', 'grown', 'level', 'door', 'chest']) delete save[k]; delete save.stats.light;
  if (save.v !== V) Object.assign(save, { v: V, age: null, roads: [0, 0, 0], mathLevel: [1, 1, 1], stats: fresh().stats });
}
load(players().on);
// This page only ever writes to the player it was opened with, so a second tab cannot mix up two games.
export const store = () => { if (!gone) write(slot(mine), save); };
/** The player this page belongs to. */
export const whoami = () => { const { list } = players(); return list.find(p => p.id === mine) ?? list[0]; };
/** Stop writing: the page is about to load again as someone else. */
export const freeze = () => { gone = true; };
export const reset = () => { Object.assign(save, fresh()); store(); };
export const usePlayer = id => { const p = players(); keep(id, p.list); load(id); };
export const addPlayer = (name, face) => { const { list } = players(), ids = list.map(p => p.id); let n = Date.now(); while (ids.includes(n.toString(36))) n++; const id = n.toString(36); keep(id, [...list, { id, named: true, name: clean(name), face }]); load(id); store(); return id; };
export const editPlayer = (id, { name, face }) => { const p = players(); keep(p.on, p.list.map(q => q.id === id ? { ...q, named: true, name: clean(name), face } : q)); };
export const dropPlayer = id => { const p = players(), list = p.list.filter(q => q.id !== id); if (id === mine) gone = true; try { localStorage.removeItem(slot(id)); } catch { /* ignore */ } keep(p.on === id ? list[0]?.id : p.on, list); };
