/* Merkez kule geliştirmeleri ve savaş yetenekleri */
export const TOWER_UPS = {
  sur: { name: 'Surlar', desc: 'Kulenin dayanıklılığını artırır', cost: 140, grow: 1.5, max: 12 },
  kristal: { name: 'Kristal', desc: 'Kulenin kendi büyü atışını güçlendirir', cost: 120, grow: 1.5, max: 12 },
  tapinak: { name: 'Tapınak', desc: 'Meteor, ayaz ve kalkan daha güçlü ve sık olur', cost: 160, grow: 1.55, max: 8 },
};
export const towerUpCost = (k, l) => l >= TOWER_UPS[k].max ? null : Math.round(TOWER_UPS[k].cost * Math.pow(TOWER_UPS[k].grow, l) / 10) * 10;
export const towerMaxHp = l => Math.round(600 * Math.pow(1.3, l));
export const towerDmg = l => 16 * Math.pow(1.42, l);
export const SKILLS = {
  meteor: { name: 'Meteor', cd: 28, aim: true, r: 3.8, desc: 'Seçtiğin yere düşer' },
  ayaz: { name: 'Ayaz', cd: 45, desc: 'Herkesi 5 saniye yavaşlatır' },
  kalkan: { name: 'Kalkan', cd: 60, desc: 'Kuleyi onarır, 5 saniye korur' },
};
export const skillCd = (k, l) => SKILLS[k].cd * Math.pow(.95, l);
export const meteorDmg = (l, n) => 130 * Math.pow(1.28, l) * Math.pow(1.09, n - 1);
