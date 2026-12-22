// Lebensmittel: lokale Suche im Bundeslebensmittelschluessel 4.0 (MRI, CC BY 4.0),
// Barcode und Markenprodukte ueber Open Food Facts (ODbL).
// Ein Lebensmittel hat immer die Form { q, n, k, p, c, f, z, b, t, por }, Werte je 100 g.

let bls = null;
export async function blsLaden(vorgabe) {
  if (bls) return bls;
  const roh = vorgabe || await (await fetch('daten/bls.json')).json();
  bls = roh.map(([code, n, k, p, f, c, z, b]) => {
    const le = { q: 'bls:' + code, n, k, p, c, f, z, b };
    le.t = einordnenBls(code, n, k);
    le.s = normal(n);
    le.s2 = kompakt(le.s);
    return le;
  });
  return bls;
}

export function kompakt(s) { return s.replace(/[\s,()\/-]+/g, ''); }
export function normal(s) {
  return s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
}

const FASTFOOD = /pizza|döner|doener|burger|pommes|currywurst|gyros|nuggets|hot ?dog|kebab|lahmacun|frittiert/i;

function einordnenBls(code, n, k) {
  const g = code[0];
  if (FASTFOOD.test(n)) return 'fastfood';
  if (g === 'P') return 'alkohol';
  if (g === 'S' || g === 'D') return 'suess';
  if (g === 'N' && k > 15) return 'getraenk';
  if (g === 'F' && /saft|nektar|smoothie/i.test(n)) return 'getraenk';
  return null;
}

// Haeufige Lebensmittel werden in der Suche nach oben geholt
const BELIEBT = ['apfel roh', 'banane roh', 'speisequark magerstufe', 'skyr', 'haferflocken', 'huehnerei', 'vollmilch',
  'reis', 'kartoffel', 'haehnchen brust', 'pute brust', 'lachs', 'thunfisch', 'roggenmischbrot', 'vollkornbrot',
  'broetchen', 'gouda', 'butter', 'olivenoel', 'joghurt', 'hartweizen', 'teigwaren', 'pilsner', 'tomate roh',
  'gurke roh', 'paprika', 'brokkoli', 'erdbeere roh', 'heidelbeere', 'rind hackfleisch', 'kaffee', 'nuss-nougat'];

export function suchen(text, max = 40) {
  if (!bls || !text.trim()) return [];
  const woerter = normal(text).split(/\s+/).filter(Boolean);
  const treffer = [];
  for (const le of bls) {
    if (!woerter.every(w => le.s.includes(w) || le.s2.includes(w))) continue;
    let punkte = 0;
    if (le.s.startsWith(woerter[0]) || le.s2.startsWith(woerter[0])) punkte += 30;
    if (new RegExp('(^|[ ,/(-])' + woerter[0]).test(le.s) || le.s2.startsWith(woerter[0])) punkte += 10;
    if (le.s2 === kompakt(woerter.join('')) || le.s2.startsWith(kompakt(woerter.join('')) + 'roh')) punkte += 25;
    if (/\broh\b|, roh/.test(le.s)) punkte += 4;
    if (BELIEBT.some(b => le.s.startsWith(b) || le.s2.startsWith(kompakt(b)))) punkte += 12;
    punkte -= le.n.length / 8;
    treffer.push([punkte, le]);
  }
  return treffer.sort((a, b) => b[0] - a[0]).slice(0, max).map(x => x[1]);
}

