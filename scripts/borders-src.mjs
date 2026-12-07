// Hand-drawn political maps of the biblical world, one per period, at atlas scale (roughly ±20–40 km).
// Polygons may run loosely over the sea: the bake clips every polity to land.
// Order matters — later polities are painted over earlier ones (vassals and enclaves come last).
// Boundaries are approximate and many were fluid or disputed; notes give the main biblical connection.

const COL = {
  egypt: '#e2a321', israel: '#2d6fd8', judah: '#47a6ea', philistia: '#d9543b', phoenicia: '#9a4fd2', aram: '#17a08a',
  assyria: '#c0392b', babylon: '#e5791f', persia: '#6b4fca', media: '#b04a7a', elam: '#a35a2c', hittite: '#8c6c3a',
  mitanni: '#b2468c', greek: '#2a90c0', rome: '#b8243c', parthia: '#8a5fb8', seleucid: '#d6682c', nabataea: '#c4568e',
  moab: '#ab7a2c', ammon: '#9a8a2c', edom: '#c95a2a', urartu: '#4e78ab', phrygia: '#a08e26', lydia: '#cd952a',
  armenia: '#913d70', pontus: '#3d6faf', bithynia: '#5f87c4', cappadocia: '#ab6f4c', galatia: '#7f6eb2', carthage: '#7f3e90',
  kush: '#7d4c2c', saba: '#bd9440', canaan: '#b8863b', amorite: '#a87c3c', sumer: '#d4803c', anatolia: '#8c6c3a',
  minoan: '#2a90c0', hurrian: '#a65a8c', tabal: '#8c7442', neohittite: '#937048', hamath: '#3aa07a', arameans: '#2c8c7c',
  macedon: '#3d6faf', etruria: '#a3522c', scythia: '#8c8c58', numidia: '#a87c3c', ituraea: '#5c9e7a', herod: '#2d6fd8',
  philip: '#5aa9e6', dacia: '#9a7c5a', sarmatia: '#8c8c58', iberia: '#8a7a4a', aksum: '#8a5a3a', kushan: '#6f7f3a',
  bosporus: '#5f7fa8', commagene: '#ab6f4c', thrace: '#3d6faf', albania: '#6e8c3c',
};

// Course of the Nile from Cairo upstream, with named stops used to cut ribbons.
const NILE = [
  [31.25, 30.05], [31.1, 29.3], [30.85, 28.4], [30.8, 27.6], [31.2, 27.15], [31.6, 26.6], [32.25, 26.15], [32.65, 25.95],
  [32.65, 25.4], [32.9, 24.6], [32.89, 24.09], [32.8, 23.3], [31.9, 22.4], [31.35, 21.8], [30.65, 20.95], [30.35, 19.85],
  [30.48, 19.17], [31.1, 18.7], [31.82, 18.55], [32.6, 19.0], [33.32, 19.53], [33.98, 18.02], [33.75, 16.93], [33.43, 16.69],
  [32.53, 15.6],
];
const N = { cairo: 0, aswan: 10, halfa: 13, semna: 14, napata: 18, meroe: 22, khartoum: 24 };

// A band of half-width w (degrees) around a path.
function ribbon(path, w) {
  const left = [], right = [];
  for (let i = 0; i < path.length; i++) {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    dx /= l; dy /= l;
    left.push([path[i][0] - dy * w, path[i][1] + dx * w]);
    right.push([path[i][0] + dy * w, path[i][1] - dx * w]);
  }
  return [...left, ...right.reverse()];
}
const nile = (from, to, w = 0.42) => ribbon(NILE.slice(N[from], N[to] + 1), w);

const DELTA = [[29.6, 31.3], [32.5, 31.5], [32.6, 30.6], [31.9, 29.9], [31.3, 29.8], [30.6, 29.9], [29.9, 30.5]];
const SINAI = [[32.4, 31.3], [34.25, 31.35], [34.9, 29.5], [34.3, 27.7], [33.5, 27.8], [32.5, 29.9]];
const CRETE = [[23.4, 34.8], [26.5, 34.8], [26.5, 35.75], [23.4, 35.75]];
const CYPRUS = [[32.1, 34.4], [34.8, 34.9], [34.8, 35.9], [32.1, 35.4]];
const SICILY = [[12.2, 37.5], [12.5, 38.3], [15.7, 38.4], [15.4, 36.5], [14.3, 36.6]];
const SARDINIA = [[8.0, 38.8], [9.8, 38.8], [9.9, 41.3], [9.6, 43.1], [8.5, 43.1], [8.2, 40.9]];
const CYRENAICA = [[19.6, 32.0], [20.2, 30.4], [23.6, 30.2], [25.0, 31.4], [25.0, 32.8], [20.0, 33.2]];
const GREECE = [[19.4, 40.4], [19.9, 39.3], [20.6, 38.3], [21.0, 36.6], [22.6, 35.9], [23.4, 34.7], [26.5, 34.8], [26.6, 35.7], [26.2, 36.6], [26.15, 38.0], [26.0, 39.4], [25.4, 40.0], [23.8, 40.0], [22.6, 40.3], [21.0, 40.7]];
const IONIA = [[26.25, 37.0], [27.6, 36.9], [27.6, 38.9], [26.8, 39.6], [26.1, 39.5], [26.2, 38.3]];
const MAGNA_GRAECIA = [[14.6, 36.6], [15.4, 36.6], [15.7, 38.0], [16.4, 38.3], [17.2, 39.0], [17.3, 40.5], [16.6, 40.7], [15.6, 40.1], [16.0, 38.8], [15.2, 38.2], [14.2, 37.1]];
const CARTHAGE = [[8.4, 37.2], [11.2, 37.4], [11.3, 35.0], [10.0, 33.5], [8.6, 34.2], [8.3, 36.0]];
const ETRURIA = [[10.0, 44.2], [12.5, 43.6], [12.6, 42.0], [11.6, 41.9], [10.2, 42.8]];
const ITALY = [[7.0, 44.2], [7.2, 45.8], [10.5, 46.6], [13.7, 46.4], [13.8, 45.6], [13.4, 44.4], [18.8, 40.2], [16.4, 37.8], [15.4, 38.0], [10.5, 41.2], [8.2, 43.7]];

