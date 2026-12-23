// Persoenliche Tipps ohne KI: feste Regeln, die auf die Eintraege reagieren.
// Jede Regel liefert hoechstens einen Tipp. Varianten wechseln je Tag, damit es nicht eintoenig wird.
// Gezeigt werden sie als Pop-up nach dem Eintragen (popupTipp), hoechstens zwei am Tag.
import { tagSummen, tagesziel, plusTage, tempoProWoche, trendKg, prognose, istProtokolliert, e1rm, ausIso, tageZwischen } from './rechner.js';

const r = n => Math.round(n);
const tausend = n => r(n).toLocaleString('de-DE');
function variante(liste, datum, salz = 0) {
  const t = ausIso(datum); const tagNr = Math.floor((t - new Date(t.getFullYear(), 0, 0)) / 86400000);
  return liste[(tagNr + salz) % liste.length];
}

// Eiweissquellen fuer Vorschlaege: Name, Portion, Gramm Eiweiss je Portion
const EIWEISS = [
  ['Magerquark', '250 g', 30], ['Skyr', '450 g', 46], ['Hähnchenbrust', '200 g', 46],
  ['Thunfisch', '1 Dose', 35], ['Whey-Shake', '30 g', 24], ['Harzer Käse', '100 g', 30],
  ['Eier', '3 Stück', 20], ['Hüttenkäse', '200 g', 24], ['Putenbrust', '100 g', 21], ['Linsen', '250 g', 22],
];

const SUESS_TIPPS = [
  ['Lust auf Süßes?', 'Erst etwas Eiweiß, zum Beispiel Skyr mit Beeren. Danach ist der Heißhunger meist weg.'],
  ['Süßes als Nachtisch', 'Direkt nach einer Mahlzeit macht Süßes satter als allein zwischendurch.'],
  ['Zehn Minuten warten', 'Ein Glas Wasser, zehn Minuten Pause. Heißhunger kommt in Wellen.'],
  ['Nicht auf Vorrat', 'Was nicht im Schrank liegt, wird abends nicht gegessen.'],
  ['Süß mit Eiweiß', 'Proteinpudding oder Quark mit Kakao stillt die Lust und bringt Eiweiß.'],
  ['Erst auf den Teller', 'Portion abnehmen, Packung wegräumen. Aus der Packung wird es immer mehr.'],
];
const GETRAENK_TIPPS = [
  ['Kalorien im Glas', 'Getränke machen nicht satt. Zero, Wasser oder Tee sparen am leichtesten.'],
  ['Schorle 1 : 3', 'Ein Teil Saft, drei Teile Wasser halbiert die Kalorien.'],
];
const ALKOHOL_TIPPS = [
  ['Bier zählt mit', 'Ein halber Liter hat rund 200 kcal. Alkoholfreies etwa die Hälfte.'],
  ['Bierabend planen', 'Tagsüber Eiweiß und Gemüse, Anzahl vorher festlegen, zu jedem Bier ein Wasser.'],
  ['Alkohol und Kraft', 'Viel Alkohol kostet Schlaf und Erholung. Ein Bier ist kein Problem, fünf schon.'],
];
const FASTFOOD_TIPPS = [
  ['Unterwegs clever', 'Dürüm mit viel Salat, Pizza mit Schinken, Burger ohne extra Soße.'],
  ['Einplanen statt bereuen', 'Abends Pizza? Dann mittags leicht und mit viel Eiweiß.'],
];
const ABEND_TIPPS = [
  ['Abends viel Hunger?', 'Ein Frühstück mit 40 bis 50 g Eiweiß macht den ganzen Tag ruhiger.'],
  ['Abend einplanen', 'Lass dir 300 bis 400 kcal für den Abend übrig.'],
];
const SCHRITT_TIPPS = [
  ['Kurz raus', 'Zehn Minuten gehen nach dem Essen: rund 1.000 Schritte, etwa 40 kcal.'],
  ['Schritte nebenbei', 'Telefonieren im Gehen, Treppe statt Aufzug. 1.000 Schritte sind etwa 40 kcal.'],
];

