// Rechenkern: Bedarf, Tagesziel, Trend, Prognose, Abgleich. Keine Oberflaeche, damit testbar.
// Grundlagen siehe Recherche: Mifflin-St Jeor, 0,5 kcal/kg/km Gehen netto, ~2,5 MET netto Krafttraining,
// 7.700 kcal je kg Fett.

export const KCAL_JE_KG = 7700;
export const SCHRITT_GRUNDLINIE = 3000;      // steckt schon im Faktor 1,2
const KCAL_JE_KG_SCHRITT = 0.5 * 0.00075;    // 0,5 kcal/kg/km bei 0,75 m Schrittlaenge
const GYM_MET_NETTO = 2.5;                   // 3,5 MET minus Ruhe, grobe Schaetzung
export const MINDESTZIEL = 1800;                    // Untergrenze, darunter leiden Muskeln und Alltag

// ---------- Datum ----------
export function iso(d) {
  const z = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
export function ausIso(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
export function plusTage(s, n) { const d = ausIso(s); d.setDate(d.getDate() + n); return iso(d); }
export function tageZwischen(a, b) { return Math.round((ausIso(b) - ausIso(a)) / 86400000); }

// ---------- Grundformeln ----------
export function grundumsatz(kg, groesse, alter) { return 10 * kg + 6.25 * groesse - 5 * alter + 5; }
export function schrittKcal(schritte, kg) {
  if (schritte == null) return 0;
  return Math.max(0, schritte - SCHRITT_GRUNDLINIE) * KCAL_JE_KG_SCHRITT * kg;
}
export function gymKcal(minuten, kg) { return (minuten || 0) / 60 * GYM_MET_NETTO * kg; }
export function e1rm(kg, wdh) { return wdh <= 1 ? kg : kg * (1 + wdh / 30); }

// ---------- Summen eines Tages ----------
export function eintragWerte(e) {
  const f = e.g / 100;
  return { kcal: e.k * f, p: e.p * f, c: e.c * f, f: e.f * f, z: (e.z || 0) * f, b: (e.b || 0) * f };
}
export function tagSummen(tag) {
  const s = { kcal: 0, p: 0, c: 0, f: 0, z: 0, b: 0, mahl: { f: 0, m: 0, a: 0, s: 0 },
              suess: { f: 0, m: 0, a: 0, s: 0 }, getraenk: 0, alkohol: 0, fastfood: [], spaet: 0 };
  for (const e of (tag && tag.e) || []) {
    const w = eintragWerte(e);
    s.kcal += w.kcal; s.p += w.p; s.c += w.c; s.f += w.f; s.z += w.z; s.b += w.b;
    s.mahl[e.m] = (s.mahl[e.m] || 0) + w.kcal;
    if (e.t === 'suess') s.suess[e.m] = (s.suess[e.m] || 0) + w.kcal;
    if (e.t === 'getraenk') s.getraenk += w.kcal;
    if (e.t === 'alkohol') s.alkohol += w.kcal;
    if (e.t === 'fastfood') s.fastfood.push(e.n);
    if (e.m === 'a' || e.m === 's' && e.h >= 19) s.spaet += w.kcal;
  }
  return s;
}
export function istProtokolliert(tag) { return tagSummen(tag).kcal >= 1000; }

// ---------- Gewicht ----------
export function gewichteBis(tage, bis, spanne) {
  const out = [];
  for (let i = spanne - 1; i >= 0; i--) {
    const d = plusTage(bis, -i);
    const kg = tage[d] && tage[d].kg;
    if (kg) out.push({ d, x: spanne - 1 - i, kg });
  }
  return out;
}
// 7-Tage-Schnitt bis einschliesslich Datum; ohne Werte der letzte bekannte Wert davor.
export function trendKg(zustand, datum) {
  const w = gewichteBis(zustand.tage, datum, 7);
  if (w.length) return w.reduce((a, b) => a + b.kg, 0) / w.length;
  const daten = Object.keys(zustand.tage).filter(d => d <= datum && zustand.tage[d].kg).sort();
  if (daten.length) return zustand.tage[daten[daten.length - 1]].kg;
  return zustand.profil.startKg;
}
export function regression(punkte) {
  const n = punkte.length;
  if (n < 2) return null;
  const mx = punkte.reduce((a, p) => a + p.x, 0) / n, my = punkte.reduce((a, p) => a + p.kg, 0) / n;
  let zaehler = 0, nenner = 0;
  for (const p of punkte) { zaehler += (p.x - mx) * (p.kg - my); nenner += (p.x - mx) ** 2; }
  if (!nenner) return null;
  const steigung = zaehler / nenner;
  return { steigung, achse: my - steigung * mx };
}
// Prognose: Datum, an dem der Trend das Ziel erreicht, aus den letzten 21 Tagen.
export function prognose(zustand, heute, zielKg) {
  const w = gewichteBis(zustand.tage, heute, 21);
  if (w.length < 6) return null;
  const r = regression(w);
  if (!r || r.steigung >= -0.005) return { stillstand: true, jeWoche: r ? r.steigung * 7 : 0 };
  const jetzt = r.achse + r.steigung * 20;
  if (jetzt <= zielKg) return { erreicht: true, jeWoche: r.steigung * 7 };
  const tage = Math.ceil((jetzt - zielKg) / -r.steigung);
  return { datum: plusTage(heute, tage), tage, jeWoche: r.steigung * 7, jetzt };
}

// ---------- Phase im Plan ----------
export function phase(profil, datum, trend) {
  if (datum < profil.start) return { name: 'vorbereitung', woche: 0 };
  const woche = Math.floor(tageZwischen(profil.start, datum) / 7) + 1;
  if (trend != null && trend <= profil.bonusKg) return { name: 'erhaltung', woche };
  const p = profil.pauseNachWoche;
  if (p && woche > p && woche <= p + profil.pauseWochen) return { name: 'pause', woche };
  return { name: 'defizit', woche };
}

// ---------- Tagesziel ----------
export function tagesziel(zustand, datum) {
  const pr = zustand.profil;
  const tag = zustand.tage[datum] || {};
  const kg = trendKg(zustand, datum);
  const ph = phase(pr, datum, kg);
  const grund = grundumsatz(kg, pr.groesse, pr.alter);
  const basis = grund * 1.2;
  const schritte = schrittKcal(tag.schritte, kg);
  const gym = gymKcal(tag.gym, kg);
  const offset = (zustand.abgleich && zustand.abgleich.offset) || 0;
  const erhaltung = basis + schritte + gym + offset;
  const defizit = ph.name === 'defizit' ? pr.defizit : 0;
  const ziel = Math.max(Math.round(erhaltung - defizit), MINDESTZIEL);
  const eiweiss = Math.round(2 * pr.zielKg);
  const fett = Math.round(0.8 * pr.zielKg);
  const kh = Math.max(0, Math.round((ziel - eiweiss * 4 - fett * 9) / 4));
  return {
    kg, phase: ph, grund: Math.round(grund), basis: Math.round(basis),
    schritte: Math.round(schritte), gym: Math.round(gym), aktiv: Math.round(schritte + gym),
    offset, erhaltung: Math.round(erhaltung), defizit, ziel, eiweiss, fett, kh,
    mahlzeiten: { f: Math.round(ziel * .25), m: Math.round(ziel * .35), a: Math.round(ziel * .30), s: Math.round(ziel * .10) },
  };
}

// ---------- Wochenabgleich ----------
// Vergleicht gegessene Kalorien mit dem Gewichtsverlauf der letzten 14 Tage und korrigiert
// den Formelfehler. Laeuft hoechstens alle 7 Tage. Die ersten 10 Tage nach Start zaehlen
// nicht, weil dort Wasser verloren geht.
export function abgleich(zustand, heute) {
  const alt = zustand.abgleich || { offset: 0 };
  if (alt.datum && tageZwischen(alt.datum, heute) < 7) return { geaendert: false, grund: 'zu frisch' };
  const ende = plusTage(heute, -1), anfang = plusTage(heute, -14);
  const pr = zustand.profil;
  if (anfang <= plusTage(pr.start, 10) && ende >= pr.start) return { geaendert: false, grund: 'Startphase' };
  const gewichte = gewichteBis(zustand.tage, ende, 14);
  const tage = [];
  for (let i = 0; i < 14; i++) {
    const d = plusTage(anfang, i);
    if (istProtokolliert(zustand.tage[d])) tage.push(d);
  }
  if (gewichte.length < 8 || tage.length < 10) return { geaendert: false, grund: 'zu wenig Daten', gewichte: gewichte.length, tage: tage.length };
  const r = regression(gewichte);
  const gegessen = tage.reduce((a, d) => a + tagSummen(zustand.tage[d]).kcal, 0) / tage.length;
  const ohneOffset = { ...zustand, abgleich: { offset: 0 } };
  const formel = tage.reduce((a, d) => a + tagesziel(ohneOffset, d).erhaltung, 0) / tage.length;
  const gemessen = gegessen - r.steigung * KCAL_JE_KG;
  const roh = gemessen - formel;
  const offset = Math.max(-500, Math.min(500, Math.round(0.5 * (alt.offset || 0) + 0.5 * roh)));
  return { geaendert: true, offset, datum: heute, gemessen: Math.round(gemessen), formel: Math.round(formel), jeWoche: r.steigung * 7 };
}

// ---------- Wochenwerte ----------
export function wochenschnitt(zustand, bis) {
  const w = gewichteBis(zustand.tage, bis, 7);
  return w.length ? w.reduce((a, b) => a + b.kg, 0) / w.length : null;
}
export function tempoProWoche(zustand, heute) {
  const jetzt = wochenschnitt(zustand, heute), vorher = wochenschnitt(zustand, plusTage(heute, -7));
  if (jetzt == null || vorher == null) return null;
  return { kg: jetzt - vorher, prozent: (jetzt - vorher) / vorher * 100 };
}