const PHILISTIA = [[34.05, 31.2], [34.5, 31.2], [34.95, 31.5], [34.97, 31.85], [34.78, 32.12], [34.3, 32.2]];
const PHOENICIA = [[34.8, 33.0], [35.1, 32.98], [35.35, 33.15], [35.55, 33.5], [35.8, 34.2], [36.1, 34.9], [36.05, 35.05], [35.5, 35.1], [34.9, 34.0]];
const TYRE = [[34.9, 33.0], [35.15, 32.98], [35.35, 33.2], [35.45, 33.45], [35.0, 33.5]];
const MOAB = [[35.53, 31.08], [35.57, 31.46], [36.15, 31.48], [36.25, 31.2], [36.1, 30.98], [35.65, 30.98]];
const MOAB_GREATER = [[35.53, 31.08], [35.58, 31.75], [35.85, 31.8], [36.2, 31.65], [36.25, 31.2], [36.1, 30.98], [35.65, 30.98]];
const AMMON = [[35.85, 31.8], [35.95, 32.2], [36.35, 32.2], [36.55, 31.85], [36.25, 31.62]];
const EDOM = [[35.45, 31.0], [35.75, 30.98], [36.05, 30.5], [35.9, 29.9], [35.05, 29.5], [34.95, 30.0], [35.25, 30.6]];
const JUDAH = [[34.85, 31.88], [35.05, 31.9], [35.3, 31.88], [35.55, 31.86], [35.52, 31.06], [35.2, 30.6], [34.75, 30.55], [34.55, 30.9], [34.72, 31.2], [34.9, 31.45], [34.85, 31.7]];
const ISRAEL_N = [[34.6, 32.2], [34.9, 32.05], [35.1, 31.95], [35.35, 31.92], [35.55, 31.88], [35.6, 31.48], [36.15, 31.5], [36.3, 32.0], [36.35, 32.45], [36.1, 32.75], [35.85, 33.0], [35.75, 33.3], [35.55, 33.32], [35.35, 33.12], [35.12, 32.95], [34.9, 32.82], [34.5, 32.7]];
const ARAM_DAMASCUS = [[35.75, 33.3], [35.85, 33.0], [36.1, 32.75], [36.35, 32.45], [36.9, 32.4], [37.6, 33.0], [38.0, 33.9], [37.2, 34.5], [36.6, 34.5], [36.25, 34.15], [35.95, 33.6]];
const HAMATH = [[36.25, 34.15], [36.6, 34.5], [37.2, 34.5], [38.0, 34.5], [37.8, 35.6], [37.0, 35.95], [36.3, 35.6], [36.15, 35.0]];
const NEO_HITTITE = [[35.8, 35.7], [36.3, 35.6], [37.0, 35.95], [37.8, 35.8], [38.2, 36.2], [38.5, 37.2], [39.3, 38.2], [38.4, 38.9], [37.2, 38.3], [36.4, 37.4], [35.9, 36.7]];
const TABAL = [[33.3, 37.4], [34.8, 37.2], [36.0, 37.3], [36.6, 37.8], [37.2, 38.3], [36.8, 39.4], [34.5, 39.5], [33.2, 38.6]];
const CILICIA = [[32.8, 36.0], [34.5, 36.4], [35.9, 36.5], [36.3, 37.0], [35.8, 37.4], [34.8, 37.2], [33.3, 37.3], [32.6, 36.6]];
const PHRYGIA = [[29.6, 38.4], [31.4, 37.9], [33.2, 38.3], [34.2, 39.4], [34.4, 40.6], [33.0, 41.0], [31.0, 40.6], [29.6, 39.8]];
const URARTU = [[39.8, 38.6], [41.5, 38.2], [42.8, 37.9], [44.4, 37.7], [45.6, 38.4], [45.8, 39.6], [44.8, 40.7], [43.3, 41.1], [41.5, 40.7], [40.2, 39.6]];
const BABYLONIA = [[42.6, 34.0], [44.0, 34.5], [45.4, 33.7], [46.4, 32.8], [47.4, 31.6], [48.0, 30.4], [47.6, 29.9], [46.5, 29.9], [45.2, 30.6], [44.2, 31.3], [43.3, 32.4]];
const ELAM = [[47.4, 31.6], [46.8, 33.4], [47.8, 34.2], [49.2, 33.6], [50.6, 32.6], [52.4, 31.0], [53.8, 29.8], [53.4, 28.6], [51.6, 28.6], [50.4, 29.4], [49.2, 30.2], [48.2, 30.3]];
const SABA = [[43.2, 13.0], [44.6, 12.8], [46.4, 14.2], [47.4, 15.8], [46.6, 17.2], [45.0, 17.4], [43.6, 16.8], [42.9, 15.0]];
const NABATAEA = [[34.4, 30.7], [34.85, 31.08], [35.0, 30.95], [35.45, 31.05], [35.53, 31.5], [35.8, 31.55], [35.88, 32.0], [36.25, 32.05], [36.9, 32.6], [37.6, 32.9], [38.4, 31.8], [38.8, 30.2], [38.4, 28.6], [37.8, 26.4], [36.8, 26.6], [35.2, 28.4], [34.9, 29.4], [34.4, 29.8]];
const PARTHIA = [[38.6, 36.0], [39.4, 37.0], [42.0, 37.4], [43.6, 37.4], [44.6, 38.0], [46.8, 38.6], [48.4, 38.4], [49.6, 37.4], [53.6, 37.0], [56.2, 38.2], [60.4, 37.8], [62.6, 36.0], [63.6, 33.0], [62.4, 29.0], [61.6, 25.4], [57.6, 25.6], [54.0, 26.4], [50.6, 28.4], [48.4, 29.8], [46.4, 29.8], [44.0, 31.0], [42.2, 32.6], [40.6, 34.0], [39.4, 34.8], [38.8, 35.4]];
const ARMENIA = [[39.2, 38.6], [41.4, 38.2], [43.6, 37.8], [45.6, 38.6], [47.4, 39.2], [46.6, 41.0], [43.6, 41.2], [41.2, 40.8], [39.2, 40.0]];
const IBERIA = [[41.6, 41.6], [42.0, 42.6], [44.6, 42.6], [46.2, 41.8], [45.0, 41.0], [43.0, 41.0]];
const ALBANIA = [[46.2, 41.8], [47.6, 42.0], [49.6, 41.3], [48.8, 40.3], [46.6, 40.6]];
const SARMATIA = [[29.6, 45.3], [30.6, 46.8], [35.0, 47.6], [40.0, 48.2], [45.0, 47.0], [47.0, 45.0], [43.0, 43.8], [40.0, 44.6], [38.6, 45.2], [36.7, 45.6], [35.0, 45.6], [33.0, 46.0], [30.5, 45.6]];
const KUSHAN = [[63.6, 33.0], [62.6, 36.0], [66.0, 37.4], [70.6, 37.2], [73.6, 35.0], [74.6, 32.6], [72.4, 29.0], [70.6, 25.0], [67.4, 24.0], [64.6, 25.2], [62.4, 29.0]];
const AKSUM = [[36.6, 13.4], [38.6, 12.8], [40.0, 14.4], [39.6, 16.0], [38.2, 16.6], [36.6, 15.4]];

const p = (key, name, polys, extra = {}) => ({ key, name, color: COL[extra.colorKey ?? key], polys, ...extra });

