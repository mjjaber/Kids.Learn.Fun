const KEY = 'mango-sky-egg-v1';
const fresh = () => ({ age: null, coins: 0, owned: ['none', 'mango'], hat: 'none', fur: 'mango', pet: 'teal', grown: false, intro: false, lights: [], hatched: false, sound: true, stats: { math: [0, 0], words: [0, 0], build: [0, 0], feed: [0, 0], pads: [0, 0], catch: [0, 0], pairs: [0, 0] }, roads: [0, 0, 0], mathLevel: [1, 0, 0] });
export const save = fresh();
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* private mode: play without saving */ }
// Saves from the first demo, which had a mirror puzzle called "light".
save.lights = [...new Set(save.lights.map(k => k === 'light' ? 'build' : k))]; save.stats = { ...fresh().stats, ...save.stats }; delete save.stats.light; delete save.level;
export const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* ignore */ } };
export const reset = () => { Object.assign(save, fresh()); store(); };
