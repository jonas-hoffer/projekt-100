// Projekt 100 – Oberflaeche. Daten liegen nur auf dem Handy (localStorage).
import * as R from './rechner.js';
import { popupTipp } from './tipps.js';
import * as L from './lebensmittel.js';

// Probelauf (#...&probe): eigener Speicher je Browser-Tab, echte Daten bleiben unberuehrt
const PROBE_START = new URLSearchParams(location.hash.slice(1)).has('probe');
if (PROBE_START) { sessionStorage.setItem('p100probe', '1'); localStorage.removeItem('projekt100-probe'); }
const PROBE = sessionStorage.getItem('p100probe') === '1';
const SPEICHER = PROBE ? 'projekt100-probe' : 'projekt100';
const MAHL = { f: 'Frühstück', m: 'Mittagessen', a: 'Abendessen', s: 'Snacks' };
const MAHL_KURZ = { f: 'Frühstück', m: 'Mittag', a: 'Abend', s: 'Snack' };
const app = document.getElementById('app');
let Z = null;
let ansicht = 'tagebuch';
let datum = R.iso(new Date());

// ---------- Hilfen ----------
const heute = () => R.iso(new Date());
const fmt = n => Math.round(n).toLocaleString('de-DE');
const kg1 = n => (Math.round(n * 10) / 10).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const g1 = n => n < 10 ? (Math.round(n * 10) / 10).toLocaleString('de-DE') : fmt(n);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const zahlAus = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
const tagLesen = d => Z.tage[d] || {};
const tagSchreiben = d => (Z.tage[d] ||= { e: [] });
const datumText = d => {
  if (d === heute()) return 'Heute';
  if (d === R.plusTage(heute(), -1)) return 'Gestern';
  if (d === R.plusTage(heute(), 1)) return 'Morgen';
  return new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: 'numeric', month: 'short' }).format(R.ausIso(d));
};
const datumLang = d => new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long', year: 'numeric' }).format(R.ausIso(d));

const I = {
  links: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  rechts: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  barcode: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 8v8M10 8v8M13 8v8M17 8v8"/></svg>',
  stern: '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>',
  tagebuch: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
  fortschritt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>',
  tipps: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/></svg>',
  profil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
};

// ---------- Speicher ----------
function laden() {
  try { Z = JSON.parse(localStorage.getItem(SPEICHER)); } catch { Z = null; }
  if (!Z) Z = { v: 1, profil: null, tage: {}, bank: [], eigene: {}, favoriten: {}, zuletzt: [], abgleich: { offset: 0 } };
  Z.bank ||= []; Z.eigene ||= {}; Z.favoriten ||= {}; Z.zuletzt ||= []; Z.abgleich ||= { offset: 0 };
}
function speichern() {
  try { localStorage.setItem(SPEICHER, JSON.stringify(Z)); }
  catch { toast('Speichern fehlgeschlagen: Der Speicher des Browsers ist voll.'); }
}
function toast(text) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = text; t.setAttribute('role', 'status');
  document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
}

// ---------- Blaetter (Ebenen ueber der Ansicht) ----------
const stapel = [];
function blatt({ titel, halb = false, html, beimSchliessen }) {
  const el = document.createElement('div');
  el.className = 'blatt' + (halb ? ' halb' : '');
  el.innerHTML = halb ? `<div class="inhalt">${html}</div>`
    : `<div class="blatt-kopf"><div class="reihe"><button class="zurueck" data-zu aria-label="Zurück">${I.links}</button><h2>${esc(titel)}</h2></div></div><div class="blatt-text">${html}</div>`;
  el._schliessen = beimSchliessen;
  el.addEventListener('click', e => {
    if (e.target === el && halb) zu();
    if (e.target.closest('[data-zu]')) zu();
  });
  document.body.appendChild(el);
  stapel.push(el);
  // Ein einziger History-Eintrag haelt die Zurueck-Taste von Android fest, solange Ebenen offen sind
  if (!wache) { history.pushState({ p100: 1 }, ''); wache = true; }
  return el;
}
let wache = false, ignorieren = 0;
function zu() {
  const el = stapel.pop(); if (!el) return;
  el._schliessen?.(); el.remove();
  if (!stapel.length) setTimeout(() => { if (!stapel.length && wache) { wache = false; ignorieren++; history.back(); } }, 0);
}
function alleZu() { while (stapel.length) zu(); }
window.addEventListener('popstate', () => {
  if (ignorieren) { ignorieren--; return; }
  wache = false;
  const el = stapel.pop(); if (!el) return;
  el._schliessen?.(); el.remove();
  if (stapel.length) { history.pushState({ p100: 1 }, ''); wache = true; }
});

// ---------- Ansichten ----------
function zeichnen() {
  if (!['tagebuch', 'fortschritt', 'profil'].includes(ansicht)) ansicht = 'tagebuch';
  const inhalt = { tagebuch, fortschritt, profil: profilAnsicht }[ansicht]();
  app.innerHTML = (PROBE ? '<p class="probe">Probelauf · echte Daten bleiben unberührt</p>' : '') + inhalt + navigation();
}
function navigation() {
  const b = (k, n) => `<button class="${ansicht === k ? 'an' : ''}" data-ansicht="${k}">${I[k]}<span>${n}</span></button>`;
  return `<nav class="nav"><div>${b('tagebuch', 'Tagebuch')}${b('fortschritt', 'Fortschritt')}${b('profil', 'Profil')}</div></nav>`;
}

// Tipp als Pop-up nach dem Eintragen: hoechstens zwei am Tag, nur fuer heute
function tippZeigen(meldung) {
  if (datum !== heute()) return toast(meldung);
  const h = heute();
  const gezeigt = (Z.tippLog && Z.tippLog[h]) || [];
  const t = popupTipp({ zustand: Z, datum: h, stunde: new Date().getHours(), istHeute: true }, gezeigt);
  if (!t) return toast(meldung);
  Z.tippLog = { [h]: [...gezeigt, t.id] }; speichern();
  blatt({ titel: 'Tipp', halb: true, html: `<div class="tipp-pop art-${t.art}"><p class="klein leise">${esc(meldung)}</p>
    <h2>${esc(t.titel)}</h2><p>${esc(t.text)}</p></div><button class="knopf" data-zu>Alles klar</button>` });
}
function phasenText(z) {
  const p = z.phase;
  if (p.name === 'vorbereitung') return ['vorbereitung', `Aufwärmphase · Start in ${R.tageZwischen(datum, Z.profil.start)} Tagen`];
  if (p.name === 'pause') return ['pause', `Woche ${p.woche} · Diätpause`];
  if (p.name === 'erhaltung') return ['erhaltung', 'Ziel erreicht · Gewicht halten'];
  return ['defizit', `Woche ${p.woche} · ${fmt(Z.profil.defizit)} kcal Defizit`];
}