// ---------- Portionen ----------
// Typische Portionen nach Stichwort, erste passende Regel gilt. Gramm sind Richtwerte.
const PORTIONEN = [
  [/^huehnerei|^ei /, '1 Ei', 60], [/broetchen/, '1 Brötchen', 60], [/knaecke/, '1 Scheibe', 10],
  [/toast/, '1 Scheibe', 25], [/brot/, '1 Scheibe', 50], [/^apfel roh/, '1 Apfel', 150], [/^banane roh/, '1 Banane', 120],
  [/^birne roh/, '1 Birne', 160], [/^orange|^mandarine/, '1 Stück', 140], [/^kiwi/, '1 Kiwi', 75],
  [/skyr/, '1 Becher', 450], [/quark/, '1 Packung', 250], [/joghurt/, '1 Becher', 150],
  [/milch/, '1 Glas', 250], [/bier|pils|radler|weizen/, '0,5 l', 500], [/wein/, '1 Glas', 200], [/sekt/, '1 Glas', 100],
  [/kaffee|tee \(getraenk|tee, /, '1 Tasse', 200], [/saft|nektar|limonade|cola|schorle/, '1 Glas', 250],
  [/haferflocken|muesli|cornflakes/, '1 Portion', 60], [/reis.*gekocht|teigwaren.*gekocht|nudeln.*gekocht/, '1 Portion', 250],
  [/kartoffel.*(gekocht|gegart)/, '1 Portion', 250], [/kaese|gouda|emmentaler|edamer|butterkaese/, '1 Scheibe', 30],
  [/schinken|salami|wurst|aufschnitt|mortadella/, '1 Scheibe', 15], [/butter|margarine|streichfett/, '1 Portion', 10],
  [/oel\b|oel,|oel /, '1 EL', 10], [/haehnchen.*brust|pute.*brust/, '1 Filet', 150], [/steak|schnitzel/, '1 Stück', 180],
  [/lachs|forelle|kabeljau|seelachs/, '1 Filet', 125], [/thunfisch/, '1 Dose', 150], [/pizza/, '1 Pizza', 350],
  [/schokolade/, '1 Rippe', 12], [/keks|plaetzchen/, '1 Stück', 10], [/gummibaer|fruchtgummi/, '1 Handvoll', 25],
  [/chips/, '1 Handvoll', 25], [/nuss|nuesse|mandel/, '1 Handvoll', 25], [/tomate roh/, '1 Tomate', 80],
  [/gurke roh/, '1/2 Gurke', 200], [/paprika/, '1 Paprika', 150],
];
export function portionFuer(le) {
  if (le.por) return le.por;
  const s = le.s || normal(le.n);
  for (const [re, name, g] of PORTIONEN) if (re.test(s)) return { name, g };
  return null;
}

// ---------- Open Food Facts ----------
const OFF_FELDER = 'code,product_name,product_name_de,generic_name_de,brands,serving_size,serving_quantity,categories_tags,nutriments,quantity';

function ausOff(p, code) {
  const nu = p.nutriments || {};
  let k = nu['energy-kcal_100g'];
  if (k == null && nu['energy_100g'] != null) k = nu['energy_100g'] / 4.184;
  if (k == null) return null;
  const name = [p.product_name_de || p.product_name || p.generic_name_de || 'Unbekanntes Produkt', p.brands && p.brands.split(',')[0]]
    .filter(Boolean).join(' · ');
  const le = {
    q: 'off:' + (code || p.code), n: name, k: Math.round(k),
    p: +(nu.proteins_100g || 0), c: +(nu.carbohydrates_100g || 0), f: +(nu.fat_100g || 0),
    z: +(nu.sugars_100g || 0), b: +(nu.fiber_100g || 0),
  };
  const sq = parseFloat(p.serving_quantity);
  if (sq > 0) le.por = { name: '1 Portion' + (p.serving_size ? ` (${p.serving_size})` : ''), g: sq };
  le.t = einordnenOff(p.categories_tags || [], le);
  le.s = normal(le.n);
  le.s2 = kompakt(le.s);
  return le;
}

function einordnenOff(kat, le) {
  const hat = re => kat.some(c => re.test(c));
  if (FASTFOOD.test(le.n)) return 'fastfood';
  const alkoholfrei = /alkoholfrei|alcohol.?free|0[,.]0 ?%/i.test(le.n) || hat(/non-alcoholic|alcohol-free/);
  if (!alkoholfrei && hat(/^en:(alcoholic-beverages|beers|wines|spirits|ciders|liqueurs)$/)) return 'alkohol';
  if (alkoholfrei && le.k > 15) return 'getraenk';
  if (hat(/^en:(beverages|drinks|sodas|soft-drinks|juices|fruit-juices|nectars|sweetened-beverages|energy-drinks|iced-teas)$/) && !hat(/^en:(waters|unsweetened-beverages)$/) && le.k > 15) return 'getraenk';
  if (hat(/sweet-snacks|confectioner|chocolate|candies|biscuits|cakes|desserts|ice-creams|sweet-spreads|cookies/)) return 'suess';
  if (le.z >= 35 && !hat(/fruits|dried-fruits/)) return 'suess';
  return null;
}

export async function barcodeAbfragen(code) {
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${OFF_FELDER}`;
  const antw = await fetch(url);
  if (antw.status === 404) return null;
  if (!antw.ok) throw new Error('Open Food Facts antwortet nicht (' + antw.status + ')');
  const j = await antw.json();
  if (j.status !== 1 || !j.product) return null;
  return ausOff(j.product, code);
}

export async function onlineSuchen(text) {
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(text)}&search_simple=1&json=1&page_size=25&fields=${OFF_FELDER}&tagtype_0=countries&tag_contains_0=contains&tag_0=germany`;
  const antw = await fetch(url);
  if (!antw.ok) throw new Error('Open Food Facts antwortet nicht (' + antw.status + ')');
  const j = await antw.json();
  return (j.products || []).map(p => ausOff(p)).filter(Boolean);
}
