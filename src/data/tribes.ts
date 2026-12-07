import type { Polity } from '../lib/borders';

// The tribal allotments of Israel (Joshua 13–19), drawn as a set of shared corner points so that
// neighbouring tribes meet exactly. The lines follow the usual reconstructions in Bible atlases:
// several of the towns named in Joshua are of uncertain location, so every border is approximate.
// Points whose name starts with "~" lie in water (the Mediterranean, the Dead Sea, the Sea of
// Galilee); a border between two such points is not drawn.

const V: Record<string, [number, number]> = {
  // Mediterranean, just offshore
  '~elarish': [33.74, 31.17],
  '~gaza': [34.36, 31.53],
  '~jabneel': [34.62, 31.9],
  '~yarkon': [34.72, 32.1],
  '~kanah': [34.78, 32.22],
  '~dor': [34.86, 32.71],
  '~acco': [35.0, 32.94],
  '~sidon': [35.3, 33.58],
  // Dead Sea and Sea of Galilee
  '~jordan-mouth': [35.555, 31.765],
  '~arnon-mouth': [35.555, 31.45],
  '~deadsea-south': [35.42, 31.08],
  '~galilee-south': [35.575, 32.715],
  '~galilee-north': [35.615, 32.885],
  // The Jordan
  'jordan-jericho': [35.545, 31.93],
  'jordan-adam': [35.555, 32.12],
  'jordan-bethshan': [35.565, 32.47],
  'jordan-yarmuk': [35.57, 32.66],
  huleh: [35.615, 33.08],
  // Judah, Benjamin, Dan
  jerusalem: [35.225, 31.763],
  'kiriath-jearim': [35.1, 31.8],
  'beth-shemesh': [34.98, 31.75],
  ekron: [34.85, 31.78],
  bethel: [35.222, 31.93],
  'beth-horon': [35.12, 31.88],
  gezer: [34.92, 31.86],
  // Judah's southern border
  akrabbim: [35.24, 30.88],
  zin: [34.86, 30.74],
  kadesh: [34.42, 30.65],
  azmon: [34.15, 30.82],
  // Simeon, inside Judah
  'sim-nw': [34.52, 31.38],
  'sim-ne': [34.96, 31.42],
  'sim-e': [35.1, 31.22],
  'sim-se': [34.98, 30.98],
  'sim-sw': [34.55, 31.06],
  // Ephraim and Manasseh
  tappuah: [35.24, 32.15],
  'brook-kanah': [34.98, 32.17],
  gilboa: [35.38, 32.47],
  megiddo: [35.18, 32.585],
  jokneam: [35.105, 32.665],
  carmel: [35.0, 32.71],
  // Galilee
  chesulloth: [35.33, 32.67],
  tabor: [35.39, 32.687],
  hannathon: [35.22, 32.86],
  'zeb-ne': [35.43, 32.8],
  'asher-naph': [35.31, 33.03],
  'naph-nw': [35.44, 33.42],
  'asher-ne': [35.5, 33.56],
  // Dan in the north (Laish)
  'dan-sw': [35.585, 33.17],
  'dan-se': [35.78, 33.17],
  'dan-ne': [35.8, 33.35],
  'dan-nw': [35.6, 33.38],
  // East of the Jordan
  'heshbon-e': [36.05, 31.82],
  'arnon-e': [36.05, 31.47],
  'gad-e': [36.15, 32.02],
  'gad-valley': [35.66, 32.62],
  mahanaim: [35.69, 32.24],
  'jabbok-e': [36.15, 32.25],
  'bashan-se': [36.5, 32.4],
  'bashan-e': [36.62, 32.85],
  'bashan-ne': [36.35, 33.25],
  hermon: [35.95, 33.38],
};

interface TribeDef {
  key: string;
  name: string;
  color: string;
  ring: string[];
  anchor: [number, number];
  radius: number;
  note: string;
}

