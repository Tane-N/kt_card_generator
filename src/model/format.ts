import type { Weapon } from './team';

// How stored values are written on a printed card.

export const formatRoll = (n: number) => `${n}+`;
export const formatAP = (n: number) => `${n}AP`;
export const formatDmg = (dmg: Weapon['dmg']) => `${dmg.normal}/${dmg.crit}`;
export const formatWr = (wr: Weapon['wr']) => wr.join(', ');
export const formatInches = (n: number) => `${n}"`;
