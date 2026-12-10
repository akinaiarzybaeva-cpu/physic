/* Молекулалардын моделдери (13- жана 15-сабактар). atoms: [элемент, x, y] — борбору (0, 0). Масштаб сакталган эмес. */
import { B, G, P, W, ball, line } from '../../art.js';

export const ATOMS = { H: ['суутек', 15, W], C: ['көмүртек', 23, G], N: ['азот', 23, B], O: ['кычкылтек', 24, P] };
export const MOLS = {
  O2: { f: 'O₂', name: 'кычкылтек', n: { O: 2 }, atoms: [['O', -22, 0], ['O', 22, 0]] },
  H2O: { f: 'H₂O', name: 'суу', n: { H: 2, O: 1 }, atoms: [['H', -32, 22], ['H', 32, 22], ['O', 0, -4]] },
  CO2: { f: 'CO₂', name: 'көмүр кычкыл газы', n: { C: 1, O: 2 }, atoms: [['O', -42, 0], ['O', 42, 0], ['C', 0, 0]] },
  NH3: { f: 'NH₃', name: 'аммиак', n: { N: 1, H: 3 }, atoms: [['H', -32, 16], ['H', 32, 16], ['N', 0, -4], ['H', 0, 26]] },
  CH4: { f: 'CH₄', name: 'метан', n: { C: 1, H: 4 }, atoms: [['H', -34, 10], ['H', 34, 10], ['H', 0, -34], ['C', 0, 0], ['H', 0, 30]] },
};
export const atom = (e, x, y, k = 1) => ball(x, y, ATOMS[e][1] * k, ATOMS[e][2], e, Math.max(11, 17 * k));
export const molecule = (m, x, y, k = 1) => m.atoms.map(([, ax, ay]) => line(x, y, x + ax * k, y + ay * k)).join('') + m.atoms.map(([e, ax, ay]) => atom(e, x + ax * k, y + ay * k, k)).join('');