function tagebuch() {
  const t = tagLesen(datum), s = R.tagSummen(t), z = R.tagesziel(Z, datum);
  const uebrig = z.ziel - s.kcal, drueber = uebrig < 0;
  const umfang = 2 * Math.PI * 64, anteil = Math.min(1, s.kcal / z.ziel);
  const [phKl, phTx] = phasenText(z);
  const makro = (kl, name, ist, soll) => `<div class="makro ${kl}" style="color:var(--${kl})"><div class="name">${name}</div>
    <div class="balken"><i style="width:${Math.min(100, ist / soll * 100)}%"></i></div><div class="menge">${fmt(ist)} / ${fmt(soll)} g</div></div>`;

  const mahlzeiten = ['f', 'm', 'a', 's'].map(m => {
    const liste = (t.e || []).filter(e => e.m === m);
    const kcal = s.mahl[m] || 0;
    return `<section class="karte mahlzeit"><div class="karte-kopf"><div><h2>${MAHL[m]}</h2>
      <div class="wert">${fmt(kcal)} / ${fmt(z.mahlzeiten[m])} kcal</div></div>
      <button class="plus" data-essen="${m}" aria-label="${MAHL[m]} hinzufügen">${I.plus}</button></div>
      ${liste.length ? `<ul class="eintraege">${liste.map(e => {
        const w = R.eintragWerte(e);
        const menge = e.q === 'schnell' ? 'Schnelleintrag' : `${fmt(e.g)} g`;
        return `<li data-eintrag="${e.id}"><div class="n"><b>${esc(e.n)}</b><span>${menge} · ${fmt(w.p)} g Eiweiß</span></div><div class="k">${fmt(w.kcal)} kcal</div></li>`;
      }).join('')}</ul>` : ''}</section>`;
  }).join('');

  const wasser = t.wasser || 0, wz = Z.profil.wasserZiel || 3000, glas = 250, glaeser = Math.round(wz / glas);
  const trend = R.wochenschnitt(Z, datum);

  return `<header class="kopf"><div class="reihe"><h1>Tagebuch</h1>
      <div class="datum"><button data-tag="-1" aria-label="Vorheriger Tag">${I.links}</button><span class="lbl">${datumText(datum)}</span>
      <button data-tag="1" aria-label="Nächster Tag" ${datum >= heute() ? 'disabled' : ''}>${I.rechts}</button></div></div>
      <div class="phase ${phKl}"><span class="punkt"></span>${phTx}</div></header>

    <section class="karte"><div class="uebersicht">
      <div class="seite"><span class="zahl">${fmt(s.kcal)}</span><span class="klein">Gegessen</span></div>
      <div class="ring ${drueber ? 'drueber' : ''}"><svg viewBox="0 0 152 152">
        <circle cx="76" cy="76" r="64" fill="none" stroke="var(--flaeche2)" stroke-width="13"/>
        <circle cx="76" cy="76" r="64" fill="none" stroke="${drueber ? 'var(--rot)' : 'var(--gruen)'}" stroke-width="13" stroke-linecap="round"
          stroke-dasharray="${umfang}" stroke-dashoffset="${umfang * (1 - anteil)}"/></svg>
        <div class="mitte"><span class="zahl">${fmt(Math.abs(uebrig))}</span><span class="klein">${drueber ? 'kcal drüber' : 'kcal übrig'}</span></div></div>
      <div class="seite"><span class="zahl">${fmt(z.aktiv)}</span><span class="klein">Bewegung</span></div></div>
      <div class="makros">${makro('kh', 'Kohlenhydrate', s.c, z.kh)}${makro('ew', 'Eiweiß', s.p, z.eiweiss)}${makro('fett', 'Fett', s.f, z.fett)}</div>
      <p class="klein leise" style="text-align:center;margin-top:12px">Ziel ${fmt(z.ziel)} kcal · <button class="link" style="padding:0" data-rechnung>so gerechnet</button></p>
    </section>

    ${mahlzeiten}

    <section class="karte"><div class="karte-kopf"><h2>Bewegung</h2><span class="wert">+${fmt(z.aktiv)} kcal im Ziel</span></div>
      <div class="zeilen">
        <div class="zeile"><div><div class="titel">Schritte</div><div class="unter">${t.schritte != null ? `+${fmt(z.schritte)} kcal` : ''}</div></div>
          <button class="feld-knopf ${t.schritte == null ? 'leer' : ''}" data-schritte>${t.schritte != null ? fmt(t.schritte) : 'eintragen'}</button></div>
        <div><div class="zeile" style="margin-bottom:8px"><div><div class="titel">Gym</div><div class="unter">${t.gym ? `+${fmt(z.gym)} kcal` : ''}</div></div></div>
          <div class="chips">${[0, 45, 60, 75, 90].map(m => `<button class="chip ${(t.gym || 0) === m ? 'an' : ''}" data-gym="${m}">${m ? m + ' min' : 'Kein Gym'}</button>`).join('')}</div></div>
      </div></section>

    <section class="karte"><div class="karte-kopf"><h2>Wasser</h2><span class="wert">${(wasser / 1000).toLocaleString('de-DE')} / ${(wz / 1000).toLocaleString('de-DE')} l</span></div>
      <div class="glaeser">${Array.from({ length: glaeser }, (_, i) => `<button class="glas ${wasser >= (i + 1) * glas ? 'voll' : ''}" data-glas="${i}" aria-label="${(i + 1) * 250} ml"></button>`).join('')}</div></section>

    <section class="karte"><div class="karte-kopf"><h2>Gewicht</h2></div>
      <div class="zeilen"><div class="zeile"><div><div class="titel">Heute</div><div class="unter">${trend ? `Schnitt ${kg1(trend)} kg` : ''}</div></div>
      <button class="feld-knopf ${t.kg ? '' : 'leer'}" data-gewicht>${t.kg ? kg1(t.kg) + ' kg' : 'eintragen'}</button></div></div></section>`;
}

