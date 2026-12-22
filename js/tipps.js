// Persoenliche Tipps ohne KI: feste Regeln, die auf die Eintraege reagieren.
// Jede Regel liefert hoechstens einen Tipp. Varianten wechseln je Tag, damit es nicht eintoenig wird.
import { tagSummen, tagesziel, plusTage, tempoProWoche, trendKg, prognose, istProtokolliert, e1rm, ausIso, tageZwischen } from './rechner.js';

const r = n => Math.round(n);
const tausend = n => r(n).toLocaleString('de-DE');
function variante(liste, datum, salz = 0) {
  const t = ausIso(datum); const tagNr = Math.floor((t - new Date(t.getFullYear(), 0, 0)) / 86400000);
  return liste[(tagNr + salz) % liste.length];
}

// Eiweissquellen fuer Vorschlaege: Name, Portion, Gramm Eiweiss je Portion, kcal je Portion
const EIWEISS = [
  ['Magerquark', '250 g', 30, 165], ['Skyr', '1 Becher (450 g)', 46, 290], ['Hähnchenbrust', '200 g', 46, 220],
  ['Thunfisch im eigenen Saft', '1 Dose (150 g)', 35, 160], ['Whey-Shake mit Wasser', '1 Messlöffel (30 g)', 24, 120],
  ['Harzer Käse', '100 g', 30, 120], ['Eier', '3 Stück', 20, 230], ['Hüttenkäse', '200 g', 24, 200],
  ['Putenbrust-Aufschnitt', '100 g', 21, 100], ['Linsen gekocht', '250 g', 22, 290],
];

const SUESS_TIPPS = [
  ['Heißhunger auf Süßes?', 'Iss zuerst etwas mit viel Eiweiß, zum Beispiel einen Becher Skyr mit Beeren. Danach ist der Hunger auf Süßes meist deutlich kleiner, und du hast trotzdem etwas Süßes gegessen.'],
  ['Süßes nach dem Essen statt allein', 'Süßes direkt nach einer richtigen Mahlzeit sättigt besser als als eigene Zwischenmahlzeit. Eine Rippe Schokolade nach dem Mittag ist ein anderer Fall als die halbe Tafel am Abend.'],
  ['Zehn Minuten Pause', 'Bei großem Appetit: ein großes Glas Wasser oder einen Tee, zehn Minuten warten, dann entscheiden. Heißhunger ist oft eine Welle, die nach ein paar Minuten abflaut.'],
  ['Nicht im Haus, nicht im Kopf', 'Was nicht im Schrank liegt, wird abends nicht gegessen. Kauf Süßes lieber einzeln, wenn du es wirklich willst, statt Vorrat anzulegen.'],
  ['Süß, aber mit Eiweiß', 'Proteinpudding, Magerquark mit Kakao und Süßstoff oder Skyr mit Honig stillen die Lust auf Süßes und zahlen gleichzeitig auf dein Eiweißziel ein.'],
  ['Portion vorher festlegen', 'Nimm dir eine feste Menge auf einen Teller und pack die Packung weg. Aus der Packung essen heißt fast immer: mehr als geplant.'],
];
const GETRAENK_TIPPS = [
  ['Kalorien aus dem Glas', 'Getränke machen kaum satt. Saft, Limo und Schorle mit Zucker gegen Zero-Varianten, Wasser mit Zitrone oder Tee zu tauschen ist die einfachste Ersparnis überhaupt.'],
  ['Schorle richtig mischen', 'Saftschorle eins zu drei statt eins zu eins halbiert die Kalorien, und es schmeckt nach zwei Tagen genauso gut.'],
];
const ALKOHOL_TIPPS = [
  ['Bier zählt mit', 'Ein halber Liter Bier hat rund 200 kcal, und Alkohol macht hungrig. Alkoholfreies Bier hat etwa die Hälfte, ein Radler mit Zero-Limo noch weniger.'],
  ['Plan für den Abend', 'Wenn ein Abend mit Bier ansteht: tagsüber Eiweiß und Gemüse, wenig Fett, und vorher festlegen, wie viele es werden. Danach keine Pommes, ein Glas Wasser je Bier.'],
  ['Alkohol und Muskeln', 'Viel Alkohol verschlechtert Schlaf und Regeneration. Für die Gains ist ein Bier kein Problem, fünf an einem Abend schon eher.'],
];
const FASTFOOD_TIPPS = [
  ['Unterwegs essen geht auch', 'Beim Döner lieber Dürüm mit viel Salat und Joghurtsoße statt extra Käse, bei Pizza dünner Boden mit Schinken oder Thunfisch, beim Burger ohne extra Soße, Pommes teilen.'],
  ['Einplanen statt bereuen', 'Steht abends Pizza an, mittags leicht und eiweißreich essen. Der Tag kann dann trotzdem im Ziel liegen.'],
];
const ABEND_TIPPS = [
  ['Abends viel Hunger?', 'Wer morgens und mittags wenig isst, holt es abends nach. Ein eiweißreiches Frühstück mit 40 bis 50 g Eiweiß macht den ganzen Tag ruhiger.'],
  ['Abendhunger planen', 'Lass dir 300 bis 400 kcal für den Abend übrig, zum Beispiel für Quark oder einen Snack vor dem Fernseher. Dann ist der Abend kein Kampf.'],
];
const SCHRITT_TIPPS = [
  ['Zehn Minuten nach dem Essen', 'Ein kurzer Spaziergang nach dem Mittag oder Abendessen bringt rund 1.000 Schritte, bei dir etwa 40 kcal, und tut der Verdauung gut.'],
  ['Schritte nebenbei', 'Telefonate im Gehen, Treppe statt Aufzug, einmal um den Block nach der Arbeit. Jede 1.000 Schritte sind bei dir etwa 40 kcal, ohne das Training zu stören.'],
];

