// Beispieldaten fuer Bildschirmfotos und zum Ausprobieren. Nur ueber #demo auf einem leeren Geraet.
import * as R from './rechner.js';

export function demoDaten() {
  const h = R.iso(new Date());
  const start = R.plusTage(h, -24);
  const Z = { v: 1, profil: { groesse: 182, alter: 45, startKg: 110, zielKg: 100, bonusKg: 97, start, defizit: 500, pauseNachWoche: 10, pauseWochen: 2, wasserZiel: 3000 },
    tage: {}, bank: [], eigene: {}, favoriten: {}, zuletzt: [], abgleich: { offset: 0 } };
  const id = () => Math.random().toString(36).slice(2, 10);
  const essen = [
    ['f', 'Hafer Flocken', 80, 348, 13.2, 58.7, 7, 1.2, 10], ['f', 'Skyr, Frischkäse < 10 % Fett i. Tr.', 450, 64, 10.3, 3.9, 0.2, 3.9, 0],
    ['m', 'Hähnchen Brust, ohne Haut, gebraten', 200, 145, 29, 0, 2.8, 0, 0], ['m', 'Reis parboiled, gekocht', 250, 118, 2.4, 25.7, 0.3, 0.1, 0.5],
    ['m', 'Brokkoli gegart', 200, 27, 3, 2.5, 0.2, 2, 3], ['a', 'Roggenmischbrot', 100, 214, 6.4, 41, 1.1, 2, 6], ['a', 'Gouda mind. 45 % Fett i. Tr.', 60, 356, 24, 0, 29, 0, 0],
  ];
  for (let i = 0; i <= 24; i++) {
    const d = R.plusTage(start, i);
    const t = Z.tage[d] = { e: [], schritte: 5500 + (i * 1373) % 6000, gym: [1, 2, 4, 5].includes(R.ausIso(d).getDay()) ? 60 : 0, wasser: 2500 };
    t.kg = Math.round((110 - 1.2 * Math.min(1, i / 7) - i * 0.07 + Math.sin(i * 1.7) * 0.5) * 10) / 10;
    if (d === h) { t.schritte = 6400; t.gym = 60; t.wasser = 1250; }
    for (const [m, n, g, k, p, c, f, z, b] of essen) {
      if (d === h && (m === 'a')) continue;
      t.e.push({ id: id(), m, n, g, k, p, c, f, z, b, t: null, q: 'bls:demo' + n.length, h: 12 });
    }
    if (d === h) t.e.push({ id: id(), m: 's', n: 'Vollmilchschokolade', g: 100, k: 536, p: 8.9, c: 55, f: 31, z: 54, b: 2, t: 'suess', q: 'bls:demoS', h: 15 });
  }
  Z.zuletzt = essen.slice(0, 5).map(([m, n, g, k, p, c, f, z, b]) => ({ q: 'bls:demo' + n.length, n, k, p, c, f, z, b, t: null }));
  Z.bank = [{ d: R.plusTage(h, -21), kg: 90, wdh: 3 }, { d: R.plusTage(h, -14), kg: 90, wdh: 4 }, { d: R.plusTage(h, -7), kg: 92.5, wdh: 2 }, { d: R.plusTage(h, -1), kg: 92.5, wdh: 3 }];
  return Z;
}