// ---------- Fortschritt ----------
let bereich = 28;
function fortschritt() {
  const h = heute(), pr = Z.profil;
  const trend = R.trendKg(Z, h), tempo = R.tempoProWoche(Z, h);
  const p100 = R.prognose(Z, h, pr.zielKg), p97 = R.prognose(Z, h, pr.bonusKg);
  const pText = p => !p ? 'noch zu wenig Werte' : p.erreicht ? 'erreicht' : p.stillstand ? 'Trend flach' : new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'short' }).format(R.ausIso(p.datum));
  const kz = (titel, wert, unter = '') => `<div class="kennzahl"><span class="klein">${titel}</span><span class="zahl">${wert}</span>${unter ? `<span class="klein">${unter}</span>` : ''}</div>`;
  const ab = Z.abgleich;
  return `<header class="kopf"><h1>Fortschritt</h1></header>
    <section class="karte"><div class="karte-kopf"><h2>Gewicht</h2><div class="bereich">
      ${[[28, '4 W'], [91, '3 M'], [9999, 'Alles']].map(([n, t]) => `<button class="chip ${bereich === n ? 'an' : ''}" data-bereich="${n}">${t}</button>`).join('')}</div></div>
      ${gewichtDiagramm()}
      <div class="kennzahlen">
        ${kz('Start', kg1(pr.startKg) + ' kg')}${kz('Wochenschnitt', kg1(trend) + ' kg', `noch ${kg1(Math.max(0, trend - pr.zielKg))} kg bis ${pr.zielKg}`)}
        ${kz('Tempo', tempo ? (tempo.kg > 0 ? '+' : '') + kg1(tempo.kg) + ' kg' : '–', tempo ? `pro Woche · ${tempo.prozent.toFixed(1).replace('.', ',')} %` : 'braucht 2 Wochen Werte')}
        ${kz(`${pr.zielKg} kg am`, pText(p100), p97 && p97.datum ? `${pr.bonusKg} kg am ${pText(p97)}` : 'Prognose aus 3 Wochen')}
      </div></section>
    <section class="karte"><div class="karte-kopf"><h2>Kalorien, 14 Tage</h2><span class="wert">${eiweissTage()} Tage Eiweißziel</span></div>${kalorienDiagramm()}</section>
    <section class="karte"><div class="karte-kopf"><h2>Bankdrücken</h2><button class="plus" data-bank aria-label="Bank-Satz eintragen">${I.plus}</button></div>
      ${bankHtml()}</section>
    <section class="karte"><h2>Wochenabgleich</h2><p class="klein" style="margin-top:6px">${ab && ab.datum
      ? `Gemessen ${fmt(ab.gemessen)} kcal, Formel ${fmt(ab.formel)} kcal: Korrektur ${ab.offset >= 0 ? '+' : ''}${fmt(ab.offset)} kcal (${datumLang(ab.datum)}).`
      : 'Startet, sobald zwei Wochen Essen und Gewicht eingetragen sind.'}</p></section>`;
}
function gewichtDiagramm() {
  const h = heute(), pr = Z.profil;
  const alle = Object.keys(Z.tage).filter(d => Z.tage[d].kg).sort();
  if (alle.length < 2) return `<p class="hinweis-leer">Ab zwei Wiegungen erscheint hier die Kurve.</p>`;
  const ab = R.plusTage(h, -bereich + 1), von = bereich > 5000 || ab < alle[0] ? alle[0] : ab;
  const n = Math.max(R.tageZwischen(von, h), 7);
  const punkte = alle.filter(d => d >= von).map(d => ({ d, x: R.tageZwischen(von, d), kg: Z.tage[d].kg, t: R.trendKg(Z, d) }));
  const werte = punkte.flatMap(p => [p.kg, p.t]);
  const oben = Math.ceil(Math.max(...werte) + 0.5), unten = Math.floor(Math.min(...werte) - 0.8);
  const B = 320, H = 170, li = 26, re = 6, ob = 8, un = 18;
  const X = x => li + x / n * (B - li - re), Y = k => ob + (oben - k) / (oben - unten) * (H - ob - un);
  const linie = (k, farbe, text) => `<line x1="${li}" x2="${B - re}" y1="${Y(k)}" y2="${Y(k)}" stroke="${farbe}" stroke-dasharray="4 4" stroke-width="1"/><text x="${B - re}" y="${Y(k) - 4}" text-anchor="end">${text}</text>`;
  const schritt = Math.max(1, Math.round((oben - unten) / 4));
  let raster = '';
  for (let k = unten; k <= oben; k += schritt) raster += `<text x="0" y="${Y(k) + 3}">${k}</text>`;
  return `<svg class="diagramm" viewBox="0 0 ${B} ${H}" role="img" aria-label="Gewichtsverlauf">
    ${raster}${pr.zielKg >= unten ? linie(pr.zielKg, 'var(--gruen)', pr.zielKg + ' kg') : ''}${pr.bonusKg >= unten ? linie(pr.bonusKg, 'var(--leise)', pr.bonusKg + ' kg') : ''}
    ${punkte.map(p => `<circle cx="${X(p.x)}" cy="${Y(p.kg)}" r="2.6" fill="var(--leise)" opacity=".45"/>`).join('')}
    <polyline fill="none" stroke="var(--gruen)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" points="${punkte.map(p => `${X(p.x)},${Y(p.t)}`).join(' ')}"/>
    <text x="${li}" y="${H - 2}">${datumText(von)}</text><text x="${B - re}" y="${H - 2}" text-anchor="end">Heute</text></svg>
    <p class="klein leise">Punkte: einzelne Wiegungen · Linie: 7-Tage-Schnitt</p>`;
}
function eiweissTage() {
  let n = 0;
  for (let i = 0; i < 14; i++) { const d = R.plusTage(heute(), -i); if (R.tagSummen(tagLesen(d)).p >= R.tagesziel(Z, d).eiweiss) n++; }
  return n;
}
function kalorienDiagramm() {
  const tage = Array.from({ length: 14 }, (_, i) => R.plusTage(heute(), i - 13));
  const daten = tage.map(d => ({ d, k: R.tagSummen(tagLesen(d)).kcal, z: R.tagesziel(Z, d).ziel }));
  if (!daten.some(x => x.k)) return `<p class="hinweis-leer">Noch kein Essen eingetragen.</p>`;
  const max = Math.max(...daten.map(x => Math.max(x.k, x.z))) * 1.08;
  const B = 320, H = 130, un = 16, bw = (B - 4) / 14;
  return `<svg class="diagramm" viewBox="0 0 ${B} ${H}" role="img" aria-label="Kalorien je Tag gegen Tagesziel">
    ${daten.map((x, i) => {
      const hb = x.k / max * (H - un), hz = x.z / max * (H - un), xx = 2 + i * bw;
      const farbe = !x.k ? 'transparent' : x.k > x.z + 100 ? 'var(--rot)' : 'var(--gruen)';
      return `<rect x="${xx + 3}" y="${H - un - hb}" width="${bw - 6}" height="${hb}" rx="3" fill="${farbe}" opacity=".85"/>
        <line x1="${xx + 1}" x2="${xx + bw - 1}" y1="${H - un - hz}" y2="${H - un - hz}" stroke="var(--ink)" stroke-width="1.6"/>
        <text x="${xx + bw / 2}" y="${H - 3}" text-anchor="middle">${R.ausIso(x.d).getDate()}</text>`;
    }).join('')}</svg><p class="klein leise">Balken: gegessen · Strich: Tagesziel · rot: mehr als 100 kcal drüber</p>`;
}
function bankHtml() {
  const b = Z.bank.slice().sort((a, c) => c.d.localeCompare(a.d)).slice(0, 6);
  if (!b.length) return `<p class="hinweis-leer">Noch kein Satz eingetragen.</p>`;
  return `<ul class="eintraege">${b.map(x => `<li data-bank-weg="${x.d}"><div class="n"><b>${kg1(x.kg)} kg × ${x.wdh}</b><span>${datumLang(x.d)}</span></div>
    <div class="k">≈ ${kg1(R.e1rm(x.kg, x.wdh))} kg 1RM</div></li>`).join('')}</ul>`;
}

