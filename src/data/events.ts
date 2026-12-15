import type { EraId } from './eras';
import { HISTORY_EVENTS } from './historyEvents';

export interface BibleEvent {
  id: string;
  title: string;
  /** null = undated primeval event. Uses a traditional chronology (early Exodus, Thiele for kings). */
  year: number | null;
  dateNote?: string;
  era: EraId;
  place?: string;
  people: string[];
  /** The passage that tells it. Events from outside the Bible have none. */
  ref?: string;
  summary: string;
  /** An event from outside the Bible (shown on the timeline with "Beyond the Bible"). */
  extra?: true;
  /** Where an event from outside the Bible is known from. */
  source?: string;
  /** Passages tied to an event from outside the Bible, each with how. */
  scripture?: { ref: string; note: string }[];
}

export const EVENTS: BibleEvent[] = [
  { id: 'creation', title: 'Creation', year: null, era: 'primeval', place: 'eden', people: ['adam', 'eve'], ref: 'GEN 1:1-5', summary: 'God creates the heavens and the earth and makes humanity in his image.' },
  { id: 'fall', title: 'The Fall', year: null, era: 'primeval', place: 'eden', people: ['adam', 'eve'], ref: 'GEN 3:1-15', summary: 'Adam and Eve eat the forbidden fruit; God promises the serpent-crusher.' },
  { id: 'flood', title: 'The Flood', year: null, era: 'primeval', place: 'ararat', people: ['noah', 'shem', 'ham', 'japheth'], ref: 'GEN 7:11-24', summary: 'God judges a violent world and preserves Noah’s family in the ark.' },
  { id: 'babel', title: 'Tower of Babel', year: null, era: 'primeval', place: 'babel', people: [], ref: 'GEN 11:1-9', summary: 'Humanity’s proud project ends in confused languages and scattering.' },
  { id: 'call-abraham', title: 'Call of Abraham', year: -2091, era: 'patriarchs', place: 'haran', people: ['abraham', 'sarah', 'lot'], ref: 'GEN 12:1-5', summary: 'God calls Abram to a new land with a promise of blessing for all nations.' },
  { id: 'covenant-abraham', title: 'Covenant with Abraham', year: -2081, era: 'patriarchs', place: 'hebron', people: ['abraham'], ref: 'GEN 15:1-21', summary: 'Abram believes the LORD, who counts it as righteousness and ratifies the covenant.' },
  { id: 'sodom', title: 'Sodom destroyed', year: -2067, era: 'patriarchs', place: 'sodom', people: ['lot', 'abraham'], ref: 'GEN 19:15-29', summary: 'Fire falls on the cities of the plain; Lot is rescued.' },
  { id: 'binding-isaac', title: 'Binding of Isaac', year: -2050, dateNote: 'approximate', era: 'patriarchs', place: 'moriah', people: ['abraham', 'isaac'], ref: 'GEN 22:1-14', summary: 'Abraham’s faith is tested; God provides a ram in Isaac’s place.' },
  { id: 'jacob-ladder', title: "Jacob's ladder", year: -1929, era: 'patriarchs', place: 'bethel', people: ['jacob'], ref: 'GEN 28:10-22', summary: 'Fleeing Esau, Jacob dreams of a stairway between heaven and earth.' },
  { id: 'joseph-sold', title: 'Joseph sold into slavery', year: -1898, era: 'patriarchs', place: 'egypt', people: ['joseph-patriarch', 'judah', 'reuben'], ref: 'GEN 37:23-28', summary: 'Jealous brothers sell Joseph to traders bound for Egypt.' },
  { id: 'to-egypt', title: 'Jacob’s family enters Egypt', year: -1876, era: 'patriarchs', place: 'goshen', people: ['jacob', 'joseph-patriarch'], ref: 'GEN 46:1-7', summary: 'Seventy souls settle in Goshen to survive the famine.' },
  { id: 'burning-bush', title: 'The burning bush', year: -1446, era: 'exodus', place: 'sinai', people: ['moses'], ref: 'EXO 3:1-14', summary: 'God reveals his name, “I AM WHO I AM,” and sends Moses to Pharaoh.' },
  { id: 'exodus', title: 'The Exodus', year: -1446, dateNote: 'Early date; a 13th-century date (c. 1260 BC) is also widely held.', era: 'exodus', place: 'goshen', people: ['moses', 'aaron', 'pharaoh'], ref: 'EXO 12:29-42', summary: 'After the Passover, Israel leaves Egypt and crosses the sea.' },
  { id: 'sinai', title: 'Covenant at Sinai', year: -1446, era: 'exodus', place: 'sinai', people: ['moses', 'aaron'], ref: 'EXO 19:3-8', summary: 'Israel becomes a kingdom of priests and receives the Ten Commandments.' },
  { id: 'spies', title: 'Twelve spies at Kadesh', year: -1444, era: 'exodus', place: 'kadesh', people: ['joshua', 'caleb', 'moses'], ref: 'NUM 14:1-10', summary: 'Israel refuses to enter Canaan and is sentenced to forty years’ wandering.' },
  { id: 'moses-dies', title: 'Death of Moses', year: -1406, era: 'exodus', place: 'nebo', people: ['moses', 'joshua'], ref: 'DEU 34:1-9', summary: 'Moses views the land from Nebo and dies; Joshua succeeds him.' },
  { id: 'jericho', title: 'Fall of Jericho', year: -1406, era: 'exodus', place: 'jericho', people: ['joshua', 'rahab'], ref: 'JOS 6:15-25', summary: 'The walls fall after seven days of marching; Rahab’s household is spared.' },
  { id: 'deborah', title: 'Deborah and Barak', year: -1230, dateNote: 'approximate', era: 'judges', people: ['deborah', 'barak'], ref: 'JDG 4:4-16', summary: 'Israel routs Sisera’s chariots at the Kishon.' },
  { id: 'gideon', title: "Gideon's 300", year: -1170, dateNote: 'approximate', era: 'judges', people: ['gideon'], ref: 'JDG 7:16-22', summary: 'Trumpets, jars and torches throw Midian into panic.' },
  { id: 'samson', title: 'Samson’s death', year: -1075, dateNote: 'approximate', era: 'judges', people: ['samson', 'delilah'], ref: 'JDG 16:23-30', summary: 'Blinded Samson pulls down the temple of Dagon.' },
  { id: 'ruth', title: 'Ruth and Boaz', year: -1120, dateNote: 'approximate', era: 'judges', place: 'bethlehem', people: ['ruth', 'boaz', 'naomi'], ref: 'RUT 4:9-17', summary: 'A Moabite widow is redeemed and becomes great-grandmother of David.' },
  { id: 'saul-anointed', title: 'Saul anointed king', year: -1050, era: 'kingdom', people: ['samuel', 'saul'], ref: '1SA 10:1', summary: 'Israel asks for a king like the nations; Samuel anoints Saul.' },
  { id: 'goliath', title: 'David and Goliath', year: -1025, dateNote: 'approximate', era: 'kingdom', place: 'elah', people: ['david', 'goliath', 'saul'], ref: '1SA 17:41-51', summary: 'A shepherd boy fells the Philistine champion in the name of the LORD.' },
  { id: 'david-jerusalem', title: 'David takes Jerusalem', year: -1003, era: 'kingdom', place: 'jerusalem', people: ['david'], ref: '2SA 5:6-10', summary: 'David captures the Jebusite stronghold and makes it his capital.' },
  { id: 'davidic-covenant', title: 'Covenant with David', year: -1000, dateNote: 'approximate', era: 'kingdom', place: 'jerusalem', people: ['david', 'nathan'], ref: '2SA 7:8-16', summary: 'God promises David a house and a throne established forever.' },
  { id: 'temple', title: "Solomon's temple built", year: -966, era: 'kingdom', place: 'jerusalem', people: ['solomon'], ref: '1KI 6:1', summary: 'In the 480th year after the Exodus, construction of the temple begins.' },
  { id: 'division', title: 'The kingdom divides', year: -931, era: 'divided', place: 'shechem', people: ['rehoboam', 'jeroboam'], ref: '1KI 12:16-20', summary: 'Ten tribes reject Rehoboam and crown Jeroboam.' },
  { id: 'carmel', title: 'Elijah on Mount Carmel', year: -860, dateNote: 'approximate', era: 'divided', place: 'carmel', people: ['elijah', 'ahab'], ref: '1KI 18:36-39', summary: 'Fire from heaven vindicates the LORD over Baal.' },
  { id: 'jonah', title: 'Jonah preaches at Nineveh', year: -770, dateNote: 'approximate', era: 'divided', place: 'nineveh', people: ['jonah'], ref: 'JON 3:1-10', summary: 'The great Assyrian city repents in sackcloth.' },
  { id: 'isaiah-call', title: "Isaiah's vision", year: -740, era: 'divided', place: 'jerusalem', people: ['isaiah'], ref: 'ISA 6:1-8', summary: 'In the year King Uzziah died, Isaiah sees the LORD enthroned.' },
  { id: 'samaria-falls', title: 'Fall of Samaria', year: -722, era: 'divided', place: 'samaria', people: [], ref: '2KI 17:5-18', summary: 'Assyria deports the northern kingdom.' },
  { id: 'sennacherib', title: "Sennacherib's siege lifted", year: -701, era: 'divided', place: 'jerusalem', people: ['hezekiah', 'isaiah'], ref: '2KI 19:32-36', summary: 'Jerusalem is delivered from the Assyrian army.' },
  { id: 'josiah', title: "Josiah's reform", year: -622, era: 'divided', place: 'jerusalem', people: ['josiah'], ref: '2KI 22:8-13', summary: 'The Book of the Law is found in the temple and covenant is renewed.' },
  { id: 'daniel-taken', title: 'Daniel taken to Babylon', year: -605, era: 'exile', place: 'babylon', people: ['daniel', 'nebuchadnezzar'], ref: 'DAN 1:1-7', summary: 'Nobles of Judah, including Daniel, are deported.' },
  { id: 'jerusalem-falls', title: 'Fall of Jerusalem', year: -586, era: 'exile', place: 'jerusalem', people: ['nebuchadnezzar', 'jeremiah'], ref: '2KI 25:8-12', summary: 'Babylon burns the temple and exiles the people.' },
  { id: 'cyrus-decree', title: "Cyrus's decree", year: -538, era: 'return', place: 'babylon', people: ['cyrus'], ref: 'EZR 1:1-4', summary: 'The Persian king permits the exiles to return and rebuild.' },
  { id: 'second-temple', title: 'Second temple completed', year: -516, era: 'return', place: 'jerusalem', people: [], ref: 'EZR 6:14-16', summary: 'The rebuilt house of God is dedicated with joy.' },
  { id: 'esther', title: 'Esther saves her people', year: -474, era: 'return', place: 'susa', people: ['esther', 'mordecai'], ref: 'EST 7:1-6', summary: 'Haman’s plot is exposed; the feast of Purim is instituted.' },
  { id: 'ezra-returns', title: 'Ezra returns', year: -458, era: 'return', place: 'jerusalem', people: ['ezra'], ref: 'EZR 7:6-10', summary: 'The scribe arrives to teach the Law in Israel.' },
  { id: 'walls', title: 'Jerusalem’s walls rebuilt', year: -445, era: 'return', place: 'jerusalem', people: ['nehemiah'], ref: 'NEH 6:15-16', summary: 'The wall is finished in fifty-two days.' },
  { id: 'nativity', title: 'Birth of Jesus', year: -5, dateNote: 'c. 6–4 BC, before the death of Herod the Great', era: 'gospels', place: 'bethlehem', people: ['jesus', 'mary', 'joseph-carpenter'], ref: 'LUK 2:1-20', summary: 'The Savior is born in the city of David and laid in a manger.' },
  { id: 'magi', title: 'Visit of the Magi; flight to Egypt', year: -4, era: 'gospels', place: 'bethlehem', people: ['jesus', 'herod-great', 'joseph-carpenter'], ref: 'MAT 2:1-15', summary: 'Wise men worship the child; Joseph flees with his family.' },
  { id: 'baptism', title: 'Baptism of Jesus', year: 27, dateNote: 'c. AD 27–29', era: 'gospels', place: 'jordan', people: ['jesus', 'john-baptist'], ref: 'MAT 3:13-17', summary: 'The Spirit descends and the Father declares, “This is my beloved Son.”' },
  { id: 'cana', title: 'Water into wine', year: 27, era: 'gospels', place: 'cana', people: ['jesus', 'mary'], ref: 'JHN 2:1-11', summary: 'The first of Jesus’ signs reveals his glory.' },
  { id: 'sermon', title: 'Sermon on the Mount', year: 28, era: 'gospels', place: 'capernaum', people: ['jesus'], ref: 'MAT 5:1-12', summary: 'Jesus teaches the Beatitudes and the ethics of the kingdom.' },
  { id: 'storm', title: 'Jesus calms the storm', year: 28, era: 'gospels', place: 'galilee', people: ['jesus', 'peter'], ref: 'MRK 4:35-41', summary: '“Who then is this, that even the wind and the sea obey him?”' },
  { id: 'confession', title: "Peter's confession", year: 29, era: 'gospels', people: ['peter', 'jesus'], ref: 'MAT 16:13-20', summary: '“You are the Christ, the Son of the living God.”' },
  { id: 'lazarus', title: 'Raising of Lazarus', year: 30, era: 'gospels', place: 'bethany', people: ['jesus', 'lazarus', 'martha', 'mary-bethany'], ref: 'JHN 11:38-44', summary: '“I am the resurrection and the life.”' },
  { id: 'crucifixion', title: 'Crucifixion', year: 30, dateNote: 'AD 30 or 33', era: 'gospels', place: 'golgotha', people: ['jesus', 'pilate', 'caiaphas', 'john-apostle', 'mary'], ref: 'JHN 19:16-30', summary: 'Jesus is crucified under Pontius Pilate: “It is finished.”' },
  { id: 'resurrection', title: 'Resurrection', year: 30, dateNote: 'AD 30 or 33', era: 'gospels', place: 'golgotha', people: ['jesus', 'mary-magdalene', 'peter'], ref: 'JHN 20:1-18', summary: 'The tomb is empty; Jesus appears to Mary Magdalene and the disciples.' },
  { id: 'pentecost', title: 'Pentecost', year: 30, era: 'church', place: 'jerusalem', people: ['peter'], ref: 'ACT 2:1-13', summary: 'The Spirit is poured out and three thousand are baptized.' },
  { id: 'stephen', title: 'Stephen martyred', year: 34, dateNote: 'approximate', era: 'church', place: 'jerusalem', people: ['stephen', 'paul'], ref: 'ACT 7:54-60', summary: 'The first martyr sees the Son of Man standing at God’s right hand.' },
  { id: 'damascus', title: "Saul's conversion", year: 35, dateNote: 'approximate', era: 'church', place: 'damascus', people: ['paul', 'jesus'], ref: 'ACT 9:1-9', summary: 'The persecutor is struck blind by the risen Christ.' },
  { id: 'cornelius', title: 'Cornelius receives the Spirit', year: 40, dateNote: 'approximate', era: 'church', place: 'caesarea', people: ['peter'], ref: 'ACT 10:44-48', summary: 'Gentiles receive the Spirit and are baptized.' },
  { id: 'first-journey', title: "Paul's first journey", year: 47, era: 'church', place: 'antioch', people: ['paul', 'barnabas'], ref: 'ACT 13:1-4', summary: 'Barnabas and Saul are sent out by the Spirit.' },
  { id: 'council', title: 'Council of Jerusalem', year: 49, era: 'church', place: 'jerusalem', people: ['james-brother', 'peter', 'paul', 'barnabas'], ref: 'ACT 15:6-21', summary: 'Gentile believers need not be circumcised to be saved.' },
  { id: 'philippi', title: 'The gospel reaches Europe', year: 50, era: 'church', place: 'philippi', people: ['paul', 'silas', 'lydia', 'luke'], ref: 'ACT 16:11-15', summary: 'Lydia is baptized; later the jailer believes.' },
  { id: 'areopagus', title: 'Paul at the Areopagus', year: 51, era: 'church', place: 'athens', people: ['paul'], ref: 'ACT 17:22-31', summary: 'Paul proclaims the “unknown god” who raised Jesus from the dead.' },
  { id: 'ephesus', title: 'Paul in Ephesus', year: 53, era: 'church', place: 'ephesus', people: ['paul', 'priscilla', 'aquila'], ref: 'ACT 19:8-10', summary: 'Two years of teaching spread the word throughout Asia.' },
  { id: 'shipwreck', title: 'Shipwreck on Malta', year: 59, era: 'church', place: 'malta', people: ['paul', 'luke'], ref: 'ACT 27:39-44', summary: 'All 276 aboard reach shore safely.' },
  { id: 'rome', title: 'Paul in Rome', year: 60, era: 'church', place: 'rome', people: ['paul'], ref: 'ACT 28:16-31', summary: 'Two years under house arrest, preaching boldly and without hindrance.' },
  { id: 'patmos', title: 'Revelation on Patmos', year: 95, dateNote: 'Or c. AD 68', era: 'church', place: 'patmos', people: ['john-apostle'], ref: 'REV 1:9-11', summary: 'John is commanded to write what he sees to seven churches.' },
];

/** The Bible's events and the history around them. */
export const ALL_EVENTS: BibleEvent[] = [...EVENTS, ...HISTORY_EVENTS];
export const EVENT_BY_ID: Record<string, BibleEvent> = Object.fromEntries(ALL_EVENTS.map((e) => [e.id, e]));
