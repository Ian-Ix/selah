import type { EraId } from './eras';

export interface Person {
  id: string;
  name: string;
  /** Extra names linked everywhere in the text. */
  aliases?: string[];
  /** Names that are ambiguous, linked only inside these books / chapters ("MAT", "MAT:1-2"). */
  contextual?: { text: string; in: string[] }[];
  /** Set when the primary name itself is ambiguous and must not be linked globally. */
  ambiguous?: boolean;
  era: EraId;
  when?: string;
  place?: string; // place id
  summary: string;
  refs: string[];
  /** From the full index of everyone named (src/data/people-all.json), not hand-written. */
  minor?: boolean;
  /** Verses naming them. */
  n?: number;
  g?: "M" | "F";
  /** Tribe, for those the index places in one. */
  group?: string;
  /** The spellings the BSB uses for them (from the full index). */
  names?: string[];
  /** Other translations' spellings: [spelling, "KJV ASV …"]. */
  alt?: [string, string][];
}

export const PEOPLE: Person[] = [
  // Primeval
  { id: 'adam', name: 'Adam', era: 'primeval', place: 'eden', summary: 'The first man, formed from the dust and placed in Eden; his disobedience brought sin and death into the world.', refs: ['GEN 2:7', 'GEN 3:17-19', 'ROM 5:12-14', '1CO 15:22'] },
  { id: 'eve', name: 'Eve', era: 'primeval', place: 'eden', summary: '“Mother of all the living,” formed from Adam’s side; deceived by the serpent.', refs: ['GEN 2:21-23', 'GEN 3:1-6', 'GEN 3:20'] },
  { id: 'cain', name: 'Cain', era: 'primeval', summary: 'Firstborn son of Adam and Eve; murdered his brother out of jealousy.', refs: ['GEN 4:1-16', '1JN 3:12'] },
  { id: 'abel', name: 'Abel', era: 'primeval', summary: 'Shepherd whose offering God accepted; the first martyr.', refs: ['GEN 4:2-8', 'HEB 11:4', 'MAT 23:35'] },
  { id: 'seth', name: 'Seth', era: 'primeval', summary: 'Son given in place of Abel; through his line people began to call on the LORD.', refs: ['GEN 4:25-26', 'GEN 5:3'] },
  { id: 'enoch', name: 'Enoch', era: 'primeval', summary: 'Walked with God and “was no more, because God took him.”', refs: ['GEN 5:21-24', 'HEB 11:5', 'JUD 1:14'] },
  { id: 'methuselah', name: 'Methuselah', era: 'primeval', summary: 'Son of Enoch; the longest-lived person recorded (969 years).', refs: ['GEN 5:21-27'] },
  { id: 'noah', name: 'Noah', era: 'primeval', place: 'ararat', summary: 'Righteous man who built the ark; recipient of God’s covenant never again to flood the earth.', refs: ['GEN 6:9-22', 'GEN 9:8-17', 'HEB 11:7'] },
  { id: 'shem', name: 'Shem', era: 'primeval', summary: 'Son of Noah, ancestor of Abraham and the Semitic peoples.', refs: ['GEN 9:26', 'GEN 11:10'] },
  { id: 'ham', name: 'Ham', era: 'primeval', summary: 'Son of Noah, father of Canaan, Egypt (Mizraim) and Cush.', refs: ['GEN 9:22-25', 'GEN 10:6'] },
  { id: 'japheth', name: 'Japheth', era: 'primeval', summary: 'Son of Noah whose descendants spread to the coastlands.', refs: ['GEN 9:27', 'GEN 10:2-5'] },
  // Patriarchs
  { id: 'terah', name: 'Terah', era: 'patriarchs', place: 'ur', summary: 'Father of Abraham; led his family from Ur toward Canaan but settled in Haran.', refs: ['GEN 11:26-32', 'JOS 24:2'] },
  { id: 'abraham', name: 'Abraham', aliases: ['Abram'], era: 'patriarchs', when: 'c. 2166–1991 BC', place: 'hebron', summary: 'Called from Ur to Canaan, promised land, offspring and blessing for all nations; the father of the faithful.', refs: ['GEN 12:1-3', 'GEN 15:6', 'GEN 22:1-18', 'ROM 4:16-22', 'HEB 11:8-12'] },
  { id: 'sarah', name: 'Sarah', aliases: ['Sarai'], era: 'patriarchs', place: 'hebron', summary: 'Wife of Abraham who bore Isaac in old age, as God promised.', refs: ['GEN 17:15-19', 'GEN 21:1-7', 'HEB 11:11'] },
  { id: 'hagar', name: 'Hagar', era: 'patriarchs', summary: 'Egyptian servant of Sarah and mother of Ishmael; she named God “the One who sees me.”', refs: ['GEN 16:1-13', 'GEN 21:9-21', 'GAL 4:24-25'] },
  { id: 'lot', name: 'Lot', era: 'patriarchs', place: 'sodom', summary: 'Abraham’s nephew who settled near Sodom and was rescued from its destruction.', refs: ['GEN 13:5-12', 'GEN 19:15-29', '2PE 2:7'] },
  { id: 'melchizedek', name: 'Melchizedek', era: 'patriarchs', place: 'jerusalem', summary: 'King of Salem and priest of God Most High who blessed Abraham; a type of Christ’s priesthood.', refs: ['GEN 14:18-20', 'PSA 110:4', 'HEB 7:1-3'] },
  { id: 'ishmael', name: 'Ishmael', ambiguous: true, contextual: [{ text: 'Ishmael', in: ['GEN', '1CH:1'] }], era: 'patriarchs', summary: 'Son of Abraham and Hagar; God promised to make him a great nation.', refs: ['GEN 16:11-12', 'GEN 17:20', 'GEN 21:13'] },
  { id: 'isaac', name: 'Isaac', era: 'patriarchs', when: 'c. 2066–1886 BC', place: 'beersheba', summary: 'Child of promise, nearly offered on Moriah; heir of the Abrahamic covenant.', refs: ['GEN 21:1-3', 'GEN 22:1-14', 'GEN 26:2-5'] },
  { id: 'rebekah', name: 'Rebekah', era: 'patriarchs', place: 'haran', summary: 'Wife of Isaac, mother of Esau and Jacob.', refs: ['GEN 24:15-67', 'GEN 25:21-28', 'GEN 27:5-17'] },
  { id: 'laban', name: 'Laban', era: 'patriarchs', place: 'haran', summary: 'Rebekah’s brother in Haran; father of Leah and Rachel, who outwitted and was outwitted by Jacob.', refs: ['GEN 24:29', 'GEN 29:15-30', 'GEN 31:1-55'] },
  { id: 'esau', name: 'Esau', era: 'patriarchs', summary: 'Firstborn twin of Isaac who sold his birthright; ancestor of Edom.', refs: ['GEN 25:25-34', 'GEN 33:1-4', 'HEB 12:16-17'] },
  { id: 'jacob', name: 'Jacob', era: 'patriarchs', when: 'c. 2006–1859 BC', place: 'bethel', summary: 'Grandson of Abraham, renamed Israel after wrestling with God; father of the twelve tribes.', refs: ['GEN 25:26', 'GEN 28:10-22', 'GEN 32:24-30', 'GEN 49:1-28'] },
  { id: 'leah', name: 'Leah', era: 'patriarchs', summary: 'Jacob’s first wife, mother of Judah and Levi (and so of kings and priests).', refs: ['GEN 29:16-35', 'GEN 49:31', 'RUT 4:11'] },
  { id: 'rachel', name: 'Rachel', era: 'patriarchs', place: 'bethlehem', summary: 'Jacob’s beloved wife, mother of Joseph and Benjamin; died near Bethlehem.', refs: ['GEN 29:9-20', 'GEN 35:16-20', 'JER 31:15', 'MAT 2:18'] },
  { id: 'reuben', name: 'Reuben', era: 'patriarchs', summary: 'Jacob’s firstborn, who tried to rescue Joseph from his brothers.', refs: ['GEN 29:32', 'GEN 37:21-22', 'GEN 49:3-4'] },
  { id: 'levi', name: 'Levi', ambiguous: true, contextual: [{ text: 'Levi', in: ['GEN', 'EXO', 'NUM', 'DEU', 'MAL', 'HEB:7'] }], era: 'patriarchs', summary: 'Third son of Jacob; ancestor of the priestly tribe, Moses and Aaron.', refs: ['GEN 29:34', 'GEN 34:25', 'EXO 6:16-20'] },
  { id: 'judah', name: 'Judah', contextual: [{ text: 'Judah', in: ['GEN'] }], ambiguous: true, era: 'patriarchs', summary: 'Fourth son of Jacob who received the royal promise: “the scepter shall not depart from Judah.”', refs: ['GEN 29:35', 'GEN 44:18-34', 'GEN 49:8-10'] },
  { id: 'tamar', name: 'Tamar', contextual: [{ text: 'Tamar', in: ['GEN:38', 'RUT', 'MAT:1'] }], ambiguous: true, era: 'patriarchs', summary: 'Judah’s daughter-in-law who secured her right to an heir; named in Jesus’ genealogy.', refs: ['GEN 38:6-30', 'MAT 1:3'] },
  { id: 'perez', name: 'Perez', era: 'patriarchs', summary: 'Son of Judah and Tamar, ancestor of Boaz and David.', refs: ['GEN 38:29', 'RUT 4:18'] },
  { id: 'joseph-patriarch', name: 'Joseph', ambiguous: true, contextual: [{ text: 'Joseph', in: ['GEN', 'EXO:1', 'EXO:13', 'PSA:105', 'HEB:11', 'ACT:7'] }], era: 'patriarchs', when: 'c. 1915–1805 BC', place: 'egypt', summary: 'Favorite son of Jacob, sold into slavery, raised to rule Egypt and save his family from famine.', refs: ['GEN 37:3-28', 'GEN 41:39-44', 'GEN 50:19-21'] },
  { id: 'benjamin', name: 'Benjamin', contextual: [{ text: 'Benjamin', in: ['GEN'] }], ambiguous: true, era: 'patriarchs', summary: 'Youngest son of Jacob and Rachel; ancestor of Saul and of the apostle Paul.', refs: ['GEN 35:18', 'GEN 43:29', 'PHP 3:5'] },
  { id: 'job', name: 'Job', era: 'patriarchs', summary: 'Blameless man of Uz whose suffering raises the question of why the righteous suffer.', refs: ['JOB 1:1-22', 'JOB 42:1-6', 'JAS 5:11'] },
  // Exodus & conquest
  { id: 'moses', name: 'Moses', era: 'exodus', when: 'c. 1526–1406 BC', place: 'sinai', summary: 'Levite raised in Pharaoh’s court; led Israel out of Egypt and mediated the covenant at Sinai.', refs: ['EXO 2:1-10', 'EXO 3:1-14', 'EXO 20:1-21', 'DEU 34:10-12', 'HEB 11:23-29'] },
  { id: 'aaron', name: 'Aaron', era: 'exodus', place: 'sinai', summary: 'Moses’ brother and spokesman; Israel’s first high priest.', refs: ['EXO 4:14-16', 'EXO 28:1', 'EXO 32:1-6', 'HEB 5:4'] },
  { id: 'miriam', name: 'Miriam', era: 'exodus', summary: 'Sister of Moses and Aaron; prophetess who led Israel in song at the sea.', refs: ['EXO 15:20-21', 'NUM 12:1-15', 'MIC 6:4'] },
  { id: 'pharaoh', name: 'Pharaoh', contextual: [{ text: 'Pharaoh', in: ['EXO'] }], ambiguous: true, era: 'exodus', place: 'egypt', summary: 'The unnamed king of Egypt who refused to let Israel go and was humbled by the plagues.', refs: ['EXO 5:1-2', 'EXO 9:13-16', 'ROM 9:17'] },
  { id: 'jethro', name: 'Jethro', contextual: [{ text: 'Reuel', in: ['EXO:2'] }], era: 'exodus', summary: 'Priest of Midian, father-in-law of Moses, who advised him to share the burden of judging.', refs: ['EXO 2:16-21', 'EXO 18:1-27'] },
  { id: 'zipporah', name: 'Zipporah', era: 'exodus', summary: 'Wife of Moses, daughter of Jethro.', refs: ['EXO 2:21-22', 'EXO 4:24-26'] },
  { id: 'joshua', name: 'Joshua', era: 'exodus', place: 'jericho', summary: 'Moses’ aide and successor who led Israel into Canaan.', refs: ['EXO 17:9-13', 'NUM 14:6-9', 'JOS 1:1-9', 'JOS 24:15'] },
  { id: 'caleb', name: 'Caleb', era: 'exodus', place: 'hebron', summary: 'Faithful spy who, with Joshua, urged Israel to trust God; later received Hebron.', refs: ['NUM 13:30', 'NUM 14:24', 'JOS 14:6-14'] },
  { id: 'rahab', name: 'Rahab', ambiguous: true, contextual: [{ text: 'Rahab', in: ['JOS', 'MAT:1', 'HEB:11', 'JAS:2'] }], era: 'exodus', place: 'jericho', summary: 'Woman of Jericho who hid the spies; commended for faith and named in Jesus’ genealogy.', refs: ['JOS 2:1-21', 'JOS 6:25', 'HEB 11:31', 'MAT 1:5'] },
  // Judges
  { id: 'deborah', name: 'Deborah', era: 'judges', summary: 'Prophetess and judge who summoned Barak to defeat Sisera.', refs: ['JDG 4:4-10', 'JDG 5:1-31'] },
  { id: 'barak', name: 'Barak', era: 'judges', summary: 'Commander who, at Deborah’s word, routed the army of Sisera.', refs: ['JDG 4:6-16', 'HEB 11:32'] },
  { id: 'gideon', name: 'Gideon', aliases: ['Jerubbaal'], era: 'judges', summary: 'Reluctant deliverer who defeated Midian with 300 men.', refs: ['JDG 6:11-16', 'JDG 7:19-22', 'HEB 11:32'] },
  { id: 'samson', name: 'Samson', era: 'judges', summary: 'Nazirite judge of great strength, betrayed by Delilah, who died bringing down the Philistine temple.', refs: ['JDG 13:24-25', 'JDG 16:4-30', 'HEB 11:32'] },
  { id: 'delilah', name: 'Delilah', era: 'judges', summary: 'Woman who betrayed Samson’s secret to the Philistines.', refs: ['JDG 16:4-21'] },
  { id: 'naomi', name: 'Naomi', era: 'judges', place: 'bethlehem', summary: 'Widow of Bethlehem who returned from Moab with her daughter-in-law Ruth.', refs: ['RUT 1:1-22', 'RUT 4:14-17'] },
  { id: 'ruth', name: 'Ruth', era: 'judges', place: 'bethlehem', summary: 'Moabite widow whose loyalty to Naomi and to Israel’s God brought her into David’s line.', refs: ['RUT 1:16-17', 'RUT 4:13', 'MAT 1:5'] },
  { id: 'boaz', name: 'Boaz', era: 'judges', place: 'bethlehem', summary: 'Kinsman-redeemer who married Ruth; great-grandfather of David.', refs: ['RUT 2:1-12', 'RUT 4:9-13'] },
  { id: 'obed', name: 'Obed', era: 'judges', summary: 'Son of Boaz and Ruth; grandfather of David.', refs: ['RUT 4:17', 'MAT 1:5'] },
  { id: 'jesse', name: 'Jesse', era: 'kingdom', place: 'bethlehem', summary: 'Father of David; the “stump of Jesse” became a messianic image.', refs: ['1SA 16:1-13', 'ISA 11:1', 'ROM 15:12'] },
  { id: 'hannah', name: 'Hannah', era: 'judges', place: 'shiloh', summary: 'Barren woman whose prayer for a son was answered with Samuel; her song anticipates Mary’s.', refs: ['1SA 1:9-20', '1SA 2:1-10'] },
  { id: 'eli', name: 'Eli', ambiguous: true, contextual: [{ text: 'Eli', in: ['1SA', '1KI:2'] }], era: 'judges', place: 'shiloh', summary: 'Priest at Shiloh who raised the boy Samuel.', refs: ['1SA 1:9', '1SA 3:1-18', '1SA 4:18'] },
  { id: 'samuel', name: 'Samuel', era: 'kingdom', place: 'shiloh', summary: 'Last judge and a prophet; anointed both Saul and David.', refs: ['1SA 3:19-21', '1SA 8:4-22', '1SA 16:13'] },
  // Kingdom
  { id: 'saul', name: 'Saul', contextual: [{ text: 'Saul', in: ['1SA', '2SA', '1CH'] }], ambiguous: true, era: 'kingdom', summary: 'First king of Israel, from Benjamin; rejected for disobedience.', refs: ['1SA 10:1', '1SA 15:22-23', '1SA 31:1-6'] },
  { id: 'jonathan', name: 'Jonathan', contextual: [{ text: 'Jonathan', in: ['1SA', '2SA:1', '2SA:9'] }], ambiguous: true, era: 'kingdom', summary: 'Son of Saul and loyal friend of David.', refs: ['1SA 18:1-4', '1SA 20:16-17', '2SA 1:25-26'] },
  { id: 'david', name: 'David', era: 'kingdom', when: 'reigned c. 1010–970 BC', place: 'jerusalem', summary: 'Shepherd, psalmist and king “after God’s own heart”; recipient of the covenant of an everlasting throne.', refs: ['1SA 16:7-13', '2SA 7:12-16', 'PSA 51:1-4', 'ACT 13:22'] },
  { id: 'goliath', name: 'Goliath', era: 'kingdom', place: 'gath', summary: 'Philistine champion of Gath slain by David.', refs: ['1SA 17:4-11', '1SA 17:45-51'] },
  { id: 'bathsheba', name: 'Bathsheba', era: 'kingdom', place: 'jerusalem', summary: 'Wife of Uriah taken by David; mother of Solomon.', refs: ['2SA 11:2-5', '1KI 1:11-31', 'MAT 1:6'] },
  { id: 'uriah', name: 'Uriah', ambiguous: true, contextual: [{ text: 'Uriah', in: ['2SA', '1KI:15', 'MAT:1'] }], era: 'kingdom', summary: 'Hittite soldier of integrity whose death David arranged.', refs: ['2SA 11:6-17', 'MAT 1:6'] },
  { id: 'nathan', name: 'Nathan', contextual: [{ text: 'Nathan', in: ['2SA', '1KI:1', '1CH:17', 'PSA:51'] }], ambiguous: true, era: 'kingdom', summary: 'Prophet who delivered the Davidic covenant and confronted David’s sin.', refs: ['2SA 7:1-17', '2SA 12:1-14'] },
  { id: 'absalom', name: 'Absalom', era: 'kingdom', summary: 'David’s son who led a rebellion and died in it.', refs: ['2SA 15:1-14', '2SA 18:9-15', '2SA 18:33'] },
  { id: 'solomon', name: 'Solomon', era: 'kingdom', when: 'reigned c. 970–931 BC', place: 'jerusalem', summary: 'Son of David renowned for wisdom; built the temple, yet turned to other gods in old age.', refs: ['1KI 3:5-14', '1KI 6:1', '1KI 11:1-13', 'MAT 6:29'] },
  // Divided kingdom
  { id: 'rehoboam', name: 'Rehoboam', era: 'divided', place: 'jerusalem', summary: 'Solomon’s son whose harshness split the kingdom.', refs: ['1KI 12:1-20'] },
  { id: 'jeroboam', name: 'Jeroboam', era: 'divided', place: 'shechem', summary: 'First king of the northern kingdom, who set up golden calves at Bethel and Dan.', refs: ['1KI 11:26-40', '1KI 12:25-33'] },
  { id: 'ahab', name: 'Ahab', era: 'divided', place: 'samaria', summary: 'King of Israel who, with Jezebel, promoted Baal worship.', refs: ['1KI 16:29-33', '1KI 21:1-29'] },
  { id: 'jezebel', name: 'Jezebel', era: 'divided', place: 'samaria', summary: 'Phoenician queen who persecuted the prophets of the LORD.', refs: ['1KI 16:31', '1KI 19:1-2', '2KI 9:30-37', 'REV 2:20'] },
  { id: 'elijah', name: 'Elijah', aliases: ['Elias'], era: 'divided', place: 'carmel', summary: 'Prophet who confronted Baal on Carmel and was taken up in a whirlwind; appeared at the Transfiguration.', refs: ['1KI 17:1', '1KI 18:36-39', '2KI 2:11', 'MAL 4:5', 'MAT 17:3'] },
  { id: 'elisha', name: 'Elisha', era: 'divided', place: 'jericho', summary: 'Elijah’s successor who received a double portion of his spirit.', refs: ['1KI 19:19-21', '2KI 2:9-15', '2KI 5:1-14'] },
  { id: 'jonah', name: 'Jonah', era: 'divided', place: 'nineveh', summary: 'Prophet who fled God’s call, was swallowed by a great fish, and preached to Nineveh.', refs: ['JON 1:1-17', 'JON 3:1-10', 'MAT 12:39-41'] },
  { id: 'isaiah', name: 'Isaiah', aliases: ['Esaias'], era: 'divided', place: 'jerusalem', summary: 'Prophet of Judah who saw the LORD high and lifted up and foretold the Servant who would suffer.', refs: ['ISA 6:1-8', 'ISA 53:3-6', 'LUK 4:17-21'] },
  { id: 'micah', name: 'Micah', contextual: [{ text: 'Micah', in: ['MIC', 'JER:26'] }], ambiguous: true, era: 'divided', summary: 'Prophet from Moresheth, contemporary of Isaiah, who foretold a ruler from Bethlehem “whose origin is from of old.”', refs: ['MIC 1:1', 'MIC 5:2', 'MIC 6:8', 'MAT 2:5-6'] },
  { id: 'hezekiah', name: 'Hezekiah', era: 'divided', place: 'jerusalem', summary: 'Reforming king of Judah delivered from Sennacherib’s siege.', refs: ['2KI 18:1-7', '2KI 19:14-19', '2KI 20:1-6'] },
  { id: 'josiah', name: 'Josiah', era: 'divided', place: 'jerusalem', summary: 'Boy king who found the Book of the Law and led sweeping reforms.', refs: ['2KI 22:1-2', '2KI 22:8-13', '2KI 23:1-25'] },
  { id: 'jeremiah', name: 'Jeremiah', aliases: ['Jeremias'], era: 'divided', place: 'jerusalem', summary: 'The “weeping prophet” who warned of Babylon and promised a new covenant.', refs: ['JER 1:4-10', 'JER 31:31-34', 'LAM 3:22-23'] },
  { id: 'nebuchadnezzar', name: 'Nebuchadnezzar', aliases: ['Nebuchadrezzar'], era: 'exile', place: 'babylon', summary: 'King of Babylon who destroyed Jerusalem; humbled until he acknowledged the Most High.', refs: ['2KI 25:1-10', 'DAN 3:13-30', 'DAN 4:28-37'] },
  { id: 'ezekiel', name: 'Ezekiel', era: 'exile', place: 'babylon', summary: 'Priest-prophet among the exiles who saw visions of God’s glory and the valley of dry bones.', refs: ['EZK 1:1-3', 'EZK 37:1-14'] },
  { id: 'daniel', name: 'Daniel', era: 'exile', place: 'babylon', summary: 'Judean exile who served in Babylonian and Persian courts and received apocalyptic visions.', refs: ['DAN 1:8', 'DAN 6:10-23', 'DAN 7:13-14'] },
  { id: 'cyrus', name: 'Cyrus', era: 'return', place: 'susa', summary: 'Persian king who decreed the return of the exiles and the rebuilding of the temple.', refs: ['ISA 45:1-4', 'EZR 1:1-4', 'DAN 6:28'] },
  { id: 'esther', name: 'Esther', aliases: ['Hadassah'], era: 'return', place: 'susa', summary: 'Jewish queen of Persia who risked her life to save her people.', refs: ['EST 2:7', 'EST 4:14-16', 'EST 7:1-6'] },
  { id: 'mordecai', name: 'Mordecai', era: 'return', place: 'susa', summary: 'Esther’s cousin and guardian who exposed a plot and later rose to high office.', refs: ['EST 2:5-7', 'EST 4:12-14', 'EST 10:3'] },
  { id: 'ezra', name: 'Ezra', era: 'return', place: 'jerusalem', summary: 'Priest and scribe who taught the Law to the returned community.', refs: ['EZR 7:6-10', 'NEH 8:1-8'] },
  { id: 'nehemiah', name: 'Nehemiah', era: 'return', place: 'jerusalem', summary: 'Cupbearer to Artaxerxes who rebuilt Jerusalem’s walls.', refs: ['NEH 1:1-11', 'NEH 6:15-16'] },
  { id: 'zechariah-prophet', name: 'Zechariah the prophet', ambiguous: true, contextual: [{ text: 'Zechariah', in: ['ZEC', 'EZR:5', 'EZR:6'] }], era: 'return', place: 'jerusalem', summary: 'Prophet of the return who urged the rebuilding of the temple and saw the humble king coming on a donkey.', refs: ['ZEC 1:1', 'ZEC 9:9', 'ZEC 12:10', 'MAT 21:4-5'] },
  { id: 'malachi', name: 'Malachi', era: 'return', place: 'jerusalem', summary: 'The last of the Old Testament prophets, who promised a messenger to prepare the way of the Lord.', refs: ['MAL 1:1', 'MAL 3:1', 'MAL 4:5-6', 'MRK 1:2'] },
  // Gospels
  { id: 'zechariah', name: 'Zechariah', contextual: [{ text: 'Zechariah', in: ['LUK:1', 'LUK:3'] }, { text: 'Zacharias', in: ['LUK:1', 'LUK:3'] }], ambiguous: true, era: 'gospels', place: 'jerusalem', summary: 'Priest struck mute until the birth of his son John.', refs: ['LUK 1:5-25', 'LUK 1:67-79'] },
  { id: 'elizabeth', name: 'Elizabeth', aliases: ['Elisabeth'], era: 'gospels', summary: 'Relative of Mary and mother of John the Baptist.', refs: ['LUK 1:5-7', 'LUK 1:39-45'] },
  { id: 'john-baptist', name: 'John the Baptist', aliases: ['John the Baptizer'], contextual: [{ text: 'John', in: ['MAT:3', 'MAT:4', 'MAT:9', 'MAT:11', 'MAT:14', 'MAT:21', 'MRK:1', 'MRK:2', 'MRK:6', 'MRK:11', 'LUK:1', 'LUK:3', 'LUK:5', 'LUK:7', 'LUK:9', 'LUK:20', 'JHN:1', 'JHN:3', 'JHN:4', 'JHN:5', 'JHN:10', 'ACT:1', 'ACT:13', 'ACT:19'] }], era: 'gospels', place: 'jordan', summary: 'Prophet in the wilderness who prepared the way for Jesus and baptized him in the Jordan.', refs: ['MAT 3:1-17', 'JHN 1:29-34', 'MRK 6:17-29', 'LUK 7:28'] },
  { id: 'mary', name: 'Mary', ambiguous: true, contextual: [{ text: 'Mary', in: ['MAT:1', 'MAT:2', 'MAT:13', 'LUK:1', 'LUK:2', 'ACT:1'] }], era: 'gospels', place: 'nazareth', summary: 'Virgin of Nazareth who bore Jesus; present at the cross and among the first believers.', refs: ['LUK 1:26-38', 'LUK 1:46-55', 'JHN 19:25-27', 'ACT 1:14'] },
  { id: 'joseph-carpenter', name: 'Joseph', ambiguous: true, contextual: [{ text: 'Joseph', in: ['MAT:1', 'MAT:2', 'LUK:1', 'LUK:2', 'LUK:3', 'LUK:4', 'JHN:1', 'JHN:6'] }], era: 'gospels', place: 'nazareth', summary: 'Righteous carpenter of David’s line, betrothed to Mary and legal father of Jesus.', refs: ['MAT 1:18-25', 'MAT 2:13-15', 'LUK 2:4-5'] },
  { id: 'jesus', name: 'Jesus', aliases: ['Jesus Christ', 'Christ Jesus', 'Jesus of Nazareth'], era: 'gospels', when: 'c. 6/4 BC – AD 30/33', place: 'capernaum', summary: 'The Word made flesh, Messiah of Israel and Son of God, crucified under Pontius Pilate and raised on the third day.', refs: ['JHN 1:1-14', 'MAT 16:13-17', 'MRK 10:45', '1CO 15:3-8', 'PHP 2:5-11'] },
  { id: 'herod-great', name: 'Herod the Great', contextual: [{ text: 'Herod', in: ['MAT:2', 'LUK:1'] }], era: 'gospels', place: 'jerusalem', summary: 'Client king of Judea who rebuilt the temple and ordered the massacre at Bethlehem.', refs: ['MAT 2:1-18', 'LUK 1:5'] },
  { id: 'herod-antipas', name: 'Herod Antipas', contextual: [{ text: 'Herod', in: ['MAT:14', 'MRK:6', 'MRK:8', 'LUK:3', 'LUK:8', 'LUK:9', 'LUK:13', 'LUK:23', 'ACT:4'] }], era: 'gospels', summary: 'Tetrarch of Galilee who beheaded John the Baptist and mocked Jesus.', refs: ['MRK 6:14-29', 'LUK 13:31-32', 'LUK 23:6-12'] },
  { id: 'peter', name: 'Peter', aliases: ['Simon Peter', 'Cephas'], era: 'gospels', place: 'capernaum', summary: 'Fisherman called to be an apostle; confessed Jesus as the Christ, denied him, was restored and led the early church.', refs: ['MAT 16:15-19', 'LUK 22:54-62', 'JHN 21:15-19', 'ACT 2:14-41'] },
  { id: 'andrew', name: 'Andrew', era: 'gospels', place: 'capernaum', summary: 'Peter’s brother and former disciple of John the Baptist; brought Peter to Jesus.', refs: ['JHN 1:35-42', 'MAT 4:18-20', 'JHN 6:8-9'] },
  { id: 'james-zebedee', name: 'James son of Zebedee', contextual: [{ text: 'James', in: ['MAT:4', 'MAT:10', 'MAT:17', 'MRK:1', 'MRK:3', 'MRK:5', 'MRK:9', 'MRK:10', 'MRK:14', 'LUK:5', 'LUK:6', 'LUK:8', 'LUK:9', 'ACT:12'] }], era: 'gospels', place: 'capernaum', summary: 'Fisherman and apostle, one of the inner three; first apostle to be martyred.', refs: ['MAT 4:21-22', 'MRK 9:2', 'ACT 12:1-2'] },
  { id: 'john-apostle', name: 'John son of Zebedee', contextual: [{ text: 'John', in: ['MAT:10', 'MAT:17', 'MRK:3', 'MRK:5', 'MRK:9', 'MRK:10', 'MRK:13', 'MRK:14', 'LUK:6', 'LUK:8', 'LUK:22', 'ACT:3', 'ACT:4', 'ACT:8', 'GAL:2', 'REV:1', 'REV:22'] }], era: 'gospels', place: 'ephesus', summary: 'Apostle of the inner three, traditionally the beloved disciple and author of the Gospel, letters and Revelation.', refs: ['MRK 1:19-20', 'JHN 19:26-27', 'ACT 4:13', 'REV 1:9'] },
  { id: 'matthew', name: 'Matthew', aliases: ['Levi son of Alphaeus'], era: 'gospels', place: 'capernaum', summary: 'Tax collector called to follow Jesus; traditional author of the first Gospel.', refs: ['MAT 9:9-13', 'MAT 10:3'] },
  { id: 'thomas', name: 'Thomas', aliases: ['Didymus'], era: 'gospels', summary: 'Apostle who doubted the resurrection until he saw Jesus and confessed “My Lord and my God!”', refs: ['JHN 11:16', 'JHN 20:24-29'] },
  { id: 'judas', name: 'Judas Iscariot', contextual: [{ text: 'Judas', in: ['MAT:26', 'MAT:27', 'MRK:14', 'LUK:22', 'JHN:12', 'JHN:13', 'JHN:18', 'ACT:1'] }], era: 'gospels', summary: 'Apostle who betrayed Jesus for thirty pieces of silver.', refs: ['MAT 26:14-16', 'MAT 26:47-50', 'MAT 27:3-5'] },
  { id: 'mary-magdalene', name: 'Mary Magdalene', era: 'gospels', place: 'galilee', summary: 'Follower from whom Jesus cast out seven demons; first witness of the risen Lord.', refs: ['LUK 8:2', 'JHN 20:1-18'] },
  { id: 'lazarus', name: 'Lazarus', contextual: [{ text: 'Lazarus', in: ['JHN'] }], ambiguous: true, era: 'gospels', place: 'bethany', summary: 'Friend of Jesus raised after four days in the tomb.', refs: ['JHN 11:1-44', 'JHN 12:9-11'] },
  { id: 'martha', name: 'Martha', era: 'gospels', place: 'bethany', summary: 'Sister of Lazarus who confessed Jesus as the Christ before he raised her brother.', refs: ['LUK 10:38-42', 'JHN 11:20-27'] },
  { id: 'mary-bethany', name: 'Mary of Bethany', contextual: [{ text: 'Mary', in: ['LUK:10', 'JHN:11', 'JHN:12'] }], era: 'gospels', place: 'bethany', summary: 'Sister of Martha who sat at Jesus’ feet and anointed him before his burial.', refs: ['LUK 10:39-42', 'JHN 12:1-8'] },
  { id: 'nicodemus', name: 'Nicodemus', era: 'gospels', place: 'jerusalem', summary: 'Pharisee who came to Jesus by night and later helped bury him.', refs: ['JHN 3:1-21', 'JHN 19:39-40'] },
  { id: 'caiaphas', name: 'Caiaphas', era: 'gospels', place: 'jerusalem', summary: 'High priest who advised that one man should die for the people.', refs: ['JHN 11:49-53', 'MAT 26:57-66'] },
  { id: 'pilate', name: 'Pontius Pilate', aliases: ['Pilate'], era: 'gospels', place: 'jerusalem', summary: 'Roman prefect of Judea (AD 26–36) who sentenced Jesus to crucifixion.', refs: ['MAT 27:11-26', 'JHN 18:33-38', 'JHN 19:12-16'] },
  // Early church
  { id: 'james-brother', name: 'James the brother of Jesus', contextual: [{ text: 'James', in: ['ACT:15', 'ACT:21', 'GAL:1', 'GAL:2', '1CO:15', 'JAS:1', 'JUD:1'] }], era: 'church', place: 'jerusalem', summary: 'Brother of Jesus who saw the risen Lord and led the Jerusalem church; traditional author of James.', refs: ['MAT 13:55', '1CO 15:7', 'ACT 15:13-21', 'GAL 1:19'] },
  { id: 'stephen', name: 'Stephen', era: 'church', place: 'jerusalem', summary: 'One of the seven, full of grace and power; the first Christian martyr.', refs: ['ACT 6:5-10', 'ACT 7:54-60'] },
  { id: 'paul', name: 'Paul', aliases: ['Saul of Tarsus'], contextual: [{ text: 'Saul', in: ['ACT:7', 'ACT:8', 'ACT:9', 'ACT:11', 'ACT:12', 'ACT:13', 'ACT:22', 'ACT:26'] }], era: 'church', place: 'tarsus', summary: 'Pharisee and persecutor converted on the Damascus road; apostle to the Gentiles and author of thirteen letters.', refs: ['ACT 9:1-19', 'ACT 13:46-47', 'GAL 1:13-17', 'PHP 3:4-11', '2TI 4:6-8'] },
  { id: 'barnabas', name: 'Barnabas', era: 'church', place: 'cyprus', summary: '“Son of encouragement” from Cyprus who vouched for Paul and joined his first journey.', refs: ['ACT 4:36-37', 'ACT 9:27', 'ACT 13:2-3', 'ACT 15:36-39'] },
  { id: 'silas', name: 'Silas', aliases: ['Silvanus'], era: 'church', summary: 'Leader of the Jerusalem church who traveled with Paul on the second journey.', refs: ['ACT 15:22', 'ACT 15:40', 'ACT 16:25'] },
  { id: 'timothy', name: 'Timothy', aliases: ['Timotheus'], era: 'church', place: 'ephesus', summary: 'Paul’s young co-worker and “true son in the faith,” recipient of two letters.', refs: ['ACT 16:1-3', 'PHP 2:19-22', '1TI 1:2', '2TI 1:5'] },
  { id: 'luke', name: 'Luke', era: 'church', summary: 'The beloved physician and companion of Paul; traditional author of Luke and Acts.', refs: ['COL 4:14', '2TI 4:11', 'PHM 1:24'] },
  { id: 'lydia', name: 'Lydia', era: 'church', place: 'philippi', summary: 'Seller of purple cloth whose heart the Lord opened; first convert in Europe.', refs: ['ACT 16:14-15', 'ACT 16:40'] },
  { id: 'priscilla', name: 'Priscilla', aliases: ['Prisca'], era: 'church', place: 'corinth', summary: 'With her husband Aquila, Paul’s co-worker and teacher of Apollos.', refs: ['ACT 18:2-3', 'ACT 18:26', 'ROM 16:3-4'] },
  { id: 'aquila', name: 'Aquila', era: 'church', place: 'corinth', summary: 'Jewish tentmaker from Pontus, husband of Priscilla and Paul’s co-worker.', refs: ['ACT 18:2-3', '1CO 16:19'] },
];

