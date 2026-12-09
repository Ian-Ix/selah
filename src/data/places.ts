import type { EraId } from './eras';
import GAZETTEER from './gazetteer.json';

export interface Place {
  id: string;
  name: string;
  aliases?: string[];
  lat: number;
  lon: number;
  kind: 'city' | 'mountain' | 'region' | 'water' | 'site';
  modern?: string;
  eras: EraId[];
  summary: string;
  refs: string[];
  uncertain?: boolean;
  /** From the full gazetteer rather than written by hand: shown on the map only when opened. */
  minor?: boolean;
  /** No location is known (lat and lon are NaN). */
  unlocated?: boolean;
}

const CURATED: Place[] = [
  { id: 'eden', name: 'Eden', lat: 31.0, lon: 47.4, kind: 'region', eras: ['primeval'], uncertain: true, modern: 'Location unknown; often placed near the Tigris–Euphrates confluence', summary: 'The garden where God placed the first humans, watered by four rivers including the Tigris and Euphrates.', refs: ['GEN 2:8-14', 'GEN 3:23-24'] },
  { id: 'ararat', name: 'Ararat', aliases: ['mountains of Ararat'], lat: 39.7, lon: 44.3, kind: 'mountain', eras: ['primeval'], uncertain: true, modern: 'Eastern Turkey (traditional site)', summary: 'The mountains of Urartu where the ark came to rest after the flood.', refs: ['GEN 8:4'] },
  { id: 'babel', name: 'Babel', lat: 32.54, lon: 44.42, kind: 'city', eras: ['primeval'], uncertain: true, modern: 'Near Hillah, Iraq', summary: 'Site of the tower where humanity tried to make a name for itself and God confused their language.', refs: ['GEN 11:1-9'] },
  { id: 'ur', name: 'Ur', aliases: ['Ur of the Chaldeans'], lat: 30.96, lon: 46.1, kind: 'city', eras: ['patriarchs'], modern: 'Tell el-Muqayyar, Iraq', summary: "Abraham's birthplace, a great Sumerian city on the lower Euphrates.", refs: ['GEN 11:28-31', 'GEN 15:7', 'NEH 9:7'] },
  { id: 'haran', name: 'Haran', lat: 36.87, lon: 39.03, kind: 'city', eras: ['patriarchs'], modern: 'Harran, Turkey', summary: "Where Terah's family settled; Abraham was called from here, and Jacob later served Laban nearby.", refs: ['GEN 11:31-32', 'GEN 12:4-5', 'GEN 28:10'] },
  { id: 'shechem', name: 'Shechem', lat: 32.21, lon: 35.28, kind: 'city', eras: ['patriarchs', 'exodus', 'judges', 'divided', 'gospels'], modern: 'Tell Balata, Nablus', summary: 'First stop of Abraham in Canaan; site of covenant renewal under Joshua and of the kingdom’s split.', refs: ['GEN 12:6-7', 'JOS 24:1', '1KI 12:1'] },
  { id: 'bethel', name: 'Bethel', aliases: ['Luz'], lat: 31.93, lon: 35.22, kind: 'city', eras: ['patriarchs', 'judges', 'divided'], modern: 'Beitin, West Bank', summary: "Where Jacob dreamed of a stairway to heaven; later a center of Jeroboam's calf worship.", refs: ['GEN 28:10-19', '1KI 12:28-29', 'AMO 7:10-13'] },
  { id: 'hebron', name: 'Hebron', aliases: ['Mamre', 'Kiriath-arba'], lat: 31.53, lon: 35.1, kind: 'city', eras: ['patriarchs', 'exodus', 'kingdom'], modern: 'Hebron, West Bank', summary: 'Burial place of the patriarchs (cave of Machpelah) and David’s first royal capital.', refs: ['GEN 13:18', 'GEN 23:19', '2SA 2:1-4'] },
  { id: 'beersheba', name: 'Beersheba', lat: 31.25, lon: 34.79, kind: 'city', eras: ['patriarchs', 'kingdom'], modern: "Tel Be'er Sheva, Israel", summary: 'Southern well-town of Abraham and Isaac; "from Dan to Beersheba" marked the land’s extent.', refs: ['GEN 21:31-33', 'GEN 26:23-25', '1KI 19:3'] },
  { id: 'sodom', name: 'Sodom',lat: 31.84, lon: 35.67, kind: 'city', eras: ['patriarchs'], uncertain: true, modern: 'Disputed: Tall el-Hammam or the southern Dead Sea', summary: 'City of the plain where Lot lived, destroyed by fire from heaven.', refs: ['GEN 13:10-13', 'GEN 19:24-29', 'EZK 16:49-50'] },
  { id: 'moriah', name: 'Moriah', aliases: ['Mount Moriah'], lat: 31.778, lon: 35.2355, kind: 'mountain', eras: ['patriarchs', 'kingdom'], modern: 'Temple Mount, Jerusalem (traditional)', summary: 'Where Abraham was told to offer Isaac; later the site of Solomon’s temple.', refs: ['GEN 22:2', '2CH 3:1'] },
  { id: 'egypt', name: 'Egypt', lat: 29.85, lon: 31.25, kind: 'region', eras: ['patriarchs', 'exodus', 'divided', 'gospels'], modern: 'Egypt (marker at Memphis)', summary: 'Refuge in famine, house of bondage, and later refuge for the infant Jesus.', refs: ['GEN 12:10', 'GEN 46:3-4', 'EXO 1:8-14', 'MAT 2:13-15'] },
  { id: 'goshen', name: 'Goshen', aliases: ['Rameses'], lat: 30.8, lon: 31.83, kind: 'region', eras: ['patriarchs', 'exodus'], modern: 'Eastern Nile Delta', summary: "Fertile delta region where Jacob's family settled and from which the Exodus began.", refs: ['GEN 45:10', 'GEN 47:27', 'EXO 12:37'] },
  { id: 'sinai', name: 'Mount Sinai', aliases: ['Sinai', 'Horeb'], lat: 28.54, lon: 33.97, kind: 'mountain', eras: ['exodus', 'divided'], uncertain: true, modern: 'Jebel Musa (traditional); other sites proposed', summary: 'Mountain of God where Moses met God in the bush and Israel received the covenant and the Law.', refs: ['EXO 3:1-6', 'EXO 19:16-20', '1KI 19:8'] },
  { id: 'kadesh', name: 'Kadesh-barnea', aliases: ['Kadesh'], lat: 30.65, lon: 34.42, kind: 'site', eras: ['exodus'], modern: 'Ein el-Qudeirat, Sinai', summary: 'Oasis from which the twelve spies were sent; Israel’s wilderness base for decades.', refs: ['NUM 13:26', 'NUM 20:1', 'DEU 1:46'] },
  { id: 'nebo', name: 'Mount Nebo', aliases: ['Nebo', 'Pisgah'], lat: 31.77, lon: 35.73, kind: 'mountain', eras: ['exodus'], modern: 'Jordan', summary: 'From its summit Moses viewed the Promised Land before he died.', refs: ['DEU 32:49-50', 'DEU 34:1-5'] },
  { id: 'jericho', name: 'Jericho', lat: 31.87, lon: 35.44, kind: 'city', eras: ['exodus', 'divided', 'gospels'], modern: 'Tell es-Sultan', summary: 'First city taken in Canaan; later where Jesus called Zacchaeus and healed Bartimaeus.', refs: ['JOS 6:1-20', '2KI 2:4-5', 'LUK 19:1-10'] },
  { id: 'ai', name: 'Ai', lat: 31.92, lon: 35.26, kind: 'city', eras: ['patriarchs', 'exodus'], uncertain: true, modern: 'et-Tell or Khirbet el-Maqatir', summary: 'Small city where Israel was defeated because of Achan’s sin, then later captured.', refs: ['GEN 12:8', 'JOS 7:2-5', 'JOS 8:1-28'] },
  { id: 'shiloh', name: 'Shiloh', lat: 32.06, lon: 35.29, kind: 'city', eras: ['judges'], modern: 'Khirbet Seilun', summary: 'Home of the tabernacle in the period of the judges; where Hannah prayed and Samuel grew up.', refs: ['JOS 18:1', '1SA 1:3', 'JER 7:12'] },
  { id: 'bethlehem', name: 'Bethlehem', aliases: ['Ephrath', 'Ephrathah'], lat: 31.705, lon: 35.2, kind: 'city', eras: ['patriarchs', 'judges', 'kingdom', 'gospels'], modern: 'Bethlehem, West Bank', summary: 'Setting of Ruth, hometown of David, and birthplace of Jesus as foretold by Micah.', refs: ['RUT 1:19', '1SA 16:1-13', 'MIC 5:2', 'LUK 2:4-7'] },
  { id: 'elah', name: 'Valley of Elah', lat: 31.69, lon: 34.96, kind: 'site', eras: ['kingdom'], modern: 'Shephelah, Israel', summary: 'Where David defeated Goliath.', refs: ['1SA 17:2', '1SA 17:48-50'] },
  { id: 'gath', name: 'Gath', lat: 31.7, lon: 34.85, kind: 'city', eras: ['kingdom'], modern: 'Tell es-Safi', summary: 'Philistine city, home of Goliath; David later took refuge there.', refs: ['1SA 17:4', '1SA 21:10'] },
  { id: 'jerusalem', name: 'Jerusalem', aliases: ['Zion', 'Salem', 'City of David'], lat: 31.7767, lon: 35.2345, kind: 'city', eras: ['patriarchs', 'kingdom', 'divided', 'exile', 'return', 'gospels', 'church'], modern: 'Jerusalem', summary: 'City of David and of the temple; place of Jesus’ death and resurrection and the birth of the church.', refs: ['2SA 5:6-9', '1KI 8:1', 'PSA 122:1-3', 'LUK 19:41', 'ACT 2:1-5'] },
  { id: 'golgotha', name: 'Golgotha', aliases: ['Calvary', 'Place of the Skull'], lat: 31.7784, lon: 35.2296, kind: 'site', eras: ['gospels'], modern: 'Church of the Holy Sepulchre (traditional)', summary: 'Hill outside the city wall where Jesus was crucified; the tomb was nearby.', refs: ['JHN 19:17-18', 'JHN 19:41-42'] },
  { id: 'gethsemane', name: 'Gethsemane', lat: 31.7795, lon: 35.2397, kind: 'site', eras: ['gospels'], modern: 'Mount of Olives, Jerusalem', summary: 'Garden where Jesus prayed in agony and was arrested.', refs: ['MAT 26:36-46', 'MRK 14:32'] },
  { id: 'carmel', name: 'Mount Carmel', aliases: ['Carmel'], lat: 32.66, lon: 35.1, kind: 'mountain', eras: ['divided'], modern: 'Muhraqa, Israel', summary: 'Where Elijah confronted the prophets of Baal and fire fell from heaven.', refs: ['1KI 18:19-40'] },
  { id: 'samaria', name: 'Samaria', lat: 32.28, lon: 35.2, kind: 'city', eras: ['divided', 'gospels', 'church'], modern: 'Sebastia, West Bank', summary: 'Capital of the northern kingdom, built by Omri and fallen to Assyria in 722 BC.', refs: ['1KI 16:24', '2KI 17:5-6', 'ACT 8:5'] },
  { id: 'dan', name: 'Dan', aliases: ['Laish'], lat: 33.25, lon: 35.65, kind: 'city', eras: ['judges', 'divided'], modern: 'Tel Dan, Israel', summary: 'Northernmost Israelite city, where Jeroboam set up a golden calf.', refs: ['JDG 18:27-29', '1KI 12:29'] },
  { id: 'nineveh', name: 'Nineveh', lat: 36.36, lon: 43.15, kind: 'city', eras: ['divided'], modern: 'Mosul, Iraq', summary: 'Assyrian capital that repented at Jonah’s preaching, later doomed by Nahum.', refs: ['JON 3:1-10', 'NAM 1:1', '2KI 19:36'] },
  { id: 'babylon', name: 'Babylon', lat: 32.54, lon: 44.42, kind: 'city', eras: ['divided', 'exile', 'return'], modern: 'Near Hillah, Iraq', summary: 'Imperial capital of Nebuchadnezzar and place of Judah’s exile; a symbol of worldly power in Revelation.', refs: ['2KI 25:1-11', 'PSA 137:1', 'DAN 1:1-2', 'REV 18:2'] },
  { id: 'susa', name: 'Susa', aliases: ['Shushan'], lat: 32.19, lon: 48.26, kind: 'city', eras: ['exile', 'return'], modern: 'Shush, Iran', summary: 'Persian royal city; setting of Esther and where Nehemiah served as cupbearer.', refs: ['EST 1:2', 'NEH 1:1', 'DAN 8:2'] },
  { id: 'damascus', name: 'Damascus', lat: 33.51, lon: 36.29, kind: 'city', eras: ['patriarchs', 'divided', 'church'], modern: 'Damascus, Syria', summary: 'Ancient Aramean capital; Saul was converted on the road to it.', refs: ['GEN 14:15', '2KI 5:12', 'ACT 9:1-9'] },
  { id: 'tyre', name: 'Tyre',lat: 33.27, lon: 35.2, kind: 'city', eras: ['kingdom', 'divided', 'gospels', 'church'], modern: 'Sur, Lebanon', summary: 'Phoenician sea-power whose king Hiram supplied cedar for the temple; judged by Ezekiel.', refs: ['1KI 5:1-10', 'EZK 26:1-6', 'MAT 15:21'] },
  { id: 'nazareth', name: 'Nazareth', lat: 32.7, lon: 35.3, kind: 'city', eras: ['gospels'], modern: 'Nazareth, Israel', summary: 'Hometown of Jesus, where the annunciation took place and where he was rejected.', refs: ['LUK 1:26-27', 'LUK 4:16-30', 'JHN 1:46'] },
  { id: 'cana', name: 'Cana', lat: 32.75, lon: 35.34, kind: 'city', eras: ['gospels'], uncertain: true, modern: 'Kafr Kanna or Khirbet Qana', summary: 'Village where Jesus turned water into wine, his first sign.', refs: ['JHN 2:1-11', 'JHN 4:46'] },
  { id: 'capernaum', name: 'Capernaum', lat: 32.88, lon: 35.575, kind: 'city', eras: ['gospels'], modern: 'Kfar Nahum, Israel', summary: 'Fishing town on the Sea of Galilee that became the base of Jesus’ ministry.', refs: ['MAT 4:13', 'MRK 2:1-12', 'JHN 6:59'] },
  { id: 'galilee', name: 'Sea of Galilee', aliases: ['Lake of Gennesaret', 'Sea of Tiberias'], lat: 32.82, lon: 35.59, kind: 'water', eras: ['gospels'], modern: 'Lake Kinneret, Israel', summary: 'Lake where Jesus called fishermen, calmed the storm, and walked on water.', refs: ['MAT 4:18-22', 'MRK 4:35-41', 'JHN 21:1'] },
  { id: 'jordan', name: 'Jordan River', aliases: ['Jordan'], lat: 31.84, lon: 35.55, kind: 'water', eras: ['exodus', 'divided', 'gospels'], modern: 'Jordan River', summary: 'Israel crossed it on dry ground into Canaan; Naaman was cleansed and Jesus was baptized in it.', refs: ['JOS 3:14-17', '2KI 5:14', 'MAT 3:13-17'] },
  { id: 'bethany', name: 'Bethany', lat: 31.771, lon: 35.261, kind: 'city', eras: ['gospels'], modern: 'al-Eizariya, West Bank', summary: 'Home of Mary, Martha and Lazarus, whom Jesus raised from the dead.', refs: ['JHN 11:1', 'JHN 11:38-44', 'JHN 12:1-3'] },
  { id: 'emmaus', name: 'Emmaus', lat: 31.84, lon: 34.99, kind: 'city', eras: ['gospels'], uncertain: true, modern: 'Several candidate sites', summary: 'Village where the risen Jesus was recognized in the breaking of bread.', refs: ['LUK 24:13-35'] },
  { id: 'caesarea', name: 'Caesarea', lat: 32.5, lon: 34.89, kind: 'city', eras: ['church'], modern: 'Caesarea Maritima, Israel', summary: 'Roman capital of Judea where Cornelius believed and Paul was imprisoned for two years.', refs: ['ACT 10:1-48', 'ACT 23:23-24', 'ACT 25:1-12'] },
  { id: 'joppa', name: 'Joppa', lat: 32.05, lon: 34.75, kind: 'city', eras: ['divided', 'church'], modern: 'Jaffa, Tel Aviv', summary: 'Port where Jonah fled toward Tarshish and where Peter saw the vision of clean and unclean animals.', refs: ['JON 1:3', 'ACT 9:36-43', 'ACT 10:9-16'] },
  { id: 'antioch', name: 'Antioch', lat: 36.2, lon: 36.16, kind: 'city', eras: ['church'], modern: 'Antakya, Turkey', summary: 'Where disciples were first called Christians, and base for Paul’s missionary journeys.', refs: ['ACT 11:19-26', 'ACT 13:1-3', 'GAL 2:11'] },
  { id: 'tarsus', name: 'Tarsus', lat: 36.92, lon: 34.89, kind: 'city', eras: ['church'], modern: 'Tarsus, Turkey', summary: 'Birthplace of Paul, “no ordinary city” of Cilicia.', refs: ['ACT 9:11', 'ACT 21:39', 'ACT 22:3'] },
  { id: 'pisidian-antioch', name: 'Pisidian Antioch', lat: 38.31, lon: 31.19, kind: 'city', eras: ['church'], modern: 'Yalvaç, Turkey', summary: 'Galatian city where Paul preached his first recorded synagogue sermon.', refs: ['ACT 13:14-52'] },
  { id: 'ephesus', name: 'Ephesus', lat: 37.94, lon: 27.34, kind: 'city', eras: ['church'], modern: 'Near Selçuk, Turkey', summary: 'Great city of Artemis where Paul ministered for nearly three years; first of the seven churches.', refs: ['ACT 19:1-41', 'EPH 1:1', 'REV 2:1-7'] },
  { id: 'philippi', name: 'Philippi', lat: 41.01, lon: 24.29, kind: 'city', eras: ['church'], modern: 'Near Kavala, Greece', summary: 'First church in Europe: Lydia’s conversion and the jailer’s household.', refs: ['ACT 16:12-40', 'PHP 1:1-5'] },
  { id: 'thessalonica', name: 'Thessalonica', lat: 40.64, lon: 22.94, kind: 'city', eras: ['church'], modern: 'Thessaloniki, Greece', summary: 'Macedonian capital where Paul’s preaching caused a riot; recipients of his earliest letters.', refs: ['ACT 17:1-9', '1TH 1:1-10'] },
  { id: 'athens', name: 'Athens', lat: 37.97, lon: 23.72, kind: 'city', eras: ['church'], modern: 'Athens, Greece', summary: 'Where Paul addressed philosophers at the Areopagus about the “unknown god”.', refs: ['ACT 17:16-34'] },
  { id: 'corinth', name: 'Corinth', lat: 37.91, lon: 22.88, kind: 'city', eras: ['church'], modern: 'Ancient Corinth, Greece', summary: 'Prosperous port city where Paul stayed 18 months; recipient of two canonical letters.', refs: ['ACT 18:1-18', '1CO 1:2', '2CO 1:1'] },
  { id: 'malta', name: 'Malta', aliases: ['Melita'], lat: 35.9, lon: 14.45, kind: 'site', eras: ['church'], modern: 'Malta', summary: 'Island where Paul was shipwrecked on the way to Rome.', refs: ['ACT 28:1-10'] },
  { id: 'rome', name: 'Rome', lat: 41.89, lon: 12.49, kind: 'city', eras: ['church'], modern: 'Rome, Italy', summary: 'Imperial capital; Paul wrote to its church and later lived there under guard.', refs: ['ACT 28:14-31', 'ROM 1:7'] },
  { id: 'patmos', name: 'Patmos', lat: 37.31, lon: 26.55, kind: 'site', eras: ['church'], modern: 'Patmos, Greece', summary: 'Aegean island where John received the Revelation.', refs: ['REV 1:9'] },
  { id: 'cyprus', name: 'Cyprus', lat: 35.1, lon: 33.4, kind: 'region', eras: ['church'], modern: 'Cyprus', summary: 'Barnabas’s homeland; first stop of Paul’s first journey, where the proconsul believed.', refs: ['ACT 4:36', 'ACT 13:4-12'] },
];