// Allgemeine Tipps, laufen im Kreis
export const TAGESTIPPS = [
  ['Eiweiß zuerst', 'Fang jede Mahlzeit mit dem Eiweiß an. Das sättigt am meisten.'],
  ['Volumen essen', 'Gemüse, Salat, Suppe: viel auf dem Teller, wenig Kalorien.'],
  ['Öl wiegen', 'Ein Esslöffel Öl hat 90 kcal. Nach Gefühl werden es schnell drei.'],
  ['Soßen', 'Fertigsoßen und Dressings sind oft 200 versteckte kcal. Senf oder Joghurt gehen auch.'],
  ['Morgens wiegen', 'Nach der Toilette, vor dem Essen. Es zählt der Wochenschnitt.'],
  ['Schwer bleiben', 'Lieber einen Satz streichen als Gewicht von der Stange nehmen.'],
  ['Kraft im Defizit', 'Kraft hält sich gut. Stagniert die Bank mal, ist das normal.'],
  ['Schlaf', '7 bis 8 Stunden. Wenig Schlaf kostet Muskeln statt Fett.'],
  ['Kohlenhydrate ums Training', 'Reis, Brot oder Banane vor dem Training. Das merkst du an der Stange.'],
  ['Wie gestern', 'Immer das gleiche Frühstück? Unter „Zuletzt“ ist es in drei Sekunden eingetragen.'],
  ['Wochenende', 'Zwei lockere Tage fressen das Defizit von fünf. Vorher planen.'],
  ['Nichts verbieten', 'Alles darf rein, wenn es eingetragen wird. Die Menge entscheidet.'],
  ['Hunger ist normal', 'Leichter Hunger gehört dazu. Ständig Hunger heißt: mehr Eiweiß und Gemüse.'],
  ['Trinken', 'Durst fühlt sich oft wie Hunger an. Vor jeder Mahlzeit ein Glas.'],
  ['Kreatin', 'Falls du es nimmst: weiter. Das Wasser, das es bindet, ist kein Fett.'],
  ['Restaurant', 'Eiweiß und Gemüse bestellen, Soße extra. Grob schätzen und eintragen.'],
  ['Langsam essen', 'Satt fühlt man sich erst nach 20 Minuten.'],
  ['Wenn es mal mehr wird', 'Ein Tag drüber macht kein Fett. Am nächsten Tag normal weiter, nicht hungern.'],
  ['Diätpause', 'Nach Woche 10 zwei Wochen auf Erhaltung. Das gehört zum Plan.'],
  ['Brot clever', 'Magerquark oder Putenbrust statt Butter und Salami: 100 kcal weniger pro Scheibe.'],
  ['Kaffee', 'Schwarz oder mit Milch passt. Sirup und Sahne kosten schnell 200 kcal.'],
  ['Nach dem Training', 'Danach eine richtige Mahlzeit mit 40 bis 50 g Eiweiß.'],
  ['Küchenwaage', 'Zwei Wochen wiegen schult das Auge. Danach geht vieles nach Gefühl.'],
  ['Waage höher?', 'Nach Salz oder viel Kohlenhydraten ist das Wasser, kein Fett.'],
  ['Kleine Teller', 'Ein kleinerer Teller sieht voller aus. Wirkt wirklich.'],
  ['Snacks mitnehmen', 'Skyr, Harzer, Jerky, Apfel. Besser als der Automat.'],
  ['Nicht zu schnell', 'Mehr als 1 kg pro Woche kostet Muskeln.'],
  ['Eiweiß verteilen', 'Drei bis vier Mahlzeiten mit je 40 bis 50 g Eiweiß.'],
  ['Uhr-Kalorien', 'Nicht zurückessen, was die Uhr anzeigt. Die App rechnet schon vorsichtig.'],
  ['Kein Maxtest', 'Im Defizit reichen schwere Sätze mit 3 bis 6 Wiederholungen.'],
  ['Gehen statt Cardio', 'Gehen kostet Kalorien, aber kaum Erholung für die Bank.'],
  ['Bank etwas schwächer?', 'Ein, zwei Kilo weniger sind in der Diät meist Wasser, kein Muskel.'],
  ['Ballaststoffe', 'Haferflocken, Vollkorn, Linsen, Gemüse: halten lange satt.'],
  ['Die 100', '10 kg sind eine grüne Scheibe. Jede Woche im Plan ist ein Stück davon.'],
];

