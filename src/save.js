const KEY = 'mango-sky-egg-v1';
const GAMES = ['math', 'words', 'build', 'feed', 'pads', 'catch', 'pairs', 'clock', 'pizza', 'train', 'flip', 'tune', 'board', 'snow', 'slide', 'code', 'meteor', 'forge', 'cannon', 'pipes', 'graph', 'truth', 'scale', 'boss'];
// keys: games won so far. doors: islands whose door is open. seen: islands visited. won: the Shadow King is beaten. party: the first party was held.
const V = 2; // 2: questions for ages 10 and up
const fresh = () => ({ v: V, age: null, coins: 0, owned: ['none', 'mango', 'nopet'], hat: 'none', fur: 'mango', pet: 'nopet', intro: false, world: 'hub', keys: [], doors: [], seen: [], won: false, party: false, sound: true, stats: Object.fromEntries(GAMES.map(k => [k, [0, 0]])), roads: [0, 0, 0], mathLevel: [1, 1, 1], helped: [] });
export const save = Object.assign(fresh(), { v: 0 });
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* private mode: play without saving */ }
// Saves from earlier versions: lights became keys, and a hatched dragon stays as a pet.
if (save.lights) { save.keys = [...new Set(save.lights.map(k => k === 'light' ? 'build' : k))]; if (save.hatched) { save.owned = [...new Set([...save.owned, 'teal'])]; if (save.pet === 'nopet') save.pet = 'teal'; } else save.pet = 'nopet'; }
// Before there were five islands, one door and one treasure were enough.
if (!Array.isArray(save.doors)) save.doors = []; if (save.door) save.doors = [...new Set([...save.doors, 'hub'])]; if (save.chest) save.doors = [...new Set([...save.doors, 'glow'])]; if (!Array.isArray(save.seen)) save.seen = save.seen ? ['glow'] : [];
if (!Array.isArray(save.helped)) save.helped = []; save.stats = { ...fresh().stats, ...save.stats }; for (const k of ['lights', 'hatched', 'grown', 'level', 'door', 'chest']) delete save[k]; delete save.stats.light;
if (save.v !== V) Object.assign(save, { v: V, age: null, roads: [0, 0, 0], mathLevel: [1, 1, 1], stats: fresh().stats });
export const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* ignore */ } };
export const reset = () => { Object.assign(save, fresh()); store(); };