// Roman provinces shared by the AD 30 and AD 60 maps.
const romeProv = (key, name, polys, note) => p(key, name, polys, { colorKey: 'rome', group: 'rome', note });
const ROMAN_WEST = [
  romeProv('italia', 'Italia', [ITALY]),
  romeProv('sicilia', 'Sicilia', [SICILY]),
  romeProv('sardinia', 'Sardinia et Corsica', [SARDINIA]),
  romeProv('africa', 'Africa Proconsularis', [[[5.6, 36.9], [8.6, 37.2], [11.2, 37.4], [11.4, 35.0], [11.2, 33.2], [15.4, 32.0], [19.2, 30.4], [19.2, 29.6], [15.0, 30.6], [12.0, 31.0], [9.6, 32.2], [7.6, 34.0], [5.6, 35.0]]]),
  romeProv('cyrene', 'Creta et Cyrenaica', [CYRENAICA, CRETE], 'Paul sailed along Crete (Acts 27:7–13)'),
  romeProv('aegyptus', 'Aegyptus', [DELTA, nile('cairo', 'aswan')]),
  romeProv('dalmatia', 'Dalmatia', [[[13.8, 45.6], [15.6, 45.4], [19.6, 44.8], [20.6, 42.6], [20.6, 42.0], [19.3, 41.6], [18.4, 42.4], [15.8, 43.4], [13.8, 44.8]]], 'Titus went to Dalmatia (2 Tim 4:10)'),
  romeProv('pannonia', 'Pannonia', [[[13.8, 45.6], [16.0, 47.6], [18.8, 48.0], [19.2, 46.4], [19.6, 44.8], [15.6, 45.4]]]),
  romeProv('moesia', 'Moesia', [[[19.6, 44.8], [22.6, 44.6], [25.6, 43.7], [28.6, 44.4], [29.6, 45.2], [28.2, 45.5], [27.8, 42.8], [25.6, 42.6], [24.2, 41.7], [22.8, 42.2], [20.6, 42.6]]]),
  romeProv('macedonia', 'Macedonia', [[[19.3, 41.6], [20.6, 42.6], [22.8, 42.2], [24.2, 41.7], [24.8, 40.9], [24.4, 40.3], [23.4, 39.6], [23.4, 39.0], [22.9, 39.0], [22.0, 39.3], [20.6, 39.6], [19.4, 39.8]]], 'Philippi, Thessalonica, Berea (Acts 16–17)'),
  romeProv('asia', 'Asia', [[[26.0, 40.4], [26.2, 39.0], [25.6, 37.4], [27.0, 36.4], [28.6, 36.6], [29.4, 36.9], [30.0, 37.6], [31.0, 38.4], [31.4, 39.2], [30.4, 39.9], [29.6, 40.2], [28.0, 40.4], [26.8, 40.5]]], 'Ephesus and the seven churches (Acts 19; Rev 1:11)'),
  romeProv('achaea', 'Achaia', [[[19.4, 39.8], [20.6, 39.6], [22.0, 39.3], [22.9, 39.0], [24.6, 38.6], [26.0, 37.9], [26.2, 36.4], [22.6, 35.9], [21.0, 36.6], [19.6, 38.6]]], 'Athens and Corinth (Acts 17–18)'),
  romeProv('bithynia', 'Bithynia et Pontus', [[[28.9, 41.3], [31.8, 41.6], [32.4, 41.2], [31.4, 40.4], [30.4, 39.9], [29.6, 40.2], [28.9, 40.5]]], 'The Spirit kept Paul from Bithynia (Acts 16:7)'),
  romeProv('galatia', 'Galatia', [[[31.8, 41.6], [33.5, 42.0], [35.2, 42.0], [36.2, 41.4], [37.4, 40.4], [36.6, 39.6], [35.4, 39.4], [34.2, 38.2], [34.8, 37.4], [34.4, 36.9], [34.0, 36.2], [32.8, 36.0], [31.0, 36.6], [30.4, 36.9], [30.0, 37.6], [31.0, 38.4], [31.4, 39.2], [30.4, 39.9], [31.4, 40.4], [32.4, 41.2]]], 'Pisidian Antioch, Iconium, Lystra, Derbe (Acts 13–14; Galatians)'),
  romeProv('cappadocia', 'Cappadocia', [[[34.2, 38.2], [35.4, 39.4], [36.6, 39.6], [37.4, 40.4], [38.8, 40.0], [39.4, 39.0], [38.6, 38.2], [37.4, 37.9], [36.0, 37.6], [34.8, 37.4]]], 'Pilgrims from Cappadocia at Pentecost (Acts 2:9)'),
  romeProv('syria', 'Syria (with Cilicia)', [[[34.0, 36.4], [34.4, 36.8], [34.8, 37.4], [36.0, 37.6], [36.6, 37.7], [37.4, 37.7], [37.4, 37.0], [38.0, 36.8], [38.7, 36.3], [38.8, 35.4], [39.4, 34.6], [38.6, 33.6], [37.6, 32.9], [36.9, 32.6], [36.4, 32.3], [36.0, 32.2], [35.6, 32.4], [35.62, 33.1], [35.4, 33.15], [35.15, 32.98], [35.0, 32.8], [34.4, 32.9], [34.4, 35.6]]], 'Antioch, where believers were first called Christians (Acts 11:26); Tarsus in Cilicia'),
  romeProv('cyprus', 'Cyprus', [CYPRUS], 'Barnabas and Paul preached here (Acts 13:4–12)'),
];
const OUTER_AD = [
  p('parthia', 'Parthian Empire', [PARTHIA], { note: 'Parthians, Medes and Elamites heard the apostles at Pentecost (Acts 2:9)' }),
  p('iberia', 'Iberia', [IBERIA]),
  p('albania', 'Caucasian Albania', [ALBANIA], { colorKey: 'iberia' }),
  p('bosporus', 'Bosporan Kingdom (client of Rome)', [[[35.0, 45.5], [36.7, 45.5], [38.5, 45.3], [38.0, 44.5], [36.5, 44.9], [35.0, 44.8]]]),
  p('dacia', 'Dacians', [[[20.6, 46.6], [20.8, 44.9], [22.6, 44.7], [25.6, 43.9], [28.6, 44.5], [29.6, 45.3], [28.2, 47.0], [26.0, 48.0], [23.0, 48.2]]]),
  p('sarmatia', 'Sarmatians', [SARMATIA]),
  p('kush', 'Kingdom of Meroë (Kush)', [nile('aswan', 'khartoum', 0.5)], { note: 'The Ethiopian official served the Candace, its queen (Acts 8:27)' }),
  p('aksum', 'Aksum', [AKSUM]),
  p('saba', 'Himyar', [SABA]),
  p('kushan', 'Indo-Parthian & Kushan realms', [KUSHAN]),
  p('nabataea', 'Nabataean Kingdom', [NABATAEA], { note: 'King Aretas IV; Paul escaped his governor at Damascus (2 Cor 11:32)' }),
];

