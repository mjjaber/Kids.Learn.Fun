const KEY = 'mango-sky-egg-v1';
const fresh = () => ({ age: null, coins: 0, owned: ['none', 'mango'], hat: 'none', fur: 'mango', lights: [], hatched: false, sound: true, level: [1, 0], stats: { math: [0, 0], words: [0, 0], light: [0, 0] } });
export const save = fresh();
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* private mode: play without saving */ }
export const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* ignore */ } };
export const reset = () => { Object.assign(save, fresh()); store(); };
