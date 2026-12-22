/* Kayıt: tek yerden okunur ve yazılır. Tarayıcıda da Android uygulamasında da localStorage kullanır. */
const KEY = 'kor-kalesi-v1';
export function readSave() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
export function writeSave(data) { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* gizli sekme: kayıt tutulamaz */ } }