export const SNAPSHOTS = [
  {
    id: 'bc2000', year: -2000, label: 'c. 2000 BC', title: 'Age of the patriarchs',
    polities: [
      p('amorite', 'Amorite kingdoms', [[[36.2, 33.4], [36.9, 33.0], [38.6, 33.3], [40.5, 34.0], [41.6, 34.4], [41.6, 35.6], [40.6, 36.5], [39.0, 37.0], [37.2, 36.9], [36.4, 36.2], [36.1, 35.0]]], { note: 'Mari, Qatna, Ebla and Yamhad (Aleppo)' }),
      p('hurrian', 'Hurrian kingdoms', [[[39.0, 37.0], [40.6, 36.5], [41.6, 35.6], [42.8, 36.0], [43.6, 37.2], [42.6, 37.9], [40.6, 38.0]]], { note: 'Around Haran, where Abram’s family settled (Gen 11:31)' }),
      p('assyria', 'Assur (city-state)', [[[42.7, 35.0], [43.8, 35.0], [44.0, 36.3], [43.1, 36.6], [42.6, 36.0]]]),
      p('sumer', 'Isin, Larsa & the Sumerian cities', [BABYLONIA], { note: 'Ur of the Chaldeans, Abram’s birthplace (Gen 11:28)' }),
      p('elam', 'Elam', [ELAM], { note: 'Chedorlaomer king of Elam (Gen 14:1)' }),
      p('anatolia', 'Anatolian city-states', [[[31.0, 38.0], [33.2, 37.5], [35.8, 37.8], [37.4, 38.6], [37.2, 40.6], [35.5, 41.3], [33.0, 40.9], [31.0, 39.9]]], { note: 'Old Assyrian trade colonies such as Kanesh' }),
      p('minoan', 'Minoan Crete', [CRETE], { note: 'Caphtor (Deut 2:23; Amos 9:7)' }),
      p('egypt', 'Egypt (Middle Kingdom)', [DELTA, nile('cairo', 'semna')], { note: 'Abram went down to Egypt in a famine (Gen 12:10)' }),
      p('canaan', 'Canaanite city-states', [[[34.05, 31.2], [34.9, 30.95], [35.45, 31.0], [35.6, 31.6], [35.65, 32.4], [35.9, 33.2], [36.2, 33.4], [36.1, 34.5], [35.8, 34.6], [35.3, 33.8], [34.7, 32.8], [34.2, 31.8]]], { note: 'Shechem, Hebron and Salem; the land promised to Abram (Gen 12:6–7; 14:18)' }),
    ],
  },
  {
    id: 'bc1450', year: -1450, label: 'c. 1450 BC', title: 'Exodus (early date)',
    note: 'Many scholars date the Exodus instead to c. 1260 BC, under Ramesses II.',
    polities: [
      p('mitanni', 'Mitanni', [[[36.3, 35.4], [36.5, 36.6], [37.3, 37.2], [38.8, 37.6], [41.0, 37.7], [43.2, 37.5], [44.4, 36.4], [43.8, 35.2], [42.2, 34.7], [40.6, 34.7], [39.2, 35.0], [37.8, 35.3]]], { note: 'Hurrian kingdom; Assyria was its vassal' }),
      p('hittite', 'Hittite kingdom', [[[31.5, 38.6], [33.2, 37.8], [35.0, 37.9], [37.2, 38.6], [38.4, 40.0], [36.8, 41.4], [34.0, 41.4], [32.0, 40.6]]], { note: 'Hittites are listed among the peoples of Canaan (Gen 15:20; Josh 1:4)' }),
      p('cappadocia', 'Kizzuwatna', [CILICIA]),
      p('lydia', 'Arzawa', [[[26.0, 36.6], [28.6, 36.4], [30.6, 36.8], [31.5, 38.0], [31.5, 39.2], [29.6, 39.8], [26.6, 39.6]]]),
      p('babylon', 'Kassite Babylonia', [BABYLONIA]),
      p('elam', 'Elam', [ELAM]),
      p('greek', 'Mycenaean Greece', [GREECE, CRETE]),
      p('egypt', 'Egypt (New Kingdom)', [DELTA, nile('cairo', 'napata'), SINAI], { note: 'Pharaoh of the oppression and the Exodus (Exod 1–14)' }),
      p('canaan', 'Canaan (Egyptian province)', [[[34.05, 31.2], [34.9, 30.9], [35.5, 30.9], [35.9, 31.5], [36.4, 32.3], [36.9, 33.0], [37.0, 34.2], [36.6, 35.0], [36.2, 35.5], [35.8, 35.4], [35.3, 33.8], [34.7, 32.8], [34.2, 31.8]]], { vassalOf: 'egypt', note: 'Egyptian-controlled city-states that Israel would enter (Josh 1–12)' }),
    ],
  },
  {
    id: 'bc1150', year: -1150, label: 'c. 1150 BC', title: 'Time of the judges',
    polities: [
      p('egypt', 'Egypt (20th dynasty)', [DELTA, nile('cairo', 'semna'), SINAI], { note: 'Withdrawing from Canaan after the Sea Peoples' }),
      p('assyria', 'Middle Assyrian kingdom', [[[39.8, 35.2], [41.0, 34.8], [42.6, 34.5], [44.4, 35.0], [44.8, 36.4], [43.8, 37.6], [41.4, 37.8], [39.6, 37.4], [38.8, 36.6]]]),
      p('babylon', 'Babylonia', [BABYLONIA]),
      p('elam', 'Elam', [[[47.4, 31.6], [46.6, 33.6], [48.0, 35.0], [50.2, 34.0], [52.2, 31.8], [53.8, 29.8], [52.8, 28.6], [50.5, 29.0], [49.0, 30.2], [48.0, 30.5]]], { note: 'Shutruk-Nahhunte sacked Babylon (c. 1158 BC)' }),
      p('phrygia', 'Phrygians', [PHRYGIA]),
      p('neohittite', 'Neo-Hittite states', [NEO_HITTITE, TABAL]),
      p('arameans', 'Aramean tribes', [[[36.2, 33.6], [37.0, 33.2], [38.6, 33.6], [40.2, 34.2], [40.0, 35.2], [38.9, 36.0], [38.2, 36.2], [37.0, 35.9], [36.3, 35.6], [36.2, 34.6]]], { note: 'Cushan-rishathaim of Aram oppressed Israel (Judg 3:8)' }),
      p('phoenicia', 'Phoenician cities', [PHOENICIA], { note: 'Sidon and Tyre' }),
      p('israel', 'Tribes of Israel', [[[34.92, 31.3], [35.4, 31.25], [35.5, 31.45], [36.05, 31.45], [36.2, 31.9], [36.3, 32.5], [36.0, 32.9], [35.8, 33.27], [35.55, 33.3], [35.35, 33.12], [35.2, 32.85], [35.0, 32.55], [34.95, 32.1], [34.98, 31.7]]], { note: '“In those days there was no king in Israel” (Judg 21:25)' }),
      p('philistia', 'Philistines', [PHILISTIA], { note: 'Settled c. 1175 BC; Samson’s foes (Judg 13–16)' }),
      p('moab', 'Moab', [MOAB_GREATER], { note: 'Eglon king of Moab (Judg 3:12–30); Ruth’s homeland' }),
      p('ammon', 'Ammon', [AMMON], { note: 'Jephthah fought the Ammonites (Judg 11)' }),
      p('edom', 'Edom', [EDOM]),
    ],
  },
  {
    id: 'bc970', year: -970, label: 'c. 970 BC', title: 'United kingdom',
    polities: [
      p('egypt', 'Egypt (21st dynasty)', [DELTA, nile('cairo', 'halfa')], { note: 'Pharaoh gave his daughter to Solomon (1 Kgs 3:1)' }),
      p('assyria', 'Assyria', [[[42.0, 35.2], [43.6, 34.9], [44.5, 35.9], [44.0, 37.0], [42.6, 37.2], [41.8, 36.3]]]),
      p('babylon', 'Babylonia', [BABYLONIA]),
      p('elam', 'Elam', [ELAM]),
      p('phrygia', 'Phrygia', [PHRYGIA]),
      p('neohittite', 'Neo-Hittite states', [NEO_HITTITE, TABAL]),
      p('arameans', 'Aramean states (Bit-Adini)', [[[38.2, 36.2], [38.9, 36.0], [40.0, 35.2], [41.6, 35.5], [41.8, 36.5], [40.6, 37.4], [39.2, 37.3], [38.5, 36.8]]]),
      p('israel', 'Israel under David & Solomon', [[[34.6, 32.35], [34.9, 32.05], [34.97, 31.85], [34.95, 31.5], [34.5, 31.2], [34.3, 30.9], [34.9, 30.4], [35.45, 31.0], [35.55, 31.75], [35.75, 31.85], [36.05, 31.85], [36.3, 32.3], [36.4, 32.6], [36.2, 32.9], [35.9, 33.15], [35.75, 33.35], [35.55, 33.35], [35.35, 33.15], [35.1, 32.95], [34.9, 32.8], [34.5, 32.7]]], { note: 'Capital Jerusalem; “from Dan to Beersheba” (1 Kgs 4:25)' }),
      p('aram', 'Aram-Zobah & Damascus (tributary)', [[[35.75, 33.3], [35.85, 33.0], [36.1, 32.75], [36.4, 32.6], [36.9, 32.4], [37.6, 33.0], [38.4, 33.6], [38.9, 34.6], [37.9, 34.6], [37.2, 34.5], [36.6, 34.5], [36.25, 34.15], [35.95, 33.6]]], { vassalOf: 'israel', note: 'Subdued by David (2 Sam 8:3–6)' }),
      p('hamath', 'Hamath', [HAMATH], { note: 'King Toi sent David gifts (2 Sam 8:9–10)' }),
      p('moab', 'Moab (tributary)', [MOAB], { vassalOf: 'israel', note: '2 Sam 8:2' }),
      p('ammon', 'Ammon (tributary)', [AMMON], { vassalOf: 'israel', note: '2 Sam 12:26–31' }),
      p('edom', 'Edom (tributary)', [EDOM], { vassalOf: 'israel', note: '2 Sam 8:14; Solomon’s fleet at Ezion-geber (1 Kgs 9:26)' }),
      p('phoenicia', 'Tyre & Sidon', [PHOENICIA], { note: 'Hiram of Tyre supplied cedar for the temple (1 Kgs 5)' }),
      p('philistia', 'Philistines', [PHILISTIA]),
      p('saba', 'Sheba (Saba)', [SABA], { note: 'Its queen visited Solomon (1 Kgs 10:1–13)' }),
    ],
  },
  {
    id: 'bc850', year: -850, label: 'c. 850 BC', title: 'Israel and Judah divided',
    polities: [
      p('egypt', 'Egypt (22nd dynasty)', [DELTA, nile('cairo', 'halfa')], { note: 'Shishak had plundered Jerusalem (1 Kgs 14:25–26)' }),
      p('assyria', 'Neo-Assyrian Empire', [[[38.0, 36.55], [38.8, 37.0], [40.5, 37.5], [42.5, 37.6], [43.6, 37.4], [44.6, 36.8], [45.3, 35.7], [44.6, 34.8], [43.5, 34.3], [42.2, 34.2], [41.0, 34.4], [40.0, 35.0], [38.9, 35.7]]], { note: 'Shalmaneser III fought Ahab’s coalition at Qarqar (853 BC)' }),
      p('babylon', 'Babylonia', [BABYLONIA]),
      p('elam', 'Elam', [ELAM]),
      p('urartu', 'Urartu', [URARTU], { note: 'The land of Ararat (2 Kgs 19:37)' }),
      p('phrygia', 'Phrygia', [PHRYGIA]),
      p('neohittite', 'Neo-Hittite states', [NEO_HITTITE], { note: 'Carchemish and its neighbours' }),
      p('tabal', 'Tabal', [TABAL]),
      p('cappadocia', 'Que (Cilicia)', [CILICIA]),
      p('hamath', 'Hamath', [HAMATH]),
      p('aram', 'Aram-Damascus', [ARAM_DAMASCUS], { note: 'Ben-hadad and Hazael warred with Israel (1 Kgs 20; 2 Kgs 8)' }),
      p('phoenicia', 'Tyre & Sidon', [PHOENICIA], { note: 'Jezebel was a Sidonian princess (1 Kgs 16:31)' }),
      p('israel', 'Israel (Northern Kingdom)', [ISRAEL_N], { note: 'Capital Samaria; Ahab, Jezebel and Elijah (1 Kgs 16–22)' }),
      p('judah', 'Judah', [JUDAH], { note: 'Capital Jerusalem; Jehoshaphat (1 Kgs 22:41–50)' }),
      p('moab', 'Moab (tributary of Israel)', [MOAB], { vassalOf: 'israel', note: 'Mesha rebelled after Ahab died (2 Kgs 3:4–5)' }),
      p('ammon', 'Ammon', [AMMON]),
      p('edom', 'Edom (vassal of Judah)', [EDOM], { vassalOf: 'judah', note: 'Edom revolted under Jehoram (2 Kgs 8:20)' }),
      p('philistia', 'Philistine cities', [PHILISTIA]),
      p('greek', 'Greek city-states', [GREECE, IONIA]),
      p('saba', 'Sheba (Saba)', [SABA]),
    ],
  },
  {
    id: 'bc700', year: -700, label: 'c. 700 BC', title: 'Assyria and Hezekiah',
    note: 'Samaria fell to Assyria in 722 BC (2 Kgs 17:6).',
    polities: [
      p('egypt', 'Egypt & Kush (25th dynasty)', [DELTA, nile('cairo', 'meroe')], { note: 'Tirhakah of Cush marched against Sennacherib (2 Kgs 19:9)' }),
      p('assyria', 'Neo-Assyrian Empire', [[[34.2, 31.9], [34.97, 31.88], [35.55, 31.88], [35.6, 31.8], [35.85, 31.85], [36.6, 32.3], [37.4, 32.4], [38.4, 33.2], [40.0, 33.6], [41.8, 33.4], [43.0, 32.2], [44.5, 31.0], [46.4, 29.9], [47.6, 29.9], [48.0, 30.4], [47.4, 31.6], [46.8, 33.4], [46.6, 35.0], [46.2, 36.0], [45.2, 37.2], [44.2, 37.6], [42.8, 37.9], [41.4, 38.2], [39.8, 38.6], [38.6, 38.9], [37.4, 38.6], [36.4, 37.6], [35.6, 37.4], [34.2, 37.1], [32.8, 36.6], [32.6, 35.9], [34.6, 35.6], [34.1, 33.0]]], { note: 'Sennacherib besieged Jerusalem in 701 BC (2 Kgs 18–19; Isa 36–37)' }),
      p('tabal', 'Tabal (Assyrian vassal)', [TABAL], { vassalOf: 'assyria' }),
      p('urartu', 'Urartu', [URARTU]),
      p('media', 'Median tribes', [[[46.8, 34.2], [46.6, 35.6], [47.2, 37.4], [48.6, 37.6], [50.6, 36.6], [52.4, 35.8], [52.0, 34.0], [50.2, 33.2], [48.4, 33.4]]], { note: 'Israelite exiles were settled “in the cities of the Medes” (2 Kgs 17:6)' }),
      p('elam', 'Elam', [ELAM]),
      p('phrygia', 'Phrygia (Midas)', [PHRYGIA]),
      p('lydia', 'Lydia', [[[26.6, 37.6], [28.2, 37.6], [29.6, 38.2], [29.7, 39.6], [28.0, 40.2], [26.7, 39.6]]]),
      p('greek', 'Greek city-states', [GREECE, IONIA, MAGNA_GRAECIA]),
      p('phoenicia', 'Tyre', [TYRE], { note: 'Isaiah’s oracle against Tyre (Isa 23)' }),
      p('judah', 'Judah (Assyrian vassal)', [JUDAH], { note: 'Hezekiah rebelled against Assyria (2 Kgs 18:7)' }),
      p('philistia', 'Philistine cities (Assyrian vassals)', [PHILISTIA], { vassalOf: 'assyria' }),
      p('moab', 'Moab', [MOAB], { vassalOf: 'assyria' }),
      p('ammon', 'Ammon', [AMMON], { vassalOf: 'assyria' }),
      p('edom', 'Edom', [EDOM], { vassalOf: 'assyria' }),
      p('carthage', 'Carthage', [CARTHAGE]),
      p('etruria', 'Etruscans', [ETRURIA]),
      p('saba', 'Sheba (Saba)', [SABA]),
    ],
  },
  {
    id: 'bc580', year: -580, label: 'c. 580 BC', title: 'Exile in Babylon',
    polities: [
      p('kush', 'Kush', [nile('aswan', 'khartoum', 0.5)]),
      p('egypt', 'Egypt (26th dynasty)', [DELTA, nile('cairo', 'aswan')], { note: 'Jeremiah was taken to Egypt (Jer 43:6–7)' }),
      p('media', 'Median Empire', [[[37.5, 41.2], [35.9, 41.7], [35.0, 41.0], [34.3, 40.3], [34.0, 39.4], [34.6, 39.0], [35.6, 39.4], [37.0, 39.6], [36.8, 38.4], [38.4, 37.8], [39.6, 37.8], [41.0, 37.6], [42.4, 37.3], [43.2, 36.6], [43.6, 35.8], [44.0, 35.4], [44.8, 34.6], [45.8, 33.6], [46.8, 32.6], [48.5, 31.0], [52.0, 30.5], [57.0, 30.0], [61.5, 31.0], [62.5, 35.0], [61.0, 38.0], [57.0, 38.5], [54.0, 37.2], [49.0, 38.5], [48.5, 40.8], [46.5, 41.6], [43.5, 41.4], [41.6, 41.6], [39.0, 41.2]]], { note: 'Cyaxares and Astyages; the Medes later joined Persia (Dan 5:28)' }),
      p('persia', 'Persis (Median vassal)', [[[48.6, 31.2], [50.0, 30.0], [51.4, 28.6], [54.0, 27.0], [57.0, 26.8], [57.4, 29.2], [55.2, 30.6], [52.0, 31.2], [50.0, 31.8]]], { vassalOf: 'media', note: 'Homeland of Cyrus the Great (Isa 45:1)' }),
      p('babylon', 'Neo-Babylonian Empire', [[[33.9, 31.2], [34.4, 30.4], [35.0, 29.5], [36.0, 29.3], [37.5, 30.3], [39.0, 31.0], [41.5, 31.2], [44.0, 30.4], [46.4, 29.8], [47.6, 29.9], [48.1, 30.5], [47.5, 31.6], [46.8, 32.6], [45.8, 33.6], [44.8, 34.6], [44.0, 35.4], [43.6, 35.8], [43.2, 36.6], [42.4, 37.3], [41.0, 37.6], [39.6, 37.8], [38.4, 37.8], [37.4, 37.3], [36.6, 36.8], [36.2, 36.3], [35.9, 36.0], [35.0, 35.6], [34.4, 33.4]]], { note: 'Nebuchadnezzar took Jerusalem in 586 BC (2 Kgs 25; Dan 1)' }),
      p('judah', 'Judah (Babylonian province)', [JUDAH], { vassalOf: 'babylon', note: 'Gedaliah appointed governor over the remnant (2 Kgs 25:22)' }),
      p('cappadocia', 'Cilicia', [CILICIA]),
      p('lydia', 'Lydia', [[[26.3, 37.0], [28.4, 36.6], [30.8, 36.8], [32.6, 37.2], [33.2, 38.2], [34.0, 39.4], [34.3, 40.3], [35.0, 41.0], [35.9, 41.7], [33.0, 42.2], [29.0, 41.3], [26.6, 40.6], [26.2, 39.4]]], { note: 'Bordered Media on the Halys after 585 BC' }),
      p('greek', 'Greek city-states', [GREECE, IONIA, MAGNA_GRAECIA]),
      p('carthage', 'Carthage', [CARTHAGE, SARDINIA, [[12.2, 37.5], [12.5, 38.3], [13.3, 38.2], [13.0, 37.5]]]),
      p('etruria', 'Etruscans', [ETRURIA]),
      p('saba', 'Sheba (Saba)', [SABA]),
    ],
  },
  {
    id: 'bc500', year: -500, label: 'c. 500 BC', title: 'Return under Persia',
    polities: [
      p('kush', 'Kush (Meroë)', [nile('aswan', 'khartoum', 0.5)]),
      p('persia', 'Achaemenid Persian Empire', [[[19.8, 33.2], [19.9, 30.2], [24.0, 29.4], [29.0, 28.8], [30.0, 27.0], [31.2, 24.0], [33.0, 24.0], [35.6, 23.6], [34.6, 28.0], [35.0, 29.4], [36.8, 30.0], [38.4, 31.6], [40.6, 32.2], [43.0, 31.0], [46.5, 29.6], [48.4, 28.6], [50.6, 27.4], [53.0, 26.4], [56.4, 26.2], [58.5, 25.2], [61.6, 24.8], [66.4, 24.6], [67.6, 23.6], [70.0, 24.0], [71.2, 26.4], [72.4, 29.0], [74.2, 30.6], [74.6, 32.8], [73.6, 34.6], [71.6, 36.4], [71.0, 38.0], [70.0, 39.4], [70.8, 40.4], [69.4, 41.8], [66.6, 42.6], [64.0, 41.6], [61.6, 42.8], [59.0, 43.4], [56.6, 41.2], [54.0, 38.8], [52.0, 37.0], [50.0, 38.6], [48.8, 40.2], [47.0, 41.6], [44.6, 41.9], [42.0, 41.6], [40.6, 41.2], [37.6, 41.4], [34.6, 42.2], [31.6, 41.4], [29.2, 41.4], [28.6, 42.4], [27.8, 42.8], [25.8, 42.6], [23.6, 42.0], [22.6, 41.2], [23.6, 40.6], [25.4, 40.4], [26.0, 39.8], [26.0, 37.0], [27.2, 36.2], [30.0, 35.6], [32.0, 34.2], [34.0, 33.0], [32.0, 32.0], [25.0, 33.2]]], { note: 'Darius I (522–486 BC); Cyrus’ decree let the exiles return (Ezra 1:1–4)' }),
      p('macedon', 'Macedon (Persian vassal)', [[[20.6, 40.2], [22.6, 40.3], [23.0, 40.8], [22.6, 41.5], [21.2, 41.4]]], { vassalOf: 'persia' }),
      p('judah', 'Yehud (Persian province)', [[[34.95, 31.95], [35.4, 31.96], [35.52, 31.7], [35.38, 31.45], [35.05, 31.5], [34.92, 31.7]]], { vassalOf: 'persia', note: 'Temple rebuilt (Ezra 6:15); walls rebuilt under Nehemiah (Neh 6:15)' }),
      p('greek', 'Greek city-states', [GREECE, MAGNA_GRAECIA]),
      p('carthage', 'Carthage', [CARTHAGE, SARDINIA, [[12.2, 37.5], [12.5, 38.3], [13.3, 38.2], [13.0, 37.5]], [[11.0, 33.5], [15.5, 32.6], [19.0, 30.6], [19.5, 31.2], [15.5, 33.0], [11.2, 34.2]]]),
      p('rome', 'Rome (early Republic)', [[[12.0, 41.5], [13.0, 41.3], [13.1, 42.1], [12.2, 42.2]]]),
      p('etruria', 'Etruscans', [ETRURIA]),
      p('scythia', 'Scythians', [[[28.5, 45.4], [30.8, 46.8], [35.0, 47.6], [40.0, 48.2], [43.0, 47.0], [40.2, 45.8], [38.0, 45.3], [36.0, 45.3], [33.5, 45.8], [30.5, 45.4]]]),
      p('saba', 'Sheba (Saba)', [SABA]),
    ],
  },
  {
    id: 'bc100', year: -100, label: 'c. 100 BC', title: 'Between the Testaments',
    polities: [
      p('rome', 'Roman Republic', [ITALY, SICILY, SARDINIA, [[8.6, 37.2], [11.2, 37.4], [11.2, 35.2], [10.2, 35.0], [8.9, 35.3]], [[19.3, 41.6], [20.6, 42.0], [22.8, 42.2], [24.6, 41.5], [25.4, 40.9], [26.0, 39.0], [26.4, 36.5], [22.6, 36.0], [21.0, 36.6], [19.6, 39.6]], [[26.2, 36.8], [28.4, 36.5], [29.6, 37.0], [30.4, 37.8], [30.6, 38.8], [29.6, 39.8], [28.0, 40.4], [26.5, 40.4], [26.0, 39.4]], [[-9.4, 37.0], [-6.0, 36.0], [-1.0, 36.6], [0.5, 38.6], [0.2, 40.4], [3.2, 41.8], [1.5, 42.6], [-2.0, 42.6], [-4.6, 41.2], [-7.0, 39.8], [-9.2, 39.0]], [[3.2, 42.4], [6.5, 43.0], [7.4, 43.8], [6.8, 45.2], [4.8, 45.8], [3.0, 44.6], [1.6, 43.4]]]),
      p('egypt', 'Ptolemaic Kingdom', [DELTA, nile('cairo', 'aswan'), CYRENAICA, CYPRUS], { note: 'The “king of the south” of Daniel 11' }),
      p('kush', 'Kingdom of Meroë', [nile('aswan', 'khartoum', 0.5)]),
      p('seleucid', 'Seleucid Kingdom', [[[35.7, 34.6], [36.0, 35.3], [35.7, 36.0], [36.2, 36.9], [37.2, 37.1], [38.0, 36.6], [38.6, 36.0], [38.6, 35.0], [38.0, 34.2], [37.2, 33.6], [36.6, 33.4], [36.4, 34.2]]], { note: 'The “king of the north” (Dan 11); Antiochus IV provoked the Maccabean revolt' }),
      p('parthia', 'Parthian Empire', [PARTHIA]),
      p('armenia', 'Armenia', [ARMENIA]),
      p('pontus', 'Pontus', [[[34.2, 41.8], [36.2, 41.6], [38.6, 41.0], [41.6, 41.5], [41.8, 40.6], [39.6, 40.0], [37.6, 39.9], [35.2, 40.3], [34.2, 41.0]]]),
      p('bithynia', 'Bithynia', [[[29.0, 41.25], [31.6, 41.4], [32.6, 41.0], [31.6, 40.2], [29.6, 40.1], [28.9, 40.5]]]),
      p('galatia', 'Galatia', [[[31.6, 40.2], [32.6, 41.0], [34.2, 41.0], [35.2, 40.3], [34.2, 39.3], [32.8, 38.9], [31.6, 39.3]]]),
      p('cappadocia', 'Cappadocia', [[[33.4, 37.9], [34.2, 39.3], [35.2, 40.3], [37.6, 39.9], [38.8, 38.8], [37.4, 37.7], [35.4, 37.5]]]),
      p('nabataea', 'Nabataean Kingdom', [[[34.5, 30.6], [35.1, 30.85], [35.5, 31.05], [35.58, 31.45], [35.9, 31.5], [36.4, 31.9], [36.6, 32.5], [37.4, 32.7], [38.0, 31.6], [38.6, 30.2], [38.2, 28.6], [37.4, 27.2], [36.4, 27.4], [35.2, 28.4], [34.9, 29.4], [34.4, 29.9]]]),
      p('ituraea', 'Ituraea', [[[35.6, 33.3], [35.9, 33.25], [36.4, 33.45], [36.7, 34.1], [36.4, 34.45], [35.95, 34.4], [35.7, 33.9]]]),
      p('israel', 'Hasmonean kingdom', [[[34.3, 32.2], [34.85, 32.6], [35.0, 32.85], [35.25, 33.05], [35.6, 33.25], [35.85, 33.2], [35.95, 32.8], [36.0, 32.35], [35.95, 32.0], [35.85, 31.55], [35.58, 31.45], [35.5, 31.05], [35.1, 30.85], [34.6, 31.0], [34.3, 31.25], [34.0, 31.3], [34.1, 31.7]]], { note: 'Independent Jewish state after the Maccabean revolt (1 Macc)' }),
      p('numidia', 'Numidia', [[[-1.8, 35.2], [1.0, 36.6], [5.0, 36.9], [8.6, 36.9], [8.9, 35.3], [8.0, 34.4], [3.0, 33.8], [-1.8, 34.0]]]),
      p('saba', 'Himyar & Saba', [SABA]),
    ],
  },
  {
    id: 'ad30', year: 30, label: 'c. AD 30', title: 'Life of Jesus',
    polities: [
      ...OUTER_AD.filter((x) => x.key !== 'nabataea'),
      p('armenia', 'Armenia (buffer kingdom)', [ARMENIA]),
      p('numidia', 'Mauretania (client kingdom)', [[[-9.8, 30.4], [-6.0, 35.9], [-2.0, 35.2], [1.6, 36.6], [5.6, 36.9], [5.6, 35.0], [2.0, 34.2], [-2.0, 32.0], [-6.0, 30.6]]]),
      ...ROMAN_WEST,
      p('thrace', 'Thrace (client kingdom)', [[[24.2, 41.7], [25.6, 42.6], [27.8, 42.8], [28.8, 41.6], [29.0, 41.1], [27.2, 40.4], [26.2, 40.4], [25.4, 40.9], [24.8, 40.9]]], { colorKey: 'macedon' }),
      p('pontus', 'Pontus (client kingdom)', [[[36.2, 41.4], [38.6, 41.0], [41.6, 41.6], [41.8, 40.8], [39.4, 40.2], [38.8, 40.0], [37.4, 40.4]]]),
      p('lydia', 'Lycian League (free)', [[[28.6, 36.6], [29.4, 36.9], [30.0, 37.2], [30.4, 36.9], [30.6, 36.3], [29.2, 36.0], [28.6, 36.3]]]),
      romeProv('commagene', 'Commagene (province since AD 17)', [[[37.4, 37.0], [38.0, 36.8], [38.8, 37.2], [39.0, 37.8], [38.2, 38.2], [37.4, 37.9]]]),
      OUTER_AD.find((x) => x.key === 'nabataea'),
      romeProv('judaea', 'Judaea (Roman prefecture)', [[[34.5, 31.45], [34.85, 31.1], [35.0, 30.95], [35.45, 31.05], [35.53, 31.6], [35.55, 32.4], [35.3, 32.5], [35.15, 32.55], [34.95, 32.55], [34.5, 32.55], [34.3, 31.6]]], 'Pontius Pilate, prefect AD 26–36 (Luke 3:1)'),
      p('herod', 'Galilee & Perea (Herod Antipas)', [[[35.0, 32.8], [35.15, 32.6], [35.55, 32.55], [35.62, 32.7], [35.65, 32.95], [35.6, 33.12], [35.4, 33.15], [35.15, 32.98]], [[35.55, 31.55], [35.8, 31.55], [35.88, 32.0], [35.75, 32.38], [35.57, 32.38]]], { note: 'Tetrarch who beheaded John the Baptist (Mark 6:14–29; Luke 3:1)' }),
      romeProv('decapolis', 'Decapolis', [[[35.57, 32.38], [35.75, 32.38], [35.88, 32.0], [36.25, 32.05], [36.35, 32.45], [35.95, 32.65], [35.65, 32.72], [35.6, 32.55]]], 'League of Greek cities (Mark 5:20; 7:31)'),
      p('philip', 'Tetrarchy of Philip', [[[35.65, 32.72], [35.95, 32.65], [36.4, 32.45], [36.85, 32.7], [36.65, 33.35], [36.05, 33.45], [35.7, 33.3], [35.62, 33.0]]], { note: 'Ituraea and Trachonitis (Luke 3:1); Caesarea Philippi (Matt 16:13)' }),
    ],
  },
  {
    id: 'ad60', year: 60, label: 'c. AD 60', title: 'Paul and the early church',
    polities: [
      ...OUTER_AD.filter((x) => x.key !== 'nabataea'),
      p('armenia', 'Armenia (contested by Rome and Parthia)', [ARMENIA]),
      romeProv('mauretania', 'Mauretania (provinces since AD 42)', [[[-9.8, 30.4], [-6.0, 35.9], [-2.0, 35.2], [1.6, 36.6], [5.6, 36.9], [5.6, 35.0], [2.0, 34.2], [-2.0, 32.0], [-6.0, 30.6]]]),
      ...ROMAN_WEST,
      romeProv('thrace', 'Thracia (province since AD 46)', [[[24.2, 41.7], [25.6, 42.6], [27.8, 42.8], [28.8, 41.6], [29.0, 41.1], [27.2, 40.4], [26.2, 40.4], [25.4, 40.9], [24.8, 40.9]]]),
      p('pontus', 'Pontus (client kingdom)', [[[36.2, 41.4], [38.6, 41.0], [41.6, 41.6], [41.8, 40.8], [39.4, 40.2], [38.8, 40.0], [37.4, 40.4]]]),
      romeProv('lycia', 'Lycia et Pamphylia (since AD 43)', [[[28.6, 36.6], [29.4, 36.9], [30.0, 37.6], [31.0, 37.8], [32.0, 37.4], [32.8, 36.6], [31.0, 36.6], [30.6, 36.3], [29.2, 36.0], [28.6, 36.3]]], 'Perga in Pamphylia; Myra in Lycia (Acts 13:13; 27:5)'),
      p('commagene', 'Commagene (client kingdom)', [[[37.4, 37.0], [38.0, 36.8], [38.8, 37.2], [39.0, 37.8], [38.2, 38.2], [37.4, 37.9]]]),
      OUTER_AD.find((x) => x.key === 'nabataea'),
      romeProv('judaea', 'Judaea (Roman province)', [[[34.5, 31.45], [34.85, 31.1], [35.0, 30.95], [35.45, 31.05], [35.53, 31.55], [35.8, 31.55], [35.88, 32.0], [35.75, 32.38], [35.57, 32.45], [35.6, 32.7], [35.5, 32.9], [35.6, 33.12], [35.4, 33.15], [35.15, 32.98], [35.0, 32.8], [34.95, 32.6], [34.5, 32.6], [34.3, 31.6]]], 'Governors Felix and Festus heard Paul at Caesarea (Acts 23–25)'),
      romeProv('decapolis', 'Decapolis', [[[35.57, 32.45], [35.75, 32.38], [35.88, 32.0], [36.25, 32.05], [36.35, 32.45], [35.95, 32.65], [35.65, 32.72], [35.6, 32.55]]]),
      p('philip', 'Kingdom of Agrippa II', [[[35.5, 32.72], [35.95, 32.65], [36.4, 32.45], [36.85, 32.7], [36.65, 33.4], [36.2, 33.8], [35.95, 33.85], [35.7, 33.45], [35.62, 33.1], [35.5, 32.9]]], { note: 'King Agrippa heard Paul’s defence (Acts 25:13–26:32)' }),
    ],
  },
];

// Which map each era of the timeline opens.
export const ERA_SNAPSHOT = {
  patriarchs: 'bc2000', exodus: 'bc1450', judges: 'bc1150', kingdom: 'bc970', divided: 'bc850', exile: 'bc580', return: 'bc500', gospels: 'ad30', church: 'ad60',
};