// Tipp des Tages: allgemeine Sammlung, laeuft im Kreis
export const TAGESTIPPS = [
  ['Eiweiß zuerst', 'Fang jede Mahlzeit mit der Eiweißquelle an. Sie sättigt am stärksten, und du erreichst dein Ziel nebenbei.'],
  ['Volumen essen', 'Gemüse, Salat, Beeren, Suppen: viel Teller für wenig Kalorien. Eine Handvoll Gemüse zusätzlich zu jeder warmen Mahlzeit macht satt, ohne das Ziel zu sprengen.'],
  ['Öl wiegen', 'Ein Esslöffel Öl hat rund 90 kcal. Beim Braten nach Gefühl werden es schnell drei. Einmal abwiegen lohnt sich.'],
  ['Soßen und Dressings', 'Fertigdressing und Soßen sind oft die versteckten 200 kcal am Tag. Joghurt-Dressing oder Senf sind gute Tauschpartner.'],
  ['Waage, nicht Spiegel', 'Wieg dich jeden Morgen nach der Toilette, vor dem Essen. Einzelwerte schwanken um 1 bis 2 kg, zählen tut der Wochenschnitt.'],
  ['Schwer bleiben', 'An der Stange gilt: Gewicht halten, lieber einen Satz weniger als ein paar Kilo weniger. Das Gewicht ist das Signal an den Körper, die Muskeln zu behalten.'],
  ['Kraft im Defizit', 'Kraft hält sich im Defizit gut, Muskelaufbau ist schwieriger. Wenn die Bank mal stagniert, ist das normal und kein Rückschritt.'],
  ['Schlaf ist Training', 'In einer Studie ging mit 5,5 statt 8,5 Stunden Schlaf mehr Muskel und weniger Fett verloren. Sieben bis acht Stunden sind Teil des Plans.'],
  ['Kohlenhydrate ums Training', 'Leg einen Teil der Kohlenhydrate vor das Training, zum Beispiel Reis, Brot oder eine Banane. Das Gewicht auf der Stange dankt es dir.'],
  ['Wie gestern', 'Die meisten Tage ähneln sich. Wer immer gleich frühstückt, trägt in drei Sekunden ein. Nutze die Liste „Zuletzt“.'],
  ['Wochenende zählt mit', 'Zwei lockere Tage können das Defizit von fünf Tagen auffressen. Plan das Wochenende vorher, statt montags zu rechnen.'],
  ['Kein Essen verbieten', 'Verbote machen Heißhunger. Alles darf rein, wenn es eingetragen wird. Die Menge entscheidet.'],
  ['Hunger ist normal', 'Leichter Hunger vor dem Essen ist im Defizit normal und kein Zeichen, dass etwas falsch läuft. Starker Hunger den ganzen Tag ist ein Zeichen für zu wenig Eiweiß oder zu wenig Volumen.'],
  ['Trinken', 'Durst wird oft mit Hunger verwechselt. Zwei bis drei Liter am Tag, vor jeder Mahlzeit ein Glas.'],
  ['Kreatin', 'Falls du Kreatin nimmst: weiternehmen. Es hilft der Kraft auch in der Diät. Das Wasser, das es bindet, ist kein Fett.'],
  ['Restaurant-Regel', 'Im Restaurant: Eiweiß und Gemüse bestellen, Beilage nach Hunger, Soße extra. Und einfach grob schätzen und eintragen, das ist besser als nichts.'],
  ['Langsam essen', 'Das Sättigungsgefühl kommt nach etwa 20 Minuten. Wer langsamer isst, isst meistens weniger, ohne es zu merken.'],
  ['Ein schlechter Tag', 'Ein Tag über dem Ziel macht kein Fett, er verschiebt den Plan um ein, zwei Tage. Am nächsten Tag ganz normal weiter, nicht hungern.'],
  ['Diätpause', 'Nach Woche 10 kommen zwei Wochen auf Erhaltung. Das ist kein Aufgeben, das gehört zum Plan und macht die zweite Hälfte leichter.'],
  ['Brot clever', 'Vollkornbrot mit Magerquark oder Hähnchenaufschnitt statt Butter und Salami spart rund 100 kcal pro Scheibe und bringt Eiweiß.'],
  ['Kaffee', 'Schwarz oder mit Milch ist kein Problem. Sirup, Sahne und große Latte-Varianten summieren sich auf 200 kcal und mehr.'],
  ['Mittagspause', 'Wenn das Training mittags ist: danach eine richtige Mahlzeit mit 40 bis 50 g Eiweiß. Der Snack aus dem Automaten zählt meist mehr als er sättigt.'],
  ['Wiegen statt schätzen', 'Eine Küchenwaage ist das wichtigste Werkzeug. Zwei Wochen wiegen schult das Auge, danach geht vieles nach Gefühl.'],
  ['Geduld mit der Waage', 'Nach Salz, viel Kohlenhydraten oder einem harten Training kann die Waage für zwei, drei Tage höher stehen. Das ist Wasser.'],
  ['Kleine Teller', 'Ein kleinerer Teller sieht voller aus. Klingt banal, wirkt aber.'],
  ['Snacks mit Plan', 'Gute Snacks fürs Büro: Skyr, Harzer Käse, Beef Jerky, Äpfel, Gurke, Proteinriegel. Lieber mitnehmen als am Automaten entscheiden.'],
  ['Nicht zu schnell', 'Mehr als 1 kg pro Woche ist kein Erfolg, sondern ein Warnzeichen. Was zu schnell runtergeht, kostet Muskeln und Kraft.'],
  ['Eiweiß verteilen', 'Drei bis vier Mahlzeiten mit je 40 bis 50 g Eiweiß nutzen die Muskeln besser als alles auf einmal am Abend.'],
  ['Uhr-Kalorien', 'Sportuhren schätzen den Verbrauch oft zu hoch. Die App rechnet Schritte und Gym bewusst vorsichtig. Iss nicht zusätzlich zurück, was die Uhr anzeigt.'],
  ['Kein Maxtest jede Woche', 'Im Defizit bringen ständige Maximalversuche wenig. Schwere Sätze mit 3 bis 6 Wiederholungen reichen. Wenn du ausgelaugt bist, streich zuerst Sätze, nicht Gewicht.'],
  ['Gehen statt Cardio-Marathon', 'Viel hartes Cardio frisst die Erholung, die die Bank braucht. Gehen ist ideal: kostet Kalorien, aber kaum Regeneration.'],
  ['Bank etwas schwächer?', 'Ein, zwei Kilo weniger auf der Bank sind in der Diät meist weniger Glykogen und Wasser, kein Muskel. Nach der Diät ist das schnell wieder da.'],
  ['Ballaststoffe', 'Rund 30 g Ballaststoffe am Tag: Haferflocken, Vollkornbrot, Hülsenfrüchte, Gemüse. Sie sättigen lange und halten die Verdauung im Defizit in Gang.'],
  ['Die 100', 'Bei 110 kg sind 10 kg eine grüne Scheibe. Bei 0,5 kg pro Woche sind das gut 20 Wochen. Jede Woche im Plan ist ein Zwanzigstel davon.'],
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
    add('vorbereitung', 'hinweis', ['Noch Aufwärmphase', `Bis zum Start sind es noch ${rest} Tage. Bis dahin ist dein Ziel dein Erhaltungsbedarf: einfach normal essen und alles eintragen. So lernt die App, was du wirklich verbrauchst, und du lernst die App kennen.`]);
  }
  if (z.phase.name === 'pause') add('pause', 'hinweis', ['Diätpause', 'Diese zwei Wochen isst du auf Erhaltung. Das Gewicht bleibt ungefähr gleich, das ist so gewollt. Training ganz normal und schwer weiter.']);
  if (z.phase.name === 'erhaltung') add('erhaltung', 'lob', ['Ziel erreicht', `Du bist unter ${zustand.profil.bonusKg} kg. Ab jetzt ist das Ziel, das Gewicht zu halten. Die App rechnet nur noch mit Erhaltung.`]);

  // Süßes in einer Mahlzeit
  for (const m of ['f', 'm', 'a', 's']) {
    const sk = s.suess[m] || 0, mk = s.mahl[m] || 0;
    if (sk >= 300 || (sk >= 150 && sk / Math.max(mk, 1) >= 0.5)) {
      add('suess', 'hinweis', variante(SUESS_TIPPS, datum, m.charCodeAt(0)));
      break;
    }
  }
  if (!out.some(t => t.id === 'suess') && s.z >= 90) {
    add('zucker', 'hinweis', ['Viel Zucker heute', `Heute sind es schon ${r(s.z)} g Zucker. ${variante(SUESS_TIPPS, datum)[1]}`]);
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
    const vorschlaege = [0, 1, 2].map(i => EIWEISS[(st + i * 3) % EIWEISS.length]);
    const liste = vorschlaege.map(([n, por, g, k]) => `${n} (${por}): ${g} g Eiweiß, ${k} kcal`).join('; ');
    add('eiweiss', 'warnung', ['Eiweiß hängt hinterher', `Dir fehlen heute noch ${r(pFehlt)} g. Schnelle Quellen: ${liste}.`]);
  } else if (s.p >= z.eiweiss) {
    add('eiweiss-ok', 'lob', ['Eiweiß geschafft', `${r(s.p)} g Eiweiß heute. Damit sind die Muskeln im Defizit gut geschützt.`]);
  }

  // Über oder unter dem Ziel
  if (s.kcal > z.ziel + 250) {
    add('ueber', 'hinweis', ['Heute drüber, kein Drama', `Du liegst ${tausend(s.kcal - z.ziel)} kcal über dem Ziel. Das verschiebt den Plan um ein, zwei Tage. Morgen ganz normal weiter, nicht hungern und nichts nachholen.`]);
  }
  const gestern = plusTage(datum, -1);
  if (istHeute && istProtokolliert(zustand.tage[gestern])) {
    const gs = tagSummen(zustand.tage[gestern]), gz = tagesziel(zustand, gestern);
    if (gs.kcal < gz.ziel - 600) add('zu-wenig', 'warnung', ['Gestern zu wenig gegessen', `Gestern waren es ${tausend(gs.kcal)} kcal bei einem Ziel von ${tausend(gz.ziel)}. Deutlich unter dem Ziel kostet es Muskeln und Kraft, ohne schneller Fett zu verlieren. Heute bitte bis ans Ziel essen.`]);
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
    if (tag.schritte >= 10000) add('schritte-ok', 'lob', ['Starke Schritte', `${tausend(tag.schritte)} Schritte, das sind bei dir rund ${tausend(z.schritte)} kcal extra, die dein Tagesziel schon eingerechnet hat.`]);
  } else if (istHeute && stunde >= 19) {
    add('schritte-fehlen', 'hinweis', ['Schritte eintragen', 'Trag abends deine Schritte von der Uhr oder dem Handy ein. Dann stimmt dein Tagesziel.']);
  }

  // Wasser
  if (istHeute && stunde >= 17 && (tag.wasser || 0) < 1500) add('wasser', 'hinweis', ['Mehr trinken', `Erst ${((tag.wasser || 0) / 1000).toLocaleString('de-DE')} l heute. Durst fühlt sich oft wie Hunger an. Ein großes Glas jetzt, eins zum Abendessen.`]);

  // Ballaststoffe und Gemüse
  if (istHeute && stunde >= 18 && s.kcal > 1200 && s.b < 15) add('gemuese', 'hinweis', ['Mehr Gemüse', 'Heute war wenig Gemüse und Vollkorn dabei. Eine große Portion Gemüse oder Salat zum Abendessen macht satt und kostet kaum Kalorien.']);

  // Gewicht: fehlt, Tempo, Stillstand, Meilensteine
  const letzte3 = [0, 1, 2].some(i => zustand.tage[plusTage(datum, -i)]?.kg);
  if (istHeute && !letzte3) add('waage', 'hinweis', ['Waage vermisst dich', 'Seit drei Tagen kein Gewicht. Morgens nach der Toilette wiegen, der Wochenschnitt braucht die Werte.']);
  const tempo = tempoProWoche(zustand, datum);
  if (tempo && z.phase.name === 'defizit' && z.phase.woche >= 3) {
    if (tempo.prozent < -1) add('zu-schnell', 'warnung', ['Zu schnell', `Diese Woche ${tempo.kg.toFixed(1).replace('.', ',')} kg. Mehr als 1 % pro Woche kostet Muskeln. Iss die nächsten Tage rund 200 kcal mehr als das Ziel.`]);
  }
  const pg = prognose(zustand, datum, zustand.profil.zielKg);
  if (pg && pg.stillstand && z.phase.name === 'defizit' && z.phase.woche >= 4) {
    add('stillstand', 'hinweis', ['Die Waage steht', 'Seit rund drei Wochen bewegt sich der Schnitt kaum. Prüf zuerst die Klassiker: Öl beim Braten, Soßen, Getränke, Wochenende. Der Wochenabgleich senkt das Ziel automatisch, wenn es wirklich am Verbrauch liegt. Alternativ: 2.000 Schritte mehr am Tag.']);
  }
  const trend = trendKg(zustand, datum), trendVorher = trendKg(zustand, plusTage(datum, -1));
  for (const marke of [105, 102, 100, 99, 98, 97]) {
    if (trend < marke && trendVorher >= marke) {
      const text = marke === 100 ? 'Der Wochenschnitt ist unter 100 kg. Die grüne Scheibe ist runter. Glückwunsch, Papa.'
        : marke < 100 ? `Unter ${marke} kg im Schnitt. Das ist der Bonus.` : `Der Wochenschnitt ist unter ${marke} kg.`;
      add('meilenstein', 'lob', [marke === 100 ? 'Unter 100!' : `Unter ${marke} kg`, text]);
    }
  }

  // Bankdrücken
  const bank = (zustand.bank || []).slice().sort((a, b) => a.d.localeCompare(b.d));
  if (bank.length >= 3) {
    const [a, b, c] = bank.slice(-3).map(x => e1rm(x.kg, x.wdh));
    if (b < a && c < b) add('bank', 'warnung', ['Bank fällt', 'Dein Bank-Topsatz ist zweimal hintereinander gesunken. Iss die nächsten zwei Wochen rund 150 kcal mehr, vor allem Kohlenhydrate vor dem Training, und achte auf Schlaf.']);
  }
  const bankDieseWoche = bank.some(x => x.d > plusTage(datum, -7));
  let gymTage = 0;
  for (let i = 0; i < 7; i++) if (zustand.tage[plusTage(datum, -i)]?.gym) gymTage++;
  if (istHeute && gymTage >= 2 && !bankDieseWoche) add('bank-fehlt', 'hinweis', ['Kraft-Check', 'Trag diese Woche deinen schwersten Bank-Satz ein. So sehen wir früh, ob das Defizit an die Kraft geht.']);

  // Serie
  let serie = 0;
  for (let i = 1; i <= 7; i++) if (istProtokolliert(zustand.tage[plusTage(datum, -i)])) serie++;
  if (serie === 7) add('serie', 'lob', ['Sieben Tage am Stück', 'Eine ganze Woche eingetragen. Das ist die halbe Miete, der Rest ist Geduld.']);

  // Reihenfolge: Warnungen, Hinweise, Lob
  const rang = { warnung: 0, hinweis: 1, lob: 2 };
  return out.sort((a, b) => rang[a.art] - rang[b.art]);
}

export function tagestipp(datum) {
  const [titel, text] = variante(TAGESTIPPS, datum);
  return { id: 'tagestipp', art: 'tipp', titel, text };
}