// ---------- Regeln ----------
// ctx: { zustand, datum, stunde, istHeute }
export function tippsFuer(ctx) {
  const { zustand, datum, stunde, istHeute } = ctx;
  const tag = zustand.tage[datum] || {};
  const s = tagSummen(tag);
  const z = tagesziel(zustand, datum);
  const out = [];
  const add = (id, art, [titel, text]) => out.push({ id, art, titel, text });

  // Phase
  if (z.phase.name === 'vorbereitung') {
    const rest = tageZwischen(datum, zustand.profil.start);
    add('vorbereitung', 'hinweis', ['Noch Aufwärmphase', `Noch ${rest} Tage bis zum Start. Bis dahin normal essen und eintragen.`]);
  }
  if (z.phase.name === 'pause') add('pause', 'hinweis', ['Diätpause', 'Zwei Wochen auf Erhaltung. Gewicht bleibt, Training schwer weiter.']);
  if (z.phase.name === 'erhaltung') add('erhaltung', 'lob', ['Ziel erreicht', `Unter ${zustand.profil.bonusKg} kg. Ab jetzt nur noch halten.`]);

  // Süßes in einer Mahlzeit
  for (const m of ['f', 'm', 'a', 's']) {
    const sk = s.suess[m] || 0, mk = s.mahl[m] || 0;
    if (sk >= 300 || (sk >= 150 && sk / Math.max(mk, 1) >= 0.5)) {
      add('suess', 'hinweis', variante(SUESS_TIPPS, datum, m.charCodeAt(0)));
      break;
    }
  }
  if (!out.some(t => t.id === 'suess') && s.z >= 90) {
    add('zucker', 'hinweis', ['Viel Zucker heute', `${r(s.z)} g bisher. ${variante(SUESS_TIPPS, datum)[1]}`]);
  }

  // Getränke und Alkohol
  if (s.alkohol >= 150) add('alkohol', 'hinweis', variante(ALKOHOL_TIPPS, datum));
  else if (s.getraenk >= 200) add('getraenk', 'hinweis', variante(GETRAENK_TIPPS, datum));

  // Fast Food
  if (s.fastfood.length) add('fastfood', 'hinweis', variante(FASTFOOD_TIPPS, datum));

  // Eiweiß
  const pFehlt = z.eiweiss - s.p;
  if (istHeute && stunde >= 14 && s.p < z.eiweiss * 0.5 && s.kcal > 300) {
    const st = ausIso(datum).getDate() % EIWEISS.length;
    const liste = [0, 1, 2].map(i => EIWEISS[(st + i * 3) % EIWEISS.length]).map(([n, por, g]) => `${n} ${por} (${g} g)`).join(', ');
    add('eiweiss', 'warnung', ['Eiweiß hängt hinterher', `Noch ${r(pFehlt)} g offen. Schnell: ${liste}.`]);
  } else if (s.p >= z.eiweiss) {
    add('eiweiss-ok', 'lob', ['Eiweiß geschafft', `${r(s.p)} g heute. Die Muskeln sind geschützt.`]);
  }

  // Über oder unter dem Ziel
  if (s.kcal > z.ziel + 250) {
    add('ueber', 'hinweis', ['Heute drüber, kein Drama', `${tausend(s.kcal - z.ziel)} kcal über dem Ziel. Morgen normal weiter, nichts nachholen.`]);
  }
  const gestern = plusTage(datum, -1);
  if (istHeute && istProtokolliert(zustand.tage[gestern])) {
    const gs = tagSummen(zustand.tage[gestern]), gz = tagesziel(zustand, gestern);
    if (gs.kcal < gz.ziel - 600) add('zu-wenig', 'warnung', ['Gestern zu wenig', `Nur ${tausend(gs.kcal)} von ${tausend(gz.ziel)} kcal. Das kostet Muskeln. Heute bis ans Ziel essen.`]);
  }

  // Abends lastig: an 3 der letzten 5 Tage mehr als 45 % nach 18 Uhr
  let abendlastig = 0;
  for (let i = 1; i <= 5; i++) {
    const t = zustand.tage[plusTage(datum, -i)];
    if (istProtokolliert(t)) { const ts = tagSummen(t); if (ts.spaet / ts.kcal > 0.45) abendlastig++; }
  }
  if (abendlastig >= 3) add('abends', 'hinweis', variante(ABEND_TIPPS, datum));

  // Schritte
  if (tag.schritte != null) {
    if (tag.schritte < 5000 && (!istHeute || stunde >= 17)) add('schritte', 'hinweis', variante(SCHRITT_TIPPS, datum));
    if (tag.schritte >= 10000) add('schritte-ok', 'lob', ['Starke Schritte', `${tausend(tag.schritte)} Schritte, rund ${tausend(z.schritte)} kcal mehr im Ziel.`]);
  } else if (istHeute && stunde >= 19) {
    add('schritte-fehlen', 'hinweis', ['Schritte eintragen', 'Dann stimmt dein Tagesziel.']);
  }

  // Wasser
  if (istHeute && stunde >= 17 && (tag.wasser || 0) < 1500) add('wasser', 'hinweis', ['Mehr trinken', `Erst ${((tag.wasser || 0) / 1000).toLocaleString('de-DE')} l heute. Ein großes Glas jetzt.`]);

  // Ballaststoffe und Gemüse
  if (istHeute && stunde >= 18 && s.kcal > 1200 && s.b < 15) add('gemuese', 'hinweis', ['Mehr Gemüse', 'Heute war wenig dabei. Eine große Portion zum Abendessen.']);

  // Gewicht: fehlt, Tempo, Stillstand, Meilensteine
  const letzte3 = [0, 1, 2].some(i => zustand.tage[plusTage(datum, -i)]?.kg);
  if (istHeute && !letzte3) add('waage', 'hinweis', ['Waage vermisst dich', 'Drei Tage kein Gewicht. Morgen früh wiegen.']);
  const tempo = tempoProWoche(zustand, datum);
  if (tempo && z.phase.name === 'defizit' && z.phase.woche >= 3) {
    if (tempo.prozent < -1) add('zu-schnell', 'warnung', ['Zu schnell', `${tempo.kg.toFixed(1).replace('.', ',')} kg diese Woche. Iss ein paar Tage 200 kcal mehr.`]);
  }
  const pg = prognose(zustand, datum, zustand.profil.zielKg);
  if (pg && pg.stillstand && z.phase.name === 'defizit' && z.phase.woche >= 4) {
    add('stillstand', 'hinweis', ['Die Waage steht', 'Prüf Öl, Soßen, Getränke und Wochenende. Oder 2.000 Schritte mehr am Tag.']);
  }
  const trend = trendKg(zustand, datum), trendVorher = trendKg(zustand, plusTage(datum, -1));
  for (const marke of [105, 102, 100, 99, 98, 97]) {
    if (trend < marke && trendVorher >= marke) {
      const text = marke === 100 ? 'Die grüne Scheibe ist runter. Glückwunsch, Papa.' : marke < 100 ? 'Das ist der Bonus.' : 'Weiter so.';
      add('meilenstein', 'lob', [marke === 100 ? 'Unter 100!' : `Unter ${marke} kg`, text]);
    }
  }

  // Bankdrücken
  const bank = (zustand.bank || []).slice().sort((a, b) => a.d.localeCompare(b.d));
  if (bank.length >= 3) {
    const [a, b, c] = bank.slice(-3).map(x => e1rm(x.kg, x.wdh));
    if (b < a && c < b) add('bank', 'warnung', ['Bank fällt', 'Zweimal in Folge schwächer. Zwei Wochen 150 kcal mehr, vor allem vor dem Training.']);
  }
  const bankDieseWoche = bank.some(x => x.d > plusTage(datum, -7));
  let gymTage = 0;
  for (let i = 0; i < 7; i++) if (zustand.tage[plusTage(datum, -i)]?.gym) gymTage++;
  if (istHeute && gymTage >= 2 && !bankDieseWoche) add('bank-fehlt', 'hinweis', ['Kraft-Check', 'Trag unter Fortschritt deinen schwersten Bank-Satz der Woche ein.']);

  // Serie
  let serie = 0;
  for (let i = 1; i <= 7; i++) if (istProtokolliert(zustand.tage[plusTage(datum, -i)])) serie++;
  if (serie === 7) add('serie', 'lob', ['7 Tage am Stück', 'Eine Woche komplett eingetragen. Stark.']);

  // Reihenfolge: Warnungen, Hinweise, Lob
  const rang = { warnung: 0, hinweis: 1, lob: 2 };
  return out.sort((a, b) => rang[a.art] - rang[b.art]);
}