export const PERSON_BY_ID: Record<string, Person> = Object.fromEntries(PEOPLE.map((p) => [p.id, p]));

export type RelCategory = 'family' | 'conflict' | 'calling' | 'alliance' | 'christ';

export const REL_TYPES: Record<string, { label: string; category: RelCategory }> = {
  parent: { label: 'parent of', category: 'family' },
  spouse: { label: 'married to', category: 'family' },
  sibling: { label: 'sibling of', category: 'family' },
  ancestor: { label: 'ancestor of', category: 'family' },
  relative: { label: 'relative of', category: 'family' },
  killed: { label: 'killed', category: 'conflict' },
  opposed: { label: 'opposed', category: 'conflict' },
  betrayed: { label: 'betrayed', category: 'conflict' },
  denied: { label: 'denied', category: 'conflict' },
  condemned: { label: 'sentenced', category: 'conflict' },
  rebelled: { label: 'rebelled against', category: 'conflict' },
  rebuked: { label: 'rebuked', category: 'conflict' },
  mentor: { label: 'mentored', category: 'calling' },
  disciple: { label: 'disciple of', category: 'calling' },
  anointed: { label: 'anointed', category: 'calling' },
  succeeded: { label: 'succeeded', category: 'calling' },
  baptized: { label: 'baptized', category: 'calling' },
  called: { label: 'called', category: 'calling' },
  friend: { label: 'friend of', category: 'alliance' },
  companion: { label: 'co-worker with', category: 'alliance' },
  aided: { label: 'helped', category: 'alliance' },
  counseled: { label: 'counseled', category: 'alliance' },
  served: { label: 'served', category: 'alliance' },
  blessed: { label: 'blessed', category: 'alliance' },
  raised: { label: 'raised from the dead', category: 'alliance' },
  witness: { label: 'witness of', category: 'alliance' },
  // Pointing to Christ: prophets who spoke of the coming Messiah, and people the New Testament
  // (or long Christian reading) treats as types or foreshadowings of him.
  prophesied: { label: 'foretold', category: 'christ' },
  foreshadowed: { label: 'foreshadowed', category: 'christ' },
};

