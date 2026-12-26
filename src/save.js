const KEY = 'mango-sky-egg-v1';
const GAMES = ['math', 'words', 'build', 'feed', 'pads', 'catch', 'pairs', 'clock', 'pizza', 'train', 'flip', 'tune'];
// keys: games won so far. door: the magic door is open. seen: Glow Land was visited. chest: its giant treasure is open.
const V = 2; // 2: questions for ages 10 and up
const fresh = () => ({ v: V, age: null, coins: 0, owned: ['none', 'mango', 'nopet'], hat: 'none', fur: 'mango', pet: 'nopet', intro: false, world: 'hub', keys: [], door: false, seen: false, chest: false, sound: true, stats: Object.fromEntries(GAMES.map(k => [k, [0, 0]])), roads: [0, 0, 0], mathLevel: [1, 1, 1] });
export const save = Object.assign(fresh(), { v: 0 });
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* private mode: play without saving */ }
// Saves from earlier versions: lights became keys, and a hatched dragon stays as a pet.
if (save.lights) { save.keys = [...new Set(save.lights.map(k => k === 'light' ? 'build' : k))]; if (save.hatched) { save.owned = [...new Set([...save.owned, 'teal'])]; if (save.pet === 'nopet') save.pet = 'teal'; } else save.pet = 'nopet'; }
save.stats = { ...fresh().stats, ...save.stats }; for (const k of ['lights', 'hatched', 'grown', 'level']) delete save[k]; delete save.stats.light;
if (save.v !== V) Object.assign(save, { v: V, age: null, roads: [0, 0, 0], mathLevel: [1, 1, 1], stats: fresh().stats });
export const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* ignore */ } };
export const reset = () => { Object.assign(save, fresh()); store(); };