/* Every other place the Bible names, from OpenBible.info's Bible Geocoding Data (CC BY 4.0), built
   by scripts/bake-places.mjs. Each row: id, name, other spellings, whether the name itself is an
   everyday word (so only its other spellings are linked), lat, lon, kind, uncertain, where it is
   today, summary, periods, references, and the chapters that name it. */
type GazRow = [string, string, string[], number, number | null, number | null, Place['kind'], number, string, string, EraId[], string[], string];
const GAZ = GAZETTEER as unknown as { places: GazRow[]; curated: Record<string, { chapters: string; names: string[] }> };

const GENERATED: Place[] = GAZ.places.map(([id, name, aliases, , lat, lon, kind, uncertain, modern, summary, eras, refs]) => ({
  id, name, aliases, lat: lat ?? NaN, lon: lon ?? NaN, kind, modern, summary, eras, refs,
  ...(uncertain ? { uncertain: true } : {}),
  ...(lat === null ? { unlocated: true } : {}),
  minor: true,
}));

export const PLACES: Place[] = [...CURATED, ...GENERATED];
export const PLACE_BY_ID: Record<string, Place> = Object.fromEntries(PLACES.map((p) => [p.id, p]));

/** The places named in each chapter ("ZEC 9"), with the spellings to link there. */
let byChapter: Map<string, { id: string; names: string[] }[]> | null = null;
export function placesInChapter(book: string, chapter: number) {
  if (!byChapter) {
    byChapter = new Map();
    const put = (id: string, names: string[], chapters: string) => {
      for (const c of chapters.split(' ')) {
        const m = /^(\w{3})(\d+)$/.exec(c);
        if (!m) continue;
        const key = `${m[1]} ${m[2]}`;
        if (!byChapter!.has(key)) byChapter!.set(key, []);
        byChapter!.get(key)!.push({ id, names });
      }
    };
    for (const [id, v] of Object.entries(GAZ.curated)) {
      const pl = CURATED.find((p) => p.id === id);
      put(id, [...new Set([...(pl ? [pl.name, ...(pl.aliases ?? [])] : []), ...v.names])], v.chapters);
    }
    for (const r of GAZ.places) put(r[0], r[3] ? r[2] : [r[1], ...r[2]], r[12]);
  }
  return byChapter.get(`${book} ${chapter}`) ?? [];
}

