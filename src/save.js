const KEY = 'mango-sky-egg-v1';
const GAMES = ['math', 'words', 'build', 'feed', 'pads', 'catch', 'pairs', 'clock', 'pizza', 'train', 'flip', 'tune', 'board', 'snow', 'slide', 'code', 'meteor', 'forge', 'cannon', 'pipes', 'graph', 'truth', 'scale', 'market', 'dive', 'sub', 'dig', 'stomp', 'who', 'boss'];
// keys: games won so far. doors: islands whose door is open. seen: islands visited. won: the Shadow King is beaten. party: the first party was held.
const V = 2; // 2: questions for ages 10 and up
const fresh = () => ({ v: V, age: null, coins: 0, owned: ['none', 'mango', 'nopet', 'nowings', 'notrail', 'noride'], hat: 'none', fur: 'mango', pet: 'nopet', intro: false, world: 'hub', keys: [], doors: [], seen: [], won: false, party: false, sound: true, stats: Object.fromEntries(GAMES.map(k => [k, [0, 0]])), roads: [0, 0, 0], mathLevel: [1, 1, 1], wings: 'nowings', trail: 'notrail', ride: 'noride', medals: {}, stickers: [], fed: {}, egg: null, daily: null, days: 0, helped: [], rescued: 0, review: [], tally: {}, time: 0, house: { put: {}, wall: 'sky', floor: 'wood' } });
export const save = Object.assign(fresh(), { v: 0 });
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* private mode: play without saving */ }
// Saves from earlier versions: lights became keys, and a hatched dragon stays as a pet.
if (save.lights) { save.keys = [...new Set(save.lights.map(k => k === 'light' ? 'build' : k))]; if (save.hatched) { save.owned = [...new Set([...save.owned, 'teal'])]; if (save.pet === 'nopet') save.pet = 'teal'; } else save.pet = 'nopet'; }
// Before there were more islands, one door and one treasure were enough.
if (!Array.isArray(save.doors)) save.doors = []; if (save.door) save.doors = [...new Set([...save.doors, 'hub'])]; if (save.chest) save.doors = [...new Set([...save.doors, 'glow'])]; if (!Array.isArray(save.seen)) save.seen = save.seen ? ['glow'] : [];
{ const f = fresh(); for (const k of ['medals', 'fed', 'house', 'tally']) if (!save[k] || typeof save[k] !== 'object') save[k] = f[k]; for (const k of ['stickers', 'review', 'owned', 'helped']) if (!Array.isArray(save[k])) save[k] = f[k]; for (const o of f.owned) if (!save.owned.includes(o)) save.owned.push(o); }
save.stats = { ...fresh().stats, ...save.stats }; for (const k of ['lights', 'hatched', 'grown', 'level', 'door', 'chest']) delete save[k]; delete save.stats.light;
if (save.v !== V) Object.assign(save, { v: V, age: null, roads: [0, 0, 0], mathLevel: [1, 1, 1], stats: fresh().stats });
export const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* ignore */ } };
export const reset = () => { Object.assign(save, fresh()); store(); };