export const REL_COLORS: Record<RelCategory, string> = {
  family: '#5b8def',
  conflict: '#e0605a',
  calling: '#d6a43a',
  alliance: '#3fae8c',
  christ: '#9a5cc8',
};

export const REL_CATEGORY_NAMES: Record<RelCategory, string> = {
  family: 'Family',
  conflict: 'Conflict',
  calling: 'Calling & succession',
  alliance: 'Allies & help',
  christ: 'Pointing to Christ',
};

export interface Relation {
  from: string;
  type: keyof typeof REL_TYPES;
  to: string;
  ref?: string;
  label?: string;
}

type R = [string, string, string, string?, string?];

const rels: R[] = [
  ['adam', 'spouse', 'eve', 'GEN 2:22-24'],
  ['adam', 'parent', 'cain', 'GEN 4:1'], ['eve', 'parent', 'cain', 'GEN 4:1'],
  ['adam', 'parent', 'abel', 'GEN 4:2'], ['eve', 'parent', 'abel', 'GEN 4:2'],
  ['adam', 'parent', 'seth', 'GEN 4:25'], ['eve', 'parent', 'seth', 'GEN 4:25'],
  ['cain', 'killed', 'abel', 'GEN 4:8'],
  ['seth', 'ancestor', 'enoch', 'GEN 5:6-18'],
  ['enoch', 'parent', 'methuselah', 'GEN 5:21'],
  ['methuselah', 'ancestor', 'noah', 'GEN 5:25-29', 'grandfather of'],
  ['noah', 'parent', 'shem', 'GEN 5:32'], ['noah', 'parent', 'ham', 'GEN 5:32'], ['noah', 'parent', 'japheth', 'GEN 5:32'],
  ['shem', 'ancestor', 'terah', 'GEN 11:10-24'],
  ['terah', 'parent', 'abraham', 'GEN 11:26'],
  ['abraham', 'relative', 'lot', 'GEN 12:5', 'uncle of'],
  ['abraham', 'spouse', 'sarah', 'GEN 11:29'],
  ['hagar', 'served', 'sarah', 'GEN 16:1'],
  ['abraham', 'parent', 'ishmael', 'GEN 16:15'], ['hagar', 'parent', 'ishmael', 'GEN 16:15'],
  ['abraham', 'parent', 'isaac', 'GEN 21:2-3'], ['sarah', 'parent', 'isaac', 'GEN 21:2-3'],
  ['melchizedek', 'blessed', 'abraham', 'GEN 14:18-20'],
  ['isaac', 'spouse', 'rebekah', 'GEN 24:67'],
  ['laban', 'sibling', 'rebekah', 'GEN 24:29'],
  ['isaac', 'parent', 'esau', 'GEN 25:25'], ['rebekah', 'parent', 'esau', 'GEN 25:25'],
  ['isaac', 'parent', 'jacob', 'GEN 25:26'], ['rebekah', 'parent', 'jacob', 'GEN 25:26'],
  ['esau', 'sibling', 'jacob', 'GEN 25:24-26', 'twin of'],
  ['jacob', 'spouse', 'leah', 'GEN 29:23'], ['jacob', 'spouse', 'rachel', 'GEN 29:28'],
  ['laban', 'parent', 'leah', 'GEN 29:16'], ['laban', 'parent', 'rachel', 'GEN 29:16'],
  ['jacob', 'parent', 'reuben', 'GEN 29:32'], ['leah', 'parent', 'reuben', 'GEN 29:32'],
  ['jacob', 'parent', 'levi', 'GEN 29:34'], ['leah', 'parent', 'levi', 'GEN 29:34'],
  ['jacob', 'parent', 'judah', 'GEN 29:35'], ['leah', 'parent', 'judah', 'GEN 29:35'],
  ['jacob', 'parent', 'joseph-patriarch', 'GEN 30:22-24'], ['rachel', 'parent', 'joseph-patriarch', 'GEN 30:22-24'],
  ['jacob', 'parent', 'benjamin', 'GEN 35:18'], ['rachel', 'parent', 'benjamin', 'GEN 35:18'],
  ['judah', 'betrayed', 'joseph-patriarch', 'GEN 37:26-28', 'proposed selling'],
  ['reuben', 'aided', 'joseph-patriarch', 'GEN 37:21-22', 'tried to rescue'],
  ['judah', 'parent', 'perez', 'GEN 38:29'], ['tamar', 'parent', 'perez', 'GEN 38:29'],
  ['levi', 'ancestor', 'moses', 'EXO 6:16-20'],
  ['moses', 'sibling', 'aaron', 'EXO 4:14'], ['moses', 'sibling', 'miriam', 'NUM 26:59'], ['aaron', 'sibling', 'miriam', 'EXO 15:20'],
  ['moses', 'spouse', 'zipporah', 'EXO 2:21'], ['jethro', 'parent', 'zipporah', 'EXO 2:21'],
  ['jethro', 'counseled', 'moses', 'EXO 18:13-24'],
  ['pharaoh', 'opposed', 'moses', 'EXO 5:1-2'],
  ['moses', 'mentor', 'joshua', 'EXO 24:13'],
  ['joshua', 'succeeded', 'moses', 'JOS 1:1-2'],
  ['caleb', 'friend', 'joshua', 'NUM 14:6-9', 'stood with'],
  ['rahab', 'aided', 'joshua', 'JOS 6:25', 'hid the spies of'],
  ['perez', 'ancestor', 'boaz', 'RUT 4:18-21'],
  ['rahab', 'parent', 'boaz', 'MAT 1:5'],
  ['boaz', 'spouse', 'ruth', 'RUT 4:13'],
  ['naomi', 'relative', 'ruth', 'RUT 1:16-17', 'mother-in-law of'],
  ['boaz', 'parent', 'obed', 'RUT 4:13-17'], ['ruth', 'parent', 'obed', 'RUT 4:13-17'],
  ['obed', 'parent', 'jesse', 'RUT 4:17'],
  ['jesse', 'parent', 'david', '1SA 16:1'],
  ['deborah', 'called', 'barak', 'JDG 4:6-7', 'summoned'],
  ['delilah', 'betrayed', 'samson', 'JDG 16:18-21'],
  ['hannah', 'parent', 'samuel', '1SA 1:20'],
  ['eli', 'mentor', 'samuel', '1SA 3:1-10'],
  ['samuel', 'anointed', 'saul', '1SA 10:1'],
  ['samuel', 'anointed', 'david', '1SA 16:13'],
  ['saul', 'parent', 'jonathan', '1SA 14:1'],
  ['jonathan', 'friend', 'david', '1SA 18:1-3'],
  ['saul', 'opposed', 'david', '1SA 19:1'],
  ['david', 'killed', 'goliath', '1SA 17:50'],
  ['uriah', 'spouse', 'bathsheba', '2SA 11:3'],
  ['david', 'spouse', 'bathsheba', '2SA 11:27'],
  ['david', 'killed', 'uriah', '2SA 11:14-17', 'arranged the death of'],
  ['nathan', 'rebuked', 'david', '2SA 12:7'],
  ['david', 'parent', 'absalom', '2SA 3:3'],
  ['absalom', 'rebelled', 'david', '2SA 15:10-14'],
  ['david', 'parent', 'solomon', '2SA 12:24'], ['bathsheba', 'parent', 'solomon', '2SA 12:24'],
  ['solomon', 'succeeded', 'david', '1KI 1:39-40'],
  ['solomon', 'parent', 'rehoboam', '1KI 11:43'],
  ['rehoboam', 'succeeded', 'solomon', '1KI 11:43'],
  ['jeroboam', 'rebelled', 'rehoboam', '1KI 12:16-20'],
  ['ahab', 'spouse', 'jezebel', '1KI 16:31'],
  ['elijah', 'opposed', 'ahab', '1KI 18:17-18'],
  ['jezebel', 'opposed', 'elijah', '1KI 19:1-2'],
  ['elijah', 'mentor', 'elisha', '1KI 19:19-21'],
  ['elisha', 'succeeded', 'elijah', '2KI 2:9-15'],
  ['isaiah', 'counseled', 'hezekiah', '2KI 19:20'],
  ['david', 'ancestor', 'hezekiah', '2KI 18:3'],
  ['david', 'ancestor', 'josiah', '2KI 22:2'],
  ['jeremiah', 'counseled', 'josiah', 'JER 1:2', 'prophesied in the reign of'],
  ['nebuchadnezzar', 'aided', 'jeremiah', 'JER 39:11-12', 'ordered protection for'],
  ['daniel', 'served', 'nebuchadnezzar', 'DAN 2:48'],
  ['daniel', 'served', 'cyrus', 'DAN 6:28'],
  ['mordecai', 'relative', 'esther', 'EST 2:7', 'cousin and guardian of'],
  ['ezra', 'companion', 'nehemiah', 'NEH 8:9'],
  ['zechariah', 'spouse', 'elizabeth', 'LUK 1:5'],
  ['zechariah', 'parent', 'john-baptist', 'LUK 1:13'], ['elizabeth', 'parent', 'john-baptist', 'LUK 1:57-60'],
  ['elizabeth', 'relative', 'mary', 'LUK 1:36'],
  ['joseph-carpenter', 'spouse', 'mary', 'MAT 1:24'],
  ['mary', 'parent', 'jesus', 'LUK 2:7'],
  ['joseph-carpenter', 'parent', 'jesus', 'LUK 3:23', 'legal father of'],
  ['david', 'ancestor', 'jesus', 'MAT 1:1'],
  ['abraham', 'ancestor', 'jesus', 'MAT 1:1-2'],
  ['john-baptist', 'baptized', 'jesus', 'MAT 3:13-17'],
  ['herod-great', 'opposed', 'jesus', 'MAT 2:13-16', 'sought to kill'],
  ['herod-antipas', 'killed', 'john-baptist', 'MRK 6:27'],
  ['andrew', 'disciple', 'john-baptist', 'JHN 1:35-40'],
  ['peter', 'sibling', 'andrew', 'MAT 4:18'],
  ['james-zebedee', 'sibling', 'john-apostle', 'MAT 4:21'],
  ['peter', 'disciple', 'jesus', 'MAT 4:18-20'], ['andrew', 'disciple', 'jesus', 'MAT 4:18-20'],
  ['james-zebedee', 'disciple', 'jesus', 'MAT 4:21-22'], ['john-apostle', 'disciple', 'jesus', 'MAT 4:21-22'],
  ['matthew', 'disciple', 'jesus', 'MAT 9:9'], ['thomas', 'disciple', 'jesus', 'MAT 10:3'],
  ['judas', 'betrayed', 'jesus', 'MAT 26:47-49'],
  ['peter', 'denied', 'jesus', 'LUK 22:54-62', 'denied three times'],
  ['caiaphas', 'opposed', 'jesus', 'JHN 11:49-53'],
  ['pilate', 'condemned', 'jesus', 'JHN 19:16'],
  ['jesus', 'raised', 'lazarus', 'JHN 11:43-44'],
  ['lazarus', 'sibling', 'martha', 'JHN 11:1-2'], ['lazarus', 'sibling', 'mary-bethany', 'JHN 11:1-2'], ['martha', 'sibling', 'mary-bethany', 'LUK 10:38-39'],
  ['mary-magdalene', 'witness', 'jesus', 'JHN 20:14-18', 'first witness of the risen'],
  ['nicodemus', 'disciple', 'jesus', 'JHN 19:38-40', 'came by night to'],
  ['jesus', 'counseled', 'john-apostle', 'JHN 19:26-27', 'entrusted his mother to'],
  ['james-brother', 'sibling', 'jesus', 'GAL 1:19', 'brother of'],
  ['paul', 'opposed', 'stephen', 'ACT 8:1', 'approved the killing of'],
  ['jesus', 'called', 'paul', 'ACT 9:3-6'],
  ['barnabas', 'mentor', 'paul', 'ACT 9:27'],
  ['paul', 'mentor', 'timothy', 'ACT 16:1-3'],
  ['silas', 'companion', 'paul', 'ACT 15:40'],
  ['luke', 'companion', 'paul', '2TI 4:11'],
  ['lydia', 'aided', 'paul', 'ACT 16:14-15', 'hosted'],
  ['priscilla', 'spouse', 'aquila', 'ACT 18:2'],
  ['priscilla', 'companion', 'paul', 'ROM 16:3'], ['aquila', 'companion', 'paul', 'ACT 18:3'],
  ['paul', 'rebuked', 'peter', 'GAL 2:11'],
  ['james-brother', 'companion', 'paul', 'GAL 1:18-19', 'met with'],
  // Foretold the Messiah
  ['jacob', 'prophesied', 'jesus', 'GEN 49:10'],
  ['moses', 'prophesied', 'jesus', 'DEU 18:15'],
  ['job', 'prophesied', 'jesus', 'JOB 19:25-27'],
  ['nathan', 'prophesied', 'jesus', '2SA 7:12-16'],
  ['david', 'prophesied', 'jesus', 'ACT 2:30-31'],
  ['isaiah', 'prophesied', 'jesus', 'ISA 53:3-6'],
  ['micah', 'prophesied', 'jesus', 'MIC 5:2'],
  ['jeremiah', 'prophesied', 'jesus', 'JER 23:5-6'],
  ['daniel', 'prophesied', 'jesus', 'DAN 7:13-14'],
  ['zechariah-prophet', 'prophesied', 'jesus', 'ZEC 9:9'],
  ['malachi', 'prophesied', 'jesus', 'MAL 3:1'],
  ['abraham', 'prophesied', 'jesus', 'JHN 8:56', 'rejoiced to see the day of'],
  ['john-baptist', 'prophesied', 'jesus', 'JHN 1:29-34'],
  // Types and foreshadowings
  ['adam', 'foreshadowed', 'jesus', 'ROM 5:14'],
  ['abel', 'foreshadowed', 'jesus', 'HEB 12:24'],
  ['noah', 'foreshadowed', 'jesus', '1PE 3:20-21'],
  ['melchizedek', 'foreshadowed', 'jesus', 'HEB 7:1-3'],
  ['isaac', 'foreshadowed', 'jesus', 'HEB 11:17-19'],
  ['joseph-patriarch', 'foreshadowed', 'jesus', 'GEN 50:20'],
  ['aaron', 'foreshadowed', 'jesus', 'HEB 5:4-5'],
  ['joshua', 'foreshadowed', 'jesus', 'HEB 4:8-9'],
  ['boaz', 'foreshadowed', 'jesus', 'RUT 4:9-10'],
  ['david', 'foreshadowed', 'jesus', 'EZK 34:23-24'],
  ['solomon', 'foreshadowed', 'jesus', 'MAT 12:42'],
  ['jonah', 'foreshadowed', 'jesus', 'MAT 12:40'],
];

export const RELATIONS: Relation[] = rels.map(([from, type, to, ref, label]) => ({ from, type, to, ref, label }));

export function relLabel(r: Relation): string {
  return r.label ?? REL_TYPES[r.type].label;
}