const DEFS: TribeDef[] = [
  {
    key: 'judah', name: 'Judah', color: '#c9483c', anchor: [35.02, 31.6], radius: 0.3,
    ring: ['~jordan-mouth', 'jerusalem', 'kiriath-jearim', 'beth-shemesh', 'ekron', '~jabneel', '~gaza', '~elarish', 'azmon', 'kadesh', 'zin', 'akrabbim', '~deadsea-south'],
    note: 'From the Dead Sea to the Mediterranean, and south to Kadesh-barnea and the Brook of Egypt (Joshua 15).',
  },
  {
    key: 'simeon', name: 'Simeon', color: '#d6a73a', anchor: [34.8, 31.2], radius: 0.16,
    ring: ['sim-nw', 'sim-ne', 'sim-e', 'sim-se', 'sim-sw'],
    note: 'Towns around Beersheba, within the territory of Judah (Joshua 19:1–9).',
  },
  {
    key: 'benjamin', name: 'Benjamin', color: '#6c62c6', anchor: [35.33, 31.85], radius: 0.07,
    ring: ['~jordan-mouth', 'jordan-jericho', 'bethel', 'beth-horon', 'kiriath-jearim', 'jerusalem'],
    note: 'Between Judah and Ephraim, from Jericho to Kiriath-jearim, including Jerusalem (Joshua 18:11–28).',
  },
  {
    key: 'dan', name: 'Dan', color: '#2f99a8', anchor: [34.82, 31.86], radius: 0.07,
    ring: ['~jabneel', 'ekron', 'beth-shemesh', 'kiriath-jearim', 'beth-horon', 'gezer', '~yarkon'],
    note: 'Zorah, Eshtaol, Aijalon and the coast near Joppa (Joshua 19:40–46). Pressed by the Amorites and Philistines, the tribe later moved north to Laish.',
  },
  {
    key: 'ephraim', name: 'Ephraim', color: '#3e9a5b', anchor: [35.22, 32.04], radius: 0.09,
    ring: ['jordan-jericho', 'jordan-adam', 'tappuah', 'brook-kanah', '~kanah', '~yarkon', 'gezer', 'beth-horon', 'bethel'],
    note: 'The hill country from Bethel to the Brook of Kanah, with Shiloh (Joshua 16:5–10).',
  },
  {
    key: 'manasseh-w', name: 'Manasseh', color: '#b79a2c', anchor: [35.2, 32.36], radius: 0.14,
    ring: ['jordan-adam', 'jordan-bethshan', 'gilboa', 'megiddo', 'jokneam', 'carmel', '~dor', '~kanah', 'brook-kanah', 'tappuah'],
    note: 'West of the Jordan: from the Brook of Kanah north to Carmel and the Jezreel valley, with Shechem (Joshua 17:7–11).',
  },
  {
    key: 'issachar', name: 'Issachar', color: '#d0607a', anchor: [35.44, 32.58], radius: 0.07,
    ring: ['jordan-bethshan', 'jordan-yarmuk', 'tabor', 'chesulloth', 'megiddo', 'gilboa'],
    note: 'The eastern Jezreel valley from Mount Tabor to the Jordan, with Jezreel and Shunem (Joshua 19:17–23).',
  },
  {
    key: 'zebulun', name: 'Zebulun', color: '#2aa38a', anchor: [35.28, 32.76], radius: 0.07,
    ring: ['jokneam', 'megiddo', 'chesulloth', 'tabor', 'zeb-ne', 'hannathon'],
    note: 'Lower Galilee between Jokneam and Mount Tabor, with Nazareth’s hills (Joshua 19:10–16).',
  },
  {
    key: 'asher', name: 'Asher', color: '#5b8fd6', anchor: [35.27, 33.1], radius: 0.09,
    ring: ['~dor', 'carmel', 'jokneam', 'hannathon', 'asher-naph', 'naph-nw', 'asher-ne', '~sidon', '~acco'],
    note: 'The coast from Carmel north toward Sidon, with Acco and Tyre (Joshua 19:24–31).',
  },
  {
    key: 'naphtali', name: 'Naphtali', color: '#9a4fb0', anchor: [35.46, 33.04], radius: 0.1,
    ring: ['tabor', 'jordan-yarmuk', '~galilee-south', '~galilee-north', 'huleh', 'dan-sw', 'dan-nw', 'naph-nw', 'asher-naph', 'hannathon', 'zeb-ne'],
    note: 'Upper Galilee and the west shore of the Sea of Galilee, with Hazor and Kedesh (Joshua 19:32–39).',
  },
  {
    key: 'dan-north', name: 'Dan', color: '#2f99a8', anchor: [35.69, 33.27], radius: 0.06,
    ring: ['dan-sw', 'dan-se', 'dan-ne', 'dan-nw'],
    note: 'Laish, at the springs of the Jordan, taken and renamed Dan when the tribe moved north (Joshua 19:47; Judges 18).',
  },
  {
    key: 'manasseh-e', name: 'Manasseh', color: '#b79a2c', anchor: [36.1, 32.75], radius: 0.25,
    ring: ['gad-valley', '~galilee-south', '~galilee-north', 'huleh', 'dan-sw', 'dan-se', 'dan-ne', 'hermon', 'bashan-ne', 'bashan-e', 'bashan-se', 'jabbok-e', 'mahanaim'],
    note: 'East of the Jordan: half the tribe received northern Gilead and Bashan, from Mahanaim toward Mount Hermon (Joshua 13:29–31).',
  },
  {
    key: 'gad', name: 'Gad', color: '#4f74c8', anchor: [35.82, 32.05], radius: 0.12,
    ring: ['~jordan-mouth', 'heshbon-e', 'gad-e', 'jabbok-e', 'mahanaim', 'gad-valley', '~galilee-south', 'jordan-yarmuk', 'jordan-bethshan', 'jordan-adam', 'jordan-jericho'],
    note: 'Gilead east of the Jordan, from Heshbon to Mahanaim, and the Jordan valley up to the Sea of Galilee (Joshua 13:24–28).',
  },
  {
    key: 'reuben', name: 'Reuben', color: '#d27a3c', anchor: [35.8, 31.63], radius: 0.13,
    ring: ['~arnon-mouth', '~jordan-mouth', 'heshbon-e', 'arnon-e'],
    note: 'The tableland east of the Dead Sea, from the Arnon north to Heshbon (Joshua 13:15–23).',
  },
];