export interface Route {
  id: string;
  name: string;
  era: EraId;
  color: string;
  stops: string[]; // place ids
  ref: string;
}

export const ROUTES: Route[] = [
  { id: 'abraham', name: "Abraham's journey", era: 'patriarchs', color: '#d08a3c', stops: ['ur', 'haran', 'shechem', 'bethel', 'egypt', 'hebron'], ref: 'GEN 12:1-9' },
  { id: 'exodus', name: 'The Exodus (traditional route)', era: 'exodus', color: '#d9b13b', stops: ['goshen', 'sinai', 'kadesh', 'nebo', 'jericho'], ref: 'EXO 12:37-42' },
  { id: 'exile', name: 'Exile to Babylon', era: 'exile', color: '#6176d6', stops: ['jerusalem', 'damascus', 'haran', 'babylon'], ref: '2KI 25:8-11' },
  { id: 'paul1', name: "Paul's first journey", era: 'church', color: '#c6558f', stops: ['antioch', 'cyprus', 'pisidian-antioch', 'antioch'], ref: 'ACT 13:1-4' },
  { id: 'paul2', name: "Paul's second journey", era: 'church', color: '#a35bd0', stops: ['antioch', 'tarsus', 'philippi', 'thessalonica', 'athens', 'corinth', 'ephesus', 'caesarea', 'jerusalem'], ref: 'ACT 15:36-41' },
  { id: 'rome', name: "Paul's voyage to Rome", era: 'church', color: '#e06a6a', stops: ['caesarea', 'cyprus', 'malta', 'rome'], ref: 'ACT 27:1-2' },
];
