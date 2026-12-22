/* Kayıt: tek yerden okunur ve yazılır. Tarayıcıda da Android uygulamasında da localStorage kullanır. */
const KEY = 'kor-kalesi-v1';
export function readSave() { try { return migrate(JSON.parse(localStorage.getItem(KEY)) || {}); } catch { return {}; } }
export function writeSave(data) { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* gizli sekme: kayıt tutulamaz */ } }
/** Kaybedince tekrar denenen eski sürümün oyunu yeni rekorla karşılaştırılamaz: ayarlar kalır, oyun baştan başlar. */
export function migrate(d) { return d.sim && d.sim.v !== 3 ? { ...d, sim: null } : d; }