const pt = (name: string): [number, number] => {
  const p = V[name];
  if (!p) throw new Error(`tribes: unknown point ${name}`);
  return p;
};

/** The tribes as polities, so the map can label and describe them like realms. */
export const TRIBES: Polity[] = DEFS.map((d) => ({
  key: `tribe:${d.key}`,
  name: d.name,
  color: d.color,
  note: d.note,
  vassalOf: null,
  group: null,
  anchor: d.anchor,
  radius: d.radius,
  area: d.radius * d.radius * 12000,
  polys: [d.ring.map(pt)],
}));

/** Each border between tribes once, as [lon, lat] pairs; borders in open water are left out. */
export const TRIBE_EDGES: [[number, number], [number, number]][] = (() => {
  const seen = new Set<string>();
  const out: [[number, number], [number, number]][] = [];
  for (const d of DEFS)
    d.ring.forEach((a, i) => {
      const b = d.ring[(i + 1) % d.ring.length];
      if (a.startsWith('~') && b.startsWith('~')) return;
      const k = a < b ? `${a}|${b}` : `${b}|${a}`;
      if (seen.has(k)) return;
      seen.add(k);
      out.push([pt(a), pt(b)]);
    });
  return out;
})();

export const TRIBES_PERIOD = 'Tribal allotments · Joshua 13–19';