// ---------- Profil: Wissen, Plan, Einstellungen ----------
const ANLEITUNG = [
  ['Essen', 'Auf + bei der Mahlzeit: scannen, suchen oder nur Kalorien.'],
  ['Wiegen', 'Jeden Morgen, unten im Tagebuch.'],
  ['Bewegung', 'Abends Schritte und Gym eintragen, das Ziel steigt mit.'],
  ['Abgleich', 'Ab Woche 3 passt die App dein Ziel an die Waage an.'],
  ['Bank', 'Einmal pro Woche den schwersten Satz unter Fortschritt.'],
  ['App-Symbol', 'Chrome-Menü, „Zum Startbildschirm hinzufügen“.'],
];
const kgG = x => Number.isInteger(+x) ? String(+x) : kg1(x);
const zeile2 = (a, b, kl = '') => `<tr class="${kl}"><td>${a}</td><td>${b}</td></tr>`;
const monat = iso => R.ausIso(iso).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
// Datum, an dem das Ziel auf dem Papier erreicht ist (inkl. Diaetpause)
function planRechnen(p, defizit = p.defizit) {
  let wochen = Math.max(1, Math.ceil((p.startKg - p.zielKg) * R.KCAL_JE_KG / (defizit * 7)));
  const pause = !!p.pauseNachWoche && wochen > p.pauseNachWoche;
  if (pause) wochen += p.pauseWochen;
  return { pause, ziel: R.plusTage(p.start, wochen * 7) };
}
function planHtml() {
  const p = Z.profil, { pause, ziel } = planRechnen(p);
  const kurz = iso => R.ausIso(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });
  return `<table class="rechnung">
    ${zeile2('Start', kurz(p.start))}
    ${pause ? zeile2('2 Wochen Pause', `ab ${kurz(R.plusTage(p.start, p.pauseNachWoche * 7))}`) : ''}
    ${zeile2(`${kgG(p.zielKg)} kg`, `etwa ${monat(ziel)}`, 'summe')}
    ${p.bonusKg < p.zielKg ? zeile2(`Bonus ${kgG(p.bonusKg)} kg`, 'danach') : ''}</table>`;
}
function wissenHtml(z) {
  const p = Z.profil;
  return `<table class="rechnung">
    ${zeile2('1 kg Fett', '7.700 kcal')}
    ${zeile2(`${fmt(p.defizit)} kcal am Tag weniger`, `≈ ${kg1(p.defizit * 7 / 7700)} kg pro Woche`)}
    ${zeile2('Schneller als 1 % pro Woche', 'kostet Muskeln')}
    ${zeile2('Eiweiß', `${z.eiweiss} g am Tag`)}
    ${zeile2('1.000 Schritte', `≈ ${fmt(R.schrittKcal(4000, z.kg))} kcal`)}
    ${zeile2('Schlaf', '7 bis 8 Stunden')}
    ${zeile2('An der Stange', 'schwer bleiben')}
    ${zeile2('Es zählt', 'der Wochenschnitt')}</table>
    <p class="klein leise" style="margin-top:10px">Vorerkrankungen oder Medikamente? Defizit und Eiweiß kurz mit dem Arzt absprechen.</p>`;
}
function profilAnsicht() {
  const p = Z.profil, z = R.tagesziel(Z, heute());
  const sel = (name, werte, akt) => `<select name="${name}">${werte.map(([w, t]) => `<option value="${w}" ${String(akt) === String(w) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  return `<header class="kopf"><h1>Profil</h1></header>
    <section class="karte"><h2>So viel darfst du heute</h2>${rechnungHtml(z)}</section>
    <section class="karte"><h2>Dein Plan: ${kgG(p.startKg)} → ${kgG(p.zielKg)} kg</h2>${planHtml()}</section>
    <section class="karte"><h2>Grundwissen</h2>${wissenHtml(z)}</section>
    <section class="karte"><h2>So geht's</h2><table class="rechnung anleitung">${ANLEITUNG.map(([a, b]) => zeile2(a, b)).join('')}</table></section>
    <section class="karte"><details class="sammlung oben"><summary><h2>Einstellungen</h2></summary>
      <form class="form" id="profil-form" style="margin-top:12px">
        <div class="zwei"><label>Größe (cm)<input name="groesse" inputmode="numeric" value="${p.groesse}"></label><label>Alter<input name="alter" inputmode="numeric" value="${p.alter}"></label></div>
        <div class="drei"><label>Start (kg)<input name="startKg" inputmode="decimal" value="${kg1(p.startKg)}"></label><label>Ziel (kg)<input name="zielKg" inputmode="decimal" value="${p.zielKg}"></label><label>Bonus (kg)<input name="bonusKg" inputmode="decimal" value="${p.bonusKg}"></label></div>
        <div class="zwei"><label>Start des Plans<input name="start" type="date" value="${p.start}"></label><label>Defizit pro Tag${sel('defizit', Array.from({ length: 11 }, (_, i) => 250 + i * 50).map(w => [w, w === 500 ? '500 kcal (empfohlen)' : w + ' kcal']), p.defizit)}</label></div>
        <div class="zwei"><label>Diätpause${sel('pauseNachWoche', [[8, 'nach Woche 8'], [10, 'nach Woche 10'], [12, 'nach Woche 12'], [0, 'keine']], p.pauseNachWoche)}</label><label>Wasser pro Tag${sel('wasserZiel', [[2000, '2 l'], [2500, '2,5 l'], [3000, '3 l']], p.wasserZiel)}</label></div>
        <button class="knopf" type="submit">Speichern</button></form></details></section>
    <section class="karte"><h2>Daten</h2><p class="klein leise" style="margin-top:6px">Alles liegt nur auf diesem Handy.</p>
      <div class="knoepfe"><button class="knopf zweit" data-export>Sicherung herunterladen</button>
      <label class="knopf zweit" style="text-align:center">Sicherung einspielen<input type="file" accept="application/json" data-import hidden></label>
      <button class="knopf gefahr" data-loeschen>Alle Daten löschen</button></div></section>
    <p class="klein leise" style="margin:18px 4px 0">Projekt 100 kg, Teil 2 · von Jonas, Weihnachten 2026.<br>
      Grundlagen: Mifflin-St Jeor, Helms 2014, Garthe 2011, Murphy &amp; Koehler 2022, Morton 2018, Nedeltcheva 2010, Byrne 2018.
      Daten: Bundeslebensmittelschlüssel 4.0 (MRI, CC BY 4.0), Open Food Facts (ODbL, ohne Gewähr).</p>`;
}
function rechnungHtml(z) {
  const zeile = (a, b, kl = '') => `<tr class="${kl}"><td>${a}</td><td>${b}</td></tr>`;
  return `<table class="rechnung">
    ${zeile(`Grundumsatz bei ${kg1(z.kg)} kg`, fmt(z.grund) + ' kcal')}
    ${zeile('× 1,2 Alltag', fmt(z.basis) + ' kcal')}
    ${zeile('+ Schritte über 3.000', fmt(z.schritte) + ' kcal')}
    ${zeile('+ Gym', fmt(z.gym) + ' kcal')}
    ${z.offset ? zeile('+ Wochenabgleich', (z.offset > 0 ? '+' : '') + fmt(z.offset) + ' kcal') : ''}
    ${zeile('= Verbrauch', fmt(z.erhaltung) + ' kcal')}
    ${zeile(z.defizit ? '− Defizit' : z.phase.name === 'vorbereitung' ? '− Defizit (ab Start)' : z.phase.name === 'pause' ? '− Defizit (Pause)' : '− Defizit (Ziel erreicht)', fmt(z.defizit) + ' kcal')}
    ${zeile('Tagesziel', fmt(z.ziel) + ' kcal', 'summe')}</table>
    <p class="klein leise" style="margin-top:8px">Eiweiß ${z.eiweiss} g · Fett ${z.fett} g · Kohlenhydrate ${z.kh} g</p>`;
}

// ---------- Ereignisse in der Hauptansicht ----------
app.addEventListener('click', e => {
  const b = e.target.closest('button, li[data-eintrag], li[data-bank-weg]');
  if (!b) return;
  const d = b.dataset;
  if (d.ansicht) { ansicht = d.ansicht; if (ansicht === 'tagebuch') datum = heute(); zeichnen(); scrollTo(0, 0); return; }
  if (d.tag) { const neu = R.plusTage(datum, +d.tag); if (neu <= heute()) { datum = neu; zeichnen(); } return; }
  if (d.essen) return essenBlatt(d.essen);
  if (d.eintrag) { const en = (tagLesen(datum).e || []).find(x => x.id === d.eintrag); if (en) detailBlatt(en, { eintrag: en }); return; }
  if (d.gym != null && d.gym !== undefined && 'gym' in d) { tagSchreiben(datum).gym = +d.gym; speichern(); zeichnen(); return; }
  if ('glas' in d) {
    const t = tagSchreiben(datum), i = +d.glas, voll = (i + 1) * 250;
    t.wasser = (t.wasser || 0) >= voll && (t.wasser || 0) < voll + 250 ? i * 250 : voll;
    speichern(); zeichnen(); return;
  }
  if ('schritte' in d) return zahlBlatt({ titel: 'Schritte', wert: tagLesen(datum).schritte, einheit: 'Schritte', chips: [3000, 5000, 8000, 10000, 12000],
    speichern: v => { tagSchreiben(datum).schritte = v == null ? null : Math.round(v); } });
  if ('gewicht' in d) return zahlBlatt({ titel: 'Gewicht', wert: tagLesen(datum).kg, einheit: 'kg', dezimal: true,
    hinweis: 'Morgens, vor dem Essen.',
    speichern: v => { tagSchreiben(datum).kg = v; }, pruefen: v => v == null || (v > 40 && v < 250) });
  if ('rechnung' in d) return blatt({ titel: 'So gerechnet', halb: true, html: `<h2>So gerechnet</h2>${rechnungHtml(R.tagesziel(Z, datum))}
    <div class="knoepfe"><button class="knopf zweit" data-zu>Schließen</button></div>` });
  if ('bereich' in d) { bereich = +d.bereich; zeichnen(); return; }
  if ('bank' in d) return bankBlatt();
  if (d.bankWeg) return bestaetigen(`Bank-Satz vom ${datumLang(d.bankWeg)} löschen?`, 'Löschen', () => { Z.bank = Z.bank.filter(x => x.d !== d.bankWeg); });
  if ('export' in d) return exportieren();
  if ('loeschen' in d) return bestaetigen('Alle Einträge, Gewichte und Einstellungen löschen? Das lässt sich nicht rückgängig machen.', 'Alles löschen', () => { localStorage.removeItem(SPEICHER); location.reload(); });
});
app.addEventListener('submit', e => {
  if (e.target.id !== 'profil-form') return;
  e.preventDefault();
  const f = new FormData(e.target), p = Z.profil;
  const n = k => zahlAus(f.get(k));
  if ([n('groesse'), n('alter'), n('startKg'), n('zielKg'), n('bonusKg')].some(v => v == null)) return toast('Bitte alle Zahlen ausfüllen.');
  Object.assign(p, { groesse: n('groesse'), alter: n('alter'), startKg: n('startKg'), zielKg: n('zielKg'), bonusKg: n('bonusKg'),
    start: f.get('start') || p.start, defizit: n('defizit'), pauseNachWoche: n('pauseNachWoche'), wasserZiel: n('wasserZiel') });
  speichern(); zeichnen(); toast('Gespeichert');
});
app.addEventListener('change', e => {
  if (!e.target.matches('[data-import]')) return;
  const datei = e.target.files[0]; if (!datei) return;
  datei.text().then(t => {
    const neu = JSON.parse(t);
    if (!neu || !neu.profil || !neu.tage) throw new Error();
    bestaetigen('Sicherung einspielen? Die Daten auf diesem Handy werden ersetzt.', 'Einspielen', () => { Z = neu; });
  }).catch(() => toast('Das ist keine gültige Sicherung.'));
});

// ---------- Kleine Blaetter ----------
function zahlBlatt({ titel, wert, einheit, chips = [], dezimal = false, hinweis = '', speichern: setzen, pruefen }) {
  const el = blatt({ titel, halb: true, html: `<h2>${titel}</h2>${hinweis ? `<p class="klein leise" style="margin-top:4px">${hinweis}</p>` : ''}
    <div class="menge"><input id="zahl" inputmode="${dezimal ? 'decimal' : 'numeric'}" value="${wert != null ? (dezimal ? kg1(wert) : wert) : ''}" placeholder="0" aria-label="${titel}"><span class="leise">${einheit}</span></div>
    ${chips.length ? `<div class="chips" style="margin-top:10px">${chips.map(c => `<button class="chip" data-c="${c}">${fmt(c)}</button>`).join('')}</div>` : ''}
    <div class="knoepfe"><button class="knopf" data-ok>Speichern</button>${wert != null ? '<button class="knopf gefahr" data-weg>Entfernen</button>' : ''}</div>` });
  const inp = el.querySelector('#zahl');
  setTimeout(() => inp.focus(), 60);
  const fertig = v => {
    if (pruefen && !pruefen(v)) return toast('Der Wert sieht nicht richtig aus.');
    setzen(v); speichern(); zu(); zeichnen();
  };
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.c) inp.value = b.dataset.c;
    if ('ok' in b.dataset) fertig(zahlAus(inp.value));
    if ('weg' in b.dataset) fertig(null);
  });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') fertig(zahlAus(inp.value)); });
}
function bestaetigen(text, knopf, tun) {
  const el = blatt({ titel: '', halb: true, html: `<p style="font-size:16px">${esc(text)}</p><div class="knoepfe"><button class="knopf" style="background:var(--rot)" data-ja>${knopf}</button><button class="knopf zweit" data-zu>Abbrechen</button></div>` });
  el.querySelector('[data-ja]').addEventListener('click', () => { tun(); speichern(); zu(); zeichnen(); });
}
function bankBlatt() {
  const el = blatt({ titel: 'Bank-Satz', halb: true, html: `<h2>Schwerster Satz diese Woche</h2>
    <form class="form" style="margin-top:12px"><div class="zwei"><label>Gewicht (kg)<input name="kg" inputmode="decimal" required></label><label>Wiederholungen<input name="wdh" inputmode="numeric" required></label></div>
    <button class="knopf" type="submit">Speichern</button></form>` });
  el.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.target), kgW = zahlAus(f.get('kg')), wdh = zahlAus(f.get('wdh'));
    if (!kgW || !wdh || wdh > 20) return toast('Bitte Gewicht und 1 bis 20 Wiederholungen eintragen.');
    Z.bank = Z.bank.filter(x => x.d !== heute()); Z.bank.push({ d: heute(), kg: kgW, wdh: Math.round(wdh) });
    speichern(); zu(); zeichnen(); toast(`Eingetragen: ≈ ${kg1(R.e1rm(kgW, wdh))} kg 1RM`);
  });
}
function exportieren() {
  const blob = new Blob([JSON.stringify(Z)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `projekt100-sicherung-${heute()}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ---------- Essen hinzufuegen ----------
function essenBlatt(mahl) {
  let reiter = 'zuletzt', liste = [], suchText = '';
  const el = blatt({ titel: MAHL[mahl], html: `
    <div class="suche" style="margin-top:0"><input type="search" id="suche" placeholder="Lebensmittel suchen" autocomplete="off" enterkeyhint="search">
      <button data-scan aria-label="Barcode scannen">${I.barcode}</button></div>
    <div class="reiter" id="reiter"></div><div id="ergebnis"></div>
    <div class="knoepfe"><button class="knopf zweit" data-schnell>Nur Kalorien schnell eintragen</button><button class="knopf zweit" data-eigen>Eigenes Lebensmittel anlegen</button></div>` });
  const inp = el.querySelector('#suche'), erg = el.querySelector('#ergebnis'), rt = el.querySelector('#reiter');
  const zeile = (le, i) => {
    const por = L.portionFuer(le);
    return `<li data-i="${i}"><div class="n"><b>${esc(le.n)}</b><span>${por ? `${esc(por.name)} = ${fmt(por.g)} g` : 'je 100 g'}${le.q.startsWith('off:') ? ' · Produkt' : ''}</span></div>
      <div class="k"><b>${fmt(le.k)}</b>kcal/100 g</div></li>`;
  };
  const zeigen = (eintraege, leerText) => {
    liste = eintraege;
    erg.innerHTML = eintraege.length ? `<ul class="liste">${eintraege.map(zeile).join('')}</ul>` : `<p class="hinweis-leer">${leerText}</p>`;
    if (suchText.length >= 3) erg.insertAdjacentHTML('beforeend', `<button class="link" data-online style="display:block;margin:6px auto 0">Markenprodukte online suchen</button>`);
  };
  const reiterZeigen = () => {
    rt.innerHTML = suchText ? '' : [['zuletzt', 'Zuletzt'], ['favoriten', 'Favoriten'], ['eigene', 'Eigene']].map(([k, t]) => `<button class="chip ${reiter === k ? 'an' : ''}" data-reiter="${k}">${t}</button>`).join('');
    if (suchText) return;
    if (reiter === 'zuletzt') zeigen(Z.zuletzt, 'Hier erscheint, was du zuletzt gegessen hast. Such oben oder scanne einen Barcode.');
    if (reiter === 'favoriten') zeigen(Object.values(Z.favoriten), 'Markiere Lebensmittel mit dem Stern, dann stehen sie hier.');
    if (reiter === 'eigene') zeigen(Object.values(Z.eigene), 'Selbst angelegte Lebensmittel und Rezepte stehen hier.');
  };
  reiterZeigen();
  L.blsLaden().catch(() => toast('Lebensmittelliste konnte nicht geladen werden.'));
  let warte;
  inp.addEventListener('input', () => {
    clearTimeout(warte);
    warte = setTimeout(async () => {
      suchText = inp.value.trim();
      if (!suchText) return reiterZeigen();
      rt.innerHTML = '';
      await L.blsLaden();
      const eigene = Object.values(Z.eigene).filter(x => L.normal(x.n).includes(L.normal(suchText)));
      zeigen([...eigene, ...L.suchen(suchText)], 'Nichts gefunden. Versuch ein anderes Wort oder such online nach Markenprodukten.');
    }, 150);
  });
  el.addEventListener('click', async e => {
    const b = e.target.closest('[data-i], button'); if (!b) return;
    if (b.dataset.i != null) return detailBlatt(liste[+b.dataset.i], { mahl });
    if (b.dataset.reiter) { reiter = b.dataset.reiter; reiterZeigen(); }
    if ('scan' in b.dataset) scannerBlatt(mahl);
    if ('schnell' in b.dataset) schnellBlatt(mahl);
    if ('eigen' in b.dataset) eigenesBlatt({ mahl });
    if ('online' in b.dataset) {
      erg.innerHTML = '<p class="hinweis-leer">Suche bei Open Food Facts …</p>';
      try { zeigen(await L.onlineSuchen(suchText), 'Online nichts gefunden. Scanne den Barcode oder leg das Produkt selbst an.'); }
      catch { erg.innerHTML = '<p class="hinweis-leer">Keine Verbindung zu Open Food Facts. Später nochmal versuchen oder Barcode scannen.</p>'; }
    }
  });
}

function detailBlatt(le, { mahl, eintrag } = {}) {
  let m = eintrag ? eintrag.m : mahl;
  const por = L.portionFuer(le);
  const start = eintrag ? eintrag.g : por ? por.g : 100;
  const fav = () => !!Z.favoriten[le.q];
  const schnell = le.q === 'schnell';
  const el = blatt({ titel: eintrag ? 'Eintrag ändern' : 'Hinzufügen', halb: true, html: `
    <div class="detail-kopf"><h2>${esc(le.n)}</h2>${schnell ? '' : `<button class="stern ${fav() ? 'an' : ''}" data-fav aria-label="Favorit">${I.stern}</button>`}</div>
    ${schnell ? '' : `<div class="menge"><input id="g" inputmode="decimal" value="${start}" aria-label="Menge in Gramm"><span class="leise">g / ml</span></div>
    <div class="chips" style="margin-top:10px">${por ? `<button class="chip" data-g="${por.g}">${esc(por.name)}</button><button class="chip" data-g="${por.g * 2}">${/^1 Portion/.test(por.name) ? '2 Portionen' : '2 × ' + esc(por.name.replace(/^1 /, ''))}</button>` : ''}
      ${[50, 100, 150, 200, 250].map(g => `<button class="chip" data-g="${g}">${g} g</button>`).join('')}</div>`}
    <div class="naehr" id="naehr"></div>
    <div class="chips" style="margin-top:14px">${Object.entries(MAHL_KURZ).map(([k, t]) => `<button class="chip ${k === m ? 'an' : ''}" data-m="${k}">${t}</button>`).join('')}</div>
    <p class="quelle">${le.q.startsWith('bls:') ? 'Quelle: Bundeslebensmittelschlüssel 4.0 (MRI)' : le.q.startsWith('off:') ? 'Quelle: Open Food Facts' : schnell ? 'Schnelleintrag' : 'Eigenes Lebensmittel'} · ${fmt(le.k)} kcal je 100 g</p>
    <div class="knoepfe"><button class="knopf" data-ok>${eintrag ? 'Speichern' : 'Hinzufügen'}</button>${eintrag ? '<button class="knopf gefahr" data-weg>Löschen</button>' : ''}</div>` });
  const gInp = el.querySelector('#g'), naehr = el.querySelector('#naehr');
  const menge = () => schnell ? 100 : (zahlAus(gInp.value) || 0);
  const neuRechnen = () => {
    const w = R.eintragWerte({ ...le, g: menge() });
    naehr.innerHTML = [['kcal', w.kcal], ['Eiweiß', w.p], ['KH', w.c], ['Fett', w.f]].map(([t, v]) => `<div><span class="zahl">${t === 'kcal' ? fmt(v) : g1(v)}</span><span class="klein">${t}${t === 'kcal' ? '' : ' g'}</span></div>`).join('');
  };
  neuRechnen();
  gInp?.addEventListener('input', neuRechnen);
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.g) { gInp.value = b.dataset.g; neuRechnen(); }
    if (b.dataset.m) { m = b.dataset.m; el.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('an', x.dataset.m === m)); }
    if ('fav' in b.dataset) { if (fav()) delete Z.favoriten[le.q]; else Z.favoriten[le.q] = blank(le); b.classList.toggle('an', fav()); speichern(); }
    if ('weg' in b.dataset) { const t = tagSchreiben(datum); t.e = t.e.filter(x => x.id !== eintrag.id); speichern(); zu(); zeichnen(); }
    if ('ok' in b.dataset) {
      const g = menge();
      if (!(g > 0 && g < 5000)) return toast('Bitte eine Menge in Gramm eintragen.');
      if (eintrag) { eintrag.g = g; eintrag.m = m; }
      else {
        const t = tagSchreiben(datum);
        t.e.push({ id: Math.random().toString(36).slice(2, 10), m, g, h: new Date().getHours(), ...blank(le) });
        if (!schnell) { Z.zuletzt = [blank(le), ...Z.zuletzt.filter(x => x.q !== le.q)].slice(0, 40); }
      }
      speichern();
      alleZu();
      zeichnen(); if (eintrag) toast('Gespeichert'); else tippZeigen(`Zu ${MAHL[m]} hinzugefügt`);
    }
  });
}
// Lebensmittel ohne Suchfelder speichern
function blank(le) { const { s, s2, id, m, g, h, ...rest } = le; return rest; }

function schnellBlatt(mahl) {
  const el = blatt({ titel: 'Schnell eintragen', halb: true, html: `<h2>Nur Kalorien eintragen</h2>
    <p class="klein leise" style="margin-top:4px">Grob schätzen reicht.</p>
    <form class="form" style="margin-top:12px"><label>Bezeichnung<input name="n" placeholder="z. B. Kantine Mittag"></label>
    <div class="zwei"><label>Kalorien<input name="k" inputmode="numeric" required></label><label>Eiweiß (g, wenn bekannt)<input name="p" inputmode="decimal"></label></div>
    <button class="knopf" type="submit">Hinzufügen</button></form>` });
  el.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.target), k = zahlAus(f.get('k'));
    if (!(k > 0 && k < 6000)) return toast('Bitte Kalorien eintragen.');
    const t = tagSchreiben(datum);
    t.e.push({ id: Math.random().toString(36).slice(2, 10), m: mahl, g: 100, h: new Date().getHours(), q: 'schnell',
      n: f.get('n') || 'Schnelleintrag', k, p: zahlAus(f.get('p')) || 0, c: 0, f: 0, z: 0, b: 0, t: null });
    speichern(); alleZu(); zeichnen(); tippZeigen(`Zu ${MAHL[mahl]} hinzugefügt`);
  });
}

function eigenesBlatt({ mahl, barcode = '' }) {
  const el = blatt({ titel: 'Eigenes Lebensmittel', html: `
    ${barcode ? `<p class="klein leise" style="margin-bottom:12px">Barcode ${esc(barcode)} ist nicht bekannt. Werte von der Verpackung eintragen, dann kennt die App ihn.</p>` : ''}
    <form class="form"><label>Name<input name="n" required placeholder="z. B. Mamas Gulasch"></label>
      <p class="klein leise">Nährwerte je 100 g, wie auf der Verpackung</p>
      <div class="zwei"><label>Kalorien<input name="k" inputmode="decimal" required></label><label>Eiweiß (g)<input name="p" inputmode="decimal"></label></div>
      <div class="drei"><label>Kohlenhydrate<input name="c" inputmode="decimal"></label><label>davon Zucker<input name="z" inputmode="decimal"></label><label>Fett<input name="f" inputmode="decimal"></label></div>
      <div class="zwei"><label>Portion heißt<input name="pn" placeholder="z. B. 1 Teller"></label><label>Portion (g)<input name="pg" inputmode="decimal"></label></div>
      <label>Art<select name="t"><option value="">normal</option><option value="suess">Süßes</option><option value="getraenk">Getränk mit Kalorien</option><option value="alkohol">Alkohol</option><option value="fastfood">Fast Food</option></select></label>
      <label>Barcode (optional)<input name="bc" inputmode="numeric" value="${esc(barcode)}"></label>
      <button class="knopf" type="submit">Speichern und eintragen</button></form>` });
  el.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.target), n = k => zahlAus(f.get(k)) || 0;
    if (!f.get('n') || !(n('k') >= 0) || f.get('k') === '') return toast('Name und Kalorien fehlen.');
    const bc = String(f.get('bc') || '').trim();
    const le = { q: bc ? 'off:' + bc : 'eigen:' + Math.random().toString(36).slice(2, 9), n: f.get('n'), k: n('k'), p: n('p'), c: n('c'), f: n('f'), z: n('z'), b: 0, t: f.get('t') || null };
    if (n('pg') > 0) le.por = { name: f.get('pn') || '1 Portion', g: n('pg') };
    Z.eigene[le.q] = le; speichern(); zu();
    detailBlatt(le, { mahl });
  });
}

// ---------- Barcode-Scanner ----------
async function detektorHolen() {
  if ('BarcodeDetector' in window) {
    try { const f = await BarcodeDetector.getSupportedFormats(); if (f.includes('ean_13')) return new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] }); } catch { }
  }
  const mod = await import('https://esm.sh/barcode-detector@3/pure');
  return new mod.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
}
function scannerBlatt(mahl) {
  let strom = null, laeuft = true;
  const el = blatt({ titel: 'Barcode scannen', html: `
    <div class="scanner"><video playsinline muted></video><div class="rahmen"></div><div class="status" id="status">Kamera startet …</div></div>
    <form class="form" style="margin-top:14px" id="manuell"><label>Oder Nummer eintippen<div class="suche" style="margin:0"><input name="code" inputmode="numeric" placeholder="z. B. 4000417025005"><button type="submit" aria-label="Suchen">${I.rechts}</button></div></label></form>`,
    beimSchliessen: () => { laeuft = false; strom?.getTracks().forEach(t => t.stop()); } });
  const video = el.querySelector('video'), status = el.querySelector('#status');
  const gefunden = async code => {
    laeuft = false; strom?.getTracks().forEach(t => t.stop());
    navigator.vibrate?.(60);
    status.textContent = `${code} · suche …`;
    const eigen = Z.eigene['off:' + code];
    if (eigen) { zu(); return detailBlatt(eigen, { mahl }); }
    try {
      const le = await L.barcodeAbfragen(code);
      zu();
      if (le) detailBlatt(le, { mahl }); else eigenesBlatt({ mahl, barcode: code });
    } catch { status.textContent = 'Keine Verbindung zu Open Food Facts. Später nochmal versuchen.'; }
  };
  el.querySelector('#manuell').addEventListener('submit', e => { e.preventDefault(); const c = new FormData(e.target).get('code').trim(); if (/^\d{6,14}$/.test(c)) gefunden(c); else toast('Bitte nur die Ziffern unter dem Strichcode.'); });
  (async () => {
    try {
      strom = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false });
      if (!laeuft) return strom.getTracks().forEach(t => t.stop());
      video.srcObject = strom; await video.play();
      status.textContent = 'Strichcode in den Rahmen halten';
      const det = await detektorHolen();
      const runde = async () => {
        if (!laeuft) return;
        try { const t = await det.detect(video); if (t.length && laeuft) return gefunden(t[0].rawValue); } catch { }
        setTimeout(runde, 180);
      };
      runde();
    } catch (err) {
      status.textContent = err && err.name === 'NotAllowedError' ? 'Kamera nicht erlaubt. In den Browser-Einstellungen für diese Seite die Kamera freigeben.' : 'Kamera nicht verfügbar. Nummer unten eintippen.';
    }
  })();
}

// ---------- Einrichtung: 4 kurze Schritte ----------
const SCHEIBE = `<svg class="scheibe" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="99" fill="#0C6A33"/><circle cx="100" cy="100" r="93" fill="#128C45"/>
  <circle cx="100" cy="100" r="74" fill="none" stroke="#0C6A33" stroke-width="1.2"/>
  <text x="100" y="68" text-anchor="middle" fill="#fff" font-family="Big Shoulders Display" font-weight="900" font-size="44">10</text>
  <text x="100" y="160" text-anchor="middle" fill="#fff" font-family="Big Shoulders Display" font-weight="800" font-size="24" letter-spacing="3">KG</text>
  <circle cx="100" cy="100" r="29" fill="#AEB4BA"/><circle cx="100" cy="100" r="25" fill="#D3D7DB"/><circle cx="100" cy="100" r="14.5" fill="#F3F4F5"/></svg>`;
function startAnsicht() {
  const h = new URLSearchParams(location.hash.slice(1));
  const v = (k, d) => h.get(k) || d;
  const neu = { groesse: v('gr', ''), alter: v('alter', ''), startKg: v('kg', ''), zielKg: v('ziel', '100'), bonusKg: v('bonus', '97'),
    start: v('start', heute()), defizit: 500 };
  let schritt = 1;
  const kopf = n => `<div class="schritte">${[1, 2, 3, 4].map(i => `<i class="${i <= n ? 'an' : ''}"></i>`).join('')}</div><p class="schritt-nr">Schritt ${n} von 4</p>`;
  const weiter = (text = 'Weiter') => `<div class="start-knoepfe">${schritt > 1 ? '<button class="link" type="button" data-zurueck>Zurück</button>' : ''}<button class="knopf" type="submit">${text}</button></div>`;
  const zahlen = () => ({ groesse: zahlAus(neu.groesse), alter: zahlAus(neu.alter), startKg: zahlAus(neu.startKg), zielKg: zahlAus(neu.zielKg), bonusKg: zahlAus(neu.bonusKg) });

  function tempo(d) {
    const z = zahlen();
    const erh = R.grundumsatz(z.startKg, z.groesse, z.alter) * 1.2;
    const ziel = Math.max(Math.round(erh - d), R.MINDESTZIEL), echt = Math.round(erh) - ziel;
    const plan = planRechnen({ ...z, start: neu.start, pauseNachWoche: 10, pauseWochen: 2 }, echt);
    const urteil = d < 400 ? ['langsam', 'Geht auch, dauert nur länger.'] : d <= 600 ? ['gut', 'Schnell genug, die Kraft bleibt.'] : ['schnell', 'Zu schnell: kostet Muskeln und Kraft.'];
    return { ziel, kgWoche: echt * 7 / R.KCAL_JE_KG, datum: plan.ziel, urteil };
  }
  function tempoHtml() {
    const t = tempo(neu.defizit);
    return `<p class="urteil ${t.urteil[0]}">${t.urteil[1]}</p>
      <table class="rechnung">
        ${zeile2('Pro Woche', `≈ ${kg1(t.kgWoche)} kg`)}
        ${zeile2(`${kgG(zahlAus(neu.zielKg))} kg`, `etwa ${monat(t.datum)}`)}
        ${zeile2('Essen pro Tag', `≈ ${fmt(t.ziel)} kcal`, 'summe')}</table>
      <p class="klein leise" style="margin-top:8px">Plus Schritte und Gym. Vorerkrankungen oder Medikamente? Kurz mit dem Arzt absprechen.</p>`;
  }

  const kopfTempo = () => `<div class="tempo-zahl"><b>−${fmt(neu.defizit)}</b> kcal am Tag</div>
      <button type="button" class="empfohlen ${neu.defizit === 500 ? 'an' : ''}" data-empf>Empfohlen: 500</button>`;
  const tempoNeu = () => { document.getElementById('tempo-kopf').innerHTML = kopfTempo(); document.getElementById('tempo').innerHTML = tempoHtml(); };
  function zeigen() {
    const z = zahlen();
    let html = '';
    if (schritt === 1) html = `${SCHEIBE}<h1>Projekt 100 kg<br>Teil 2</h1><p class="unter">Eine Scheibe runter.</p>${kopf(1)}
      <h2 class="start-titel">Deine Daten</h2>
      <div class="zwei"><label>Größe (cm)<input name="groesse" inputmode="numeric" value="${esc(neu.groesse)}" required></label><label>Alter<input name="alter" inputmode="numeric" value="${esc(neu.alter)}" required></label></div>
      <div class="drei"><label>Gewicht heute<input name="startKg" inputmode="decimal" value="${esc(neu.startKg)}" required></label><label>Ziel (kg)<input name="zielKg" inputmode="decimal" value="${esc(neu.zielKg)}" required></label><label>Bonus (kg)<input name="bonusKg" inputmode="decimal" value="${esc(neu.bonusKg)}" required></label></div>
      <label>Start des Plans<input name="start" type="date" value="${esc(neu.start)}"></label>${weiter()}`;
    if (schritt === 2) html = `${kopf(2)}<h2 class="start-titel">Dein Tempo</h2>
      <p class="merksatz">1 kg Fett = 7.700 kcal</p>
      <div id="tempo-kopf">${kopfTempo()}</div>
      <input type="range" id="regler" min="250" max="750" step="50" value="${neu.defizit}" aria-label="Defizit pro Tag">
      <div class="skala"><span>langsam</span><span>schnell</span></div>
      <div id="tempo">${tempoHtml()}</div>${weiter()}`;
    if (schritt === 3) html = `${kopf(3)}<h2 class="start-titel">Wiegen</h2>
      <ul class="punkte"><li>Jeden Morgen</li><li>Nach der Toilette, vor dem Essen</li><li>Immer gleiche Waage, wenig an</li>
      <li>1 bis 2 kg Schwankung sind normal. Es zählt der Wochenschnitt.</li></ul>${weiter()}`;
    if (schritt === 4) html = `${kopf(4)}<h2 class="start-titel">Essen tracken</h2>
      <ul class="punkte"><li>Alles eintragen, auch Öl, Soßen und Getränke</li><li>Die ersten 2 Wochen mit Küchenwaage wiegen</li>
      <li><b>${fmt(2 * z.zielKg)} g Eiweiß</b> am Tag, rund ${fmt(Math.round(2 * z.zielKg / 4 / 5) * 5)} g pro Mahlzeit</li><li>Grob schätzen ist besser als weglassen</li></ul>
      <p class="klein leise" style="margin-top:14px">Als App aufs Handy: Chrome-Menü ⋮, „Zum Startbildschirm hinzufügen“.</p>${weiter('Los geht\'s')}`;
    app.innerHTML = `<div class="start">${PROBE ? '<p class="probe">Probelauf · echte Daten bleiben unberührt</p>' : ''}<form class="form" id="start-form">${html}</form></div>`;
    scrollTo(0, 0);
    const form = document.getElementById('start-form');
    form.addEventListener('input', e => {
      if (e.target.id === 'regler') { neu.defizit = +e.target.value; tempoNeu(); }
      else if (e.target.name) neu[e.target.name] = e.target.value;
    });
    form.addEventListener('click', e => {
      if (e.target.closest('[data-empf]')) { neu.defizit = 500; document.getElementById('regler').value = 500; tempoNeu(); }
      if (e.target.closest('[data-zurueck]')) { schritt--; zeigen(); }
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (schritt === 1) {
        const z = zahlen();
        if (Object.values(z).some(x => x == null)) return toast('Bitte alle Felder ausfüllen.');
        if (!(z.startKg > z.zielKg && z.zielKg >= z.bonusKg)) return toast('Gewicht, Ziel und Bonus prüfen.');
      }
      if (schritt < 4) { schritt++; return zeigen(); }
      const z = zahlen();
      Z.profil = { ...z, start: neu.start || heute(), defizit: neu.defizit, pauseNachWoche: 10, pauseWochen: 2, wasserZiel: 3000 };
      tagSchreiben(heute()).kg = z.startKg;
      speichern();
      history.replaceState(null, '', location.pathname);
      navigator.storage?.persist?.();
      zeichnen();
    });
  }
  zeigen();
}

// ---------- Start ----------
laden();
{
  const hp = new URLSearchParams(location.hash.slice(1));
  if (hp.has('demo') && !Z.profil) { Z = (await import('./demo.js')).demoDaten(); speichern(); }
  if (hp.has('ansicht') && Z.profil) ansicht = hp.get('ansicht');
}
if (!Z.profil) startAnsicht();
else {
  const a = R.abgleich(Z, heute());
  if (a.geaendert) { Z.abgleich = { offset: a.offset, datum: a.datum, gemessen: a.gemessen, formel: a.formel }; speichern(); setTimeout(() => toast('Wochenabgleich: Tagesziel angepasst'), 800); }
  zeichnen();
}
// Beim Zurueckkehren in die App auf den heutigen Tag springen
document.addEventListener('visibilitychange', () => { if (!document.hidden && Z.profil && !stapel.length && ansicht === 'tagebuch' && datum !== heute()) { datum = heute(); zeichnen(); } });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