export function tagestipp(datum) {
  const [titel, text] = variante(TAGESTIPPS, datum);
  return { id: 'tagestipp', art: 'tipp', titel, text };
}

// ---------- Pop-up nach dem Eintragen ----------
// Erstes Pop-up des Tages: wichtigster persoenlicher Tipp, sonst ein allgemeiner.
// Zweites Pop-up nur, wenn das Gegessene etwas ausloest (Suesses, Bier, drueber ...) oder bei einer Warnung.
const REAKTIV = new Set(['suess', 'zucker', 'alkohol', 'getraenk', 'fastfood', 'ueber']);
const NIE_POPUP = new Set(['vorbereitung', 'pause', 'erhaltung', 'eiweiss-ok', 'schritte-ok']);
export const POPUPS_PRO_TAG = 2;
export function popupTipp(ctx, gezeigt = []) {
  if (gezeigt.length >= POPUPS_PRO_TAG) return null;
  const rang = t => t.id === 'meilenstein' ? 0 : t.art === 'warnung' ? 1 : REAKTIV.has(t.id) ? 2 : t.art === 'hinweis' ? 3 : 4;
  const kandidaten = tippsFuer(ctx).filter(t => !NIE_POPUP.has(t.id) && !gezeigt.includes(t.id)).sort((a, b) => rang(a) - rang(b));
  if (!gezeigt.length) return kandidaten[0] || tagestipp(ctx.datum);
  return kandidaten.find(t => rang(t) <= 2) || null;
}
