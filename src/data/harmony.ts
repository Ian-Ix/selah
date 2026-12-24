// A chronological harmony of the four Gospels: the life of Jesus event by event, in the order the
// events happened (as best it can be worked out), with the passages each Gospel gives for them.
//
// The order and the divisions follow A. T. Robertson, "A Harmony of the Gospels for Students of the
// Life of Christ" (1922), the standard order also kept, with small changes, by Thomas & Gundry's
// harmony (NIV/NASB editions) and close to Kurt Aland's "Synopsis of the Four Gospels" for the
// Synoptic material. Some of Robertson's sections are joined here and a few are split.
//
// Dates assume a public ministry of about three years (three or four Passovers in John) ending with
// the crucifixion in AD 30; AD 33 is also widely held.
//
// Refs are canonical ("MAT 5:1-48"), one chapter each, so a passage that crosses chapters is listed
// in parts. A gospel left out of `refs` does not record the event.

export type Gospel = 'MAT' | 'MRK' | 'LUK' | 'JHN';
export const GOSPELS: Gospel[] = ['MAT', 'MRK', 'LUK', 'JHN'];
export const GOSPEL_NAME: Record<Gospel, string> = { MAT: 'Matthew', MRK: 'Mark', LUK: 'Luke', JHN: 'John' };
export const GOSPEL_SHORT: Record<Gospel, string> = { MAT: 'Mt', MRK: 'Mk', LUK: 'Lk', JHN: 'Jn' };

/** What scholars are unsure of about an event. */
export type DebateKind = 'order' | 'identity' | 'timing' | 'differ' | 'text';
export const DEBATE_LABEL: Record<DebateKind, string> = {
  order: 'Order debated',
  identity: 'Same event?',
  timing: 'Timing debated',
  differ: 'Accounts differ',
  text: 'Text debated',
};

export interface Debate {
  kind: DebateKind;
  /** The question, in a few words. */
  q: string;
  /** The main views, briefly and fairly. */
  text: string;
}

export interface HarmonyEvent {
  id: string;
  title: string;
  place?: string;
  refs: Partial<Record<Gospel, string[]>>;
  /** Notes on one gospel's account: how it differs, or why it is missing. */
  notes?: Partial<Record<Gospel, string>>;
  debate?: Debate;
}

export interface HarmonyPeriod {
  id: string;
  title: string;
  /** Short name for the period bar. */
  short: string;
  when: string;
  summary: string;
  events: HarmonyEvent[];
}

export const HARMONY_SOURCE =
  'A. T. Robertson, A Harmony of the Gospels (1922), the order most study harmonies still follow, including Thomas and Gundry’s.';

const LONG_ENDING = 'From Mark’s longer ending (16:9–20), which the earliest manuscripts do not have.';

export const HARMONY: HarmonyPeriod[] = [
  {
    id: 'prologues',
    title: 'Before the story',
    short: 'Prologues',
    when: 'Before time; the line of David',
    summary: 'How Luke and John introduce their accounts, and the family lines of Jesus.',
    events: [
      { id: 'luke-preface', title: 'Luke explains how he wrote', refs: { LUK: ['LUK 1:1-4'] } },
      { id: 'the-word', title: 'The Word was with God and became flesh', refs: { JHN: ['JHN 1:1-18'] } },
      {
        id: 'genealogies',
        title: 'The family line of Jesus',
        refs: { MAT: ['MAT 1:1-17'], LUK: ['LUK 3:23-38'] },
        notes: {
          MAT: 'Runs forward from Abraham, through Solomon.',
          LUK: 'Runs back to Adam, through Nathan; Luke places it after the baptism.',
        },
        debate: {
          kind: 'differ',
          q: 'Why the two lines differ after David',
          text: 'Matthew traces the line through Solomon and Luke through Nathan, with different names for Joseph’s father (Jacob, Heli). Long-held answers: Luke gives Mary’s line and Matthew Joseph’s (Luther, many evangelical scholars); one is the legal line and one the natural line, joined by a levirate marriage (Julius Africanus, c. AD 220); or one is the royal line of succession. Many critical scholars think the lists were compiled separately and are not meant to be reconciled.',
        },
      },
    ],
  },
  {
    id: 'birth',
    title: 'Birth and childhood',
    short: 'Birth',
    when: 'c. 6–4 BC, to about AD 8',
    summary: 'Told only by Matthew and Luke, each from a different side: Matthew from Joseph’s, Luke from Mary’s.',
    events: [
      { id: 'zechariah', title: 'An angel promises Zechariah a son', place: 'The temple, Jerusalem', refs: { LUK: ['LUK 1:5-25'] } },
      { id: 'annunciation', title: 'Gabriel comes to Mary', place: 'Nazareth', refs: { LUK: ['LUK 1:26-38'] } },
      { id: 'visitation', title: 'Mary visits Elizabeth; the Magnificat', place: 'Hill country of Judea', refs: { LUK: ['LUK 1:39-56'] } },
      { id: 'john-born', title: 'John the Baptist is born; Zechariah’s song', place: 'Judea', refs: { LUK: ['LUK 1:57-80'] } },
      { id: 'joseph-dream', title: 'An angel speaks to Joseph in a dream', place: 'Nazareth', refs: { MAT: ['MAT 1:18-25'] } },
      {
        id: 'nativity',
        title: 'Jesus is born in Bethlehem',
        place: 'Bethlehem',
        refs: { MAT: ['MAT 1:25'], LUK: ['LUK 2:1-7'] },
        notes: { MAT: 'Mentioned in one line, at the end of Joseph’s story.' },
        debate: {
          kind: 'timing',
          q: 'The census under Quirinius',
          text: 'Matthew sets the birth under Herod the Great, who died in 4 BC (some argue 1 BC). Luke ties it to a census “when Quirinius was governing Syria,” and the census by Quirinius that Josephus records was in AD 6. Proposals include an earlier registration under Herod, reading Luke 2:2 as “before Quirinius was governor,” or an earlier office held by Quirinius. Many critical scholars think Luke’s dating is mistaken. The question is still open.',
        },
      },
      { id: 'shepherds', title: 'Angels and the shepherds', place: 'Near Bethlehem', refs: { LUK: ['LUK 2:8-20'] } },
      { id: 'presentation', title: 'Circumcision; Simeon and Anna in the temple', place: 'Jerusalem', refs: { LUK: ['LUK 2:21-38'] } },
      {
        id: 'magi',
        title: 'The Magi follow the star',
        place: 'Jerusalem and Bethlehem',
        refs: { MAT: ['MAT 2:1-12'] },
        debate: {
          kind: 'order',
          q: 'Before or after the presentation',
          text: 'Most harmonies put the Magi after the presentation at the temple (forty days after the birth): they find the family in a “house,” and Herod kills boys up to two years old. Others put the visit within days of the birth. Matthew and Luke never mention each other’s episodes.',
        },
      },
      { id: 'egypt', title: 'Flight to Egypt; the boys of Bethlehem killed', place: 'Bethlehem to Egypt', refs: { MAT: ['MAT 2:13-18'] } },
      {
        id: 'to-nazareth',
        title: 'The family settles in Nazareth',
        place: 'Nazareth',
        refs: { MAT: ['MAT 2:19-23'], LUK: ['LUK 2:39-40'] },
        notes: { LUK: 'Goes from the presentation straight to Nazareth, with no stay in Egypt.' },
        debate: {
          kind: 'order',
          q: 'Where Egypt fits in Luke’s account',
          text: 'Luke 2:39 has the family return to Nazareth after the presentation; Matthew has them flee to Egypt and only later settle in Nazareth. Harmonists usually read Luke as passing over the Egypt years; many critical scholars see two independent birth traditions that do not fully fit together.',
        },
      },
      { id: 'boy-in-temple', title: 'Jesus at twelve in his Father’s house', place: 'Jerusalem', refs: { LUK: ['LUK 2:41-52'] } },
    ],
  },
  {
    id: 'beginnings',
    title: 'John the Baptist and the beginning',
    short: 'Beginnings',
    when: 'c. AD 26–27',
    summary: 'John prepares the way; Jesus is baptized, tempted, and gathers his first followers.',
    events: [
      {
        id: 'john-preaches',
        title: 'John the Baptist preaches in the wilderness',
        place: 'Judean wilderness, the Jordan',
        refs: { MAT: ['MAT 3:1-12'], MRK: ['MRK 1:1-8'], LUK: ['LUK 3:1-18'] },
        notes: { LUK: 'Dates it to the fifteenth year of Tiberius (about AD 28, or 26 if counted from his co-rule).' },
      },
      {
        id: 'baptism',
        title: 'The baptism of Jesus',
        place: 'The Jordan River',
        refs: { MAT: ['MAT 3:13-17'], MRK: ['MRK 1:9-11'], LUK: ['LUK 3:21-22'], JHN: ['JHN 1:32-34'] },
        notes: { JHN: 'Does not tell the baptism; John the Baptist looks back on seeing the Spirit come down.' },
      },
      {
        id: 'temptation',
        title: 'Tempted in the wilderness',
        place: 'Judean wilderness',
        refs: { MAT: ['MAT 4:1-11'], MRK: ['MRK 1:12-13'], LUK: ['LUK 4:1-13'] },
        notes: { LUK: 'Gives the second and third temptations in the other order, ending at the temple.' },
      },
      { id: 'john-witness', title: 'John says who he is not, and points to the Lamb of God', place: 'Bethany beyond the Jordan', refs: { JHN: ['JHN 1:19-34'] } },
      {
        id: 'first-disciples',
        title: 'The first disciples: Andrew, Peter, Philip, Nathanael',
        place: 'The Jordan, then Galilee',
        refs: { JHN: ['JHN 1:35-51'] },
        debate: {
          kind: 'identity',
          q: 'How this fits the call by the lake',
          text: 'In John, Andrew and Peter first meet Jesus through John the Baptist; in the Synoptics, Jesus calls them from their nets in Galilee. Harmonies take John’s as an earlier first meeting and the Synoptic call as the later summons to follow him full time. Some scholars see two different tellings of how the disciples came to Jesus.',
        },
      },
      { id: 'cana', title: 'Water into wine at a wedding', place: 'Cana', refs: { JHN: ['JHN 2:1-11'] } },
      { id: 'capernaum-visit', title: 'A few days in Capernaum', place: 'Capernaum', refs: { JHN: ['JHN 2:12'] } },
    ],
  },
  {
    id: 'judea-early',
    title: 'Early ministry in Judea',
    short: 'Early Judea',
    when: 'AD 27 (first Passover)',
    summary: 'A period only John tells: Jesus in Jerusalem and Judea before the Galilean ministry.',
    events: [
      {
        id: 'temple-1',
        title: 'Jesus clears the temple',
        place: 'The temple, Jerusalem',
        refs: { JHN: ['JHN 2:13-22'] },
        notes: { JHN: 'At the first Passover of the ministry.' },
        debate: {
          kind: 'identity',
          q: 'One clearing of the temple or two',
          text: 'John tells it at the start of the ministry; Matthew, Mark and Luke at the end, in the last week (see that event below). Robertson and most traditional harmonies count two clearings. Many scholars think there was one, which John placed early for his own purposes, or which the Synoptics placed late because they tell only one visit to Jerusalem. The details differ (a whip of cords and “my Father’s house” in John; “a den of robbers” in the Synoptics).',
        },
      },
      { id: 'nicodemus', title: 'Nicodemus comes at night: born again', place: 'Jerusalem', refs: { JHN: ['JHN 2:23-25', 'JHN 3:1-21'] } },
      { id: 'john-decrease', title: '“He must increase, but I must decrease”', place: 'Judea', refs: { JHN: ['JHN 3:22-36'] } },
      {
        id: 'john-arrested',
        title: 'John is imprisoned; Jesus leaves Judea',
        place: 'Judea to Galilee',
        refs: { MAT: ['MAT 4:12'], MRK: ['MRK 1:14'], LUK: ['LUK 3:19-20'], JHN: ['JHN 4:1-4'] },
        notes: {
          LUK: 'Mentions the arrest early, ahead of the baptism, to finish John’s story.',
          JHN: 'Gives the reason as the Pharisees hearing of Jesus’ success; John’s arrest is not told.',
        },
      },
      { id: 'samaria', title: 'The woman at the well', place: 'Sychar, Samaria', refs: { JHN: ['JHN 4:5-42'] } },
    ],
  },
  {
    id: 'galilee',
    title: 'The great Galilean ministry',
    short: 'Galilee',
    when: 'AD 27–29',
    summary: 'Teaching and healing from Capernaum; the Twelve are chosen; opposition grows.',
    events: [
      {
        id: 'galilee-begins',
        title: 'Jesus begins preaching in Galilee',
        place: 'Galilee',
        refs: { MAT: ['MAT 4:17'], MRK: ['MRK 1:14-15'], LUK: ['LUK 4:14-15'], JHN: ['JHN 4:43-45'] },
      },
      { id: 'officials-son', title: 'An official’s son healed from a distance', place: 'Cana and Capernaum', refs: { JHN: ['JHN 4:46-54'] } },
      {
        id: 'nazareth-1',
        title: 'Rejected in the synagogue at Nazareth',
        place: 'Nazareth',
        refs: { LUK: ['LUK 4:16-30'] },
        debate: {
          kind: 'identity',
          q: 'One rejection at Nazareth or two',
          text: 'Luke puts this at the start of the ministry, as a sample of all that follows; Matthew and Mark tell a rejection at Nazareth much later (shown further down). Robertson and many harmonies count two visits. Many scholars think Luke moved the one visit forward: in it Jesus already refers to what he did in Capernaum (4:23).',
        },
      },
      { id: 'capernaum-home', title: 'Jesus makes Capernaum his home', place: 'Capernaum', refs: { MAT: ['MAT 4:13-16'] } },
      {
        id: 'call-four',
        title: 'Fishers of men: Peter, Andrew, James and John',
        place: 'Sea of Galilee',
        refs: { MAT: ['MAT 4:18-22'], MRK: ['MRK 1:16-20'], LUK: ['LUK 5:1-11'] },
        notes: { LUK: 'Adds a great catch of fish, and tells it after the first healings in Capernaum.' },
        debate: {
          kind: 'identity',
          q: 'Is Luke’s catch of fish the same call',
          text: 'Most harmonies take Luke 5 as a fuller telling of the same call, with Luke placing it a little later. Others see a separate, second call. Some scholars link it with the catch after the resurrection in John 21.',
        },
      },
      { id: 'synagogue-demon', title: 'An unclean spirit driven out in the synagogue', place: 'Capernaum', refs: { MRK: ['MRK 1:21-28'], LUK: ['LUK 4:31-37'] } },
      {
        id: 'peters-mother',
        title: 'Peter’s mother-in-law and many others healed',
        place: 'Capernaum',
        refs: { MAT: ['MAT 8:14-17'], MRK: ['MRK 1:29-34'], LUK: ['LUK 4:38-41'] },
        notes: { MAT: 'Matthew gathers his healing stories in chapters 8–9, so this comes later in his book.' },
      },
      { id: 'first-tour', title: 'Preaching through Galilee', place: 'Galilee', refs: { MAT: ['MAT 4:23-25'], MRK: ['MRK 1:35-39'], LUK: ['LUK 4:42-44'] } },
      { id: 'leper', title: 'A man with leprosy made clean', place: 'Galilee', refs: { MAT: ['MAT 8:1-4'], MRK: ['MRK 1:40-45'], LUK: ['LUK 5:12-16'] } },
      { id: 'paralytic', title: 'A paralyzed man let down through the roof', place: 'Capernaum', refs: { MAT: ['MAT 9:1-8'], MRK: ['MRK 2:1-12'], LUK: ['LUK 5:17-26'] } },
      {
        id: 'levi',
        title: 'Matthew (Levi) called; dinner with tax collectors',
        place: 'Capernaum',
        refs: { MAT: ['MAT 9:9-13'], MRK: ['MRK 2:13-17'], LUK: ['LUK 5:27-32'] },
        notes: { MRK: 'Calls him Levi son of Alphaeus.', LUK: 'Calls him Levi.' },
      },
      { id: 'fasting', title: 'Why don’t your disciples fast?', place: 'Capernaum', refs: { MAT: ['MAT 9:14-17'], MRK: ['MRK 2:18-22'], LUK: ['LUK 5:33-39'] } },
      {
        id: 'bethesda',
        title: 'A man healed at the pool of Bethesda',
        place: 'Jerusalem',
        refs: { JHN: ['JHN 5:1-47'] },
        debate: {
          kind: 'timing',
          q: 'Which feast, and how long the ministry was',
          text: 'John 5:1 says only “a feast of the Jews.” If it was a Passover, John has four Passovers and the ministry lasted about three and a half years (Robertson’s view); if it was another feast (Purim, Pentecost, Tabernacles), about two and a half. Some scholars also think chapters 5 and 6 were once in the other order, since chapter 6 opens in Galilee.',
        },
      },
      { id: 'grain-sabbath', title: 'Picking grain on the Sabbath', place: 'Galilee', refs: { MAT: ['MAT 12:1-8'], MRK: ['MRK 2:23-28'], LUK: ['LUK 6:1-5'] } },
      { id: 'withered-hand', title: 'A withered hand healed on the Sabbath', place: 'Galilee', refs: { MAT: ['MAT 12:9-14'], MRK: ['MRK 3:1-6'], LUK: ['LUK 6:6-11'] } },
      { id: 'crowds', title: 'Crowds follow him to the lake', place: 'Sea of Galilee', refs: { MAT: ['MAT 12:15-21'], MRK: ['MRK 3:7-12'] } },
      {
        id: 'twelve',
        title: 'The Twelve are chosen',
        place: 'A mountain in Galilee',
        refs: { MAT: ['MAT 10:2-4'], MRK: ['MRK 3:13-19'], LUK: ['LUK 6:12-16'] },
        notes: {
          MAT: 'Lists the names later, when they are sent out.',
          LUK: 'Has “Judas son of James” where Matthew and Mark have Thaddaeus, usually taken as the same man.',
        },
      },
      {
        id: 'sermon',
        title: 'The Sermon on the Mount (on the Plain)',
        place: 'Hills near Capernaum',
        refs: { MAT: ['MAT 5:1-48', 'MAT 6:1-34', 'MAT 7:1-29'], LUK: ['LUK 6:17-49'] },
        notes: { LUK: 'Shorter, given on “a level place,” with woes beside the blessings.' },
        debate: {
          kind: 'identity',
          q: 'One sermon or two',
          text: 'Robertson and most harmonies take Matthew 5–7 and Luke 6 as the same sermon: they share their opening, order and ending, and a “level place” can be on a mountainside. Others think Jesus gave similar teaching more than once. Many scholars hold that Matthew also gathered sayings from other occasions into it; much of its material appears elsewhere in Luke (11–16).',
        },
      },
      {
        id: 'centurion',
        title: 'A centurion’s servant healed',
        place: 'Capernaum',
        refs: { MAT: ['MAT 8:5-13'], LUK: ['LUK 7:1-10'] },
        notes: { MAT: 'The centurion speaks to Jesus himself.', LUK: 'The centurion sends Jewish elders and then friends.' },
      },
      { id: 'nain', title: 'A widow’s son raised at Nain', place: 'Nain', refs: { LUK: ['LUK 7:11-17'] } },
      { id: 'johns-question', title: 'John asks from prison: “Are you the one?”', place: 'Galilee', refs: { MAT: ['MAT 11:2-19'], LUK: ['LUK 7:18-35'] } },
      { id: 'woes-towns', title: 'Woe to unrepentant towns; “Come to me, all who are weary”', place: 'Galilee', refs: { MAT: ['MAT 11:20-30'] } },
      {
        id: 'sinful-woman',
        title: 'A sinful woman anoints his feet',
        place: 'A Pharisee’s house in Galilee',
        refs: { LUK: ['LUK 7:36-50'] },
        debate: {
          kind: 'identity',
          q: 'The same anointing as at Bethany?',
          text: 'Most harmonies and commentators treat this as a separate event from the anointing at Bethany in the last week: the place, the time, the woman and the point all differ. Some scholars think the stories share a common root. The later tradition that this woman was Mary Magdalene is not in the text.',
        },
      },
      { id: 'women-support', title: 'Women who traveled with him and supported him', place: 'Galilee', refs: { LUK: ['LUK 8:1-3'] } },
      {
        id: 'beelzebul',
        title: 'Accused of driving out demons by Beelzebul',
        place: 'Galilee',
        refs: { MAT: ['MAT 12:22-45'], MRK: ['MRK 3:20-30'] },
        notes: { LUK: 'Luke tells a very similar exchange in a later setting (Luke 11:14–36, shown below).' },
        debate: {
          kind: 'identity',
          q: 'The same as Luke 11?',
          text: 'Robertson treats Luke 11:14–36 as a second, similar controversy during the later Judean ministry. Many scholars think it is the same exchange, placed by Luke in his long travel section.',
        },
      },
      {
        id: 'family',
        title: 'His mother and brothers come to him',
        place: 'Capernaum',
        refs: { MAT: ['MAT 12:46-50'], MRK: ['MRK 3:31-35'], LUK: ['LUK 8:19-21'] },
        notes: { LUK: 'Tells it after the parables instead of before.' },
      },
      {
        id: 'parables',
        title: 'Parables by the lake: the sower, the weeds, the mustard seed',
        place: 'Sea of Galilee',
        refs: { MAT: ['MAT 13:1-53'], MRK: ['MRK 4:1-34'], LUK: ['LUK 8:4-18'] },
      },
      {
        id: 'storm',
        title: 'Calming the storm',
        place: 'Sea of Galilee',
        refs: { MAT: ['MAT 8:18', 'MAT 8:23-27'], MRK: ['MRK 4:35-41'], LUK: ['LUK 8:22-25'] },
      },
      {
        id: 'gerasene',
        title: 'Legion: demons sent into the pigs',
        place: 'Across the lake (Gerasa / Gadara)',
        refs: { MAT: ['MAT 8:28-34'], MRK: ['MRK 5:1-20'], LUK: ['LUK 8:26-39'] },
        notes: { MAT: 'Has two men; Mark and Luke tell of one, perhaps the one who spoke.' },
      },
      {
        id: 'jairus',
        title: 'Jairus’ daughter; a woman touches his cloak',
        place: 'Capernaum',
        refs: { MAT: ['MAT 9:18-26'], MRK: ['MRK 5:21-43'], LUK: ['LUK 8:40-56'] },
      },
      { id: 'two-blind', title: 'Two blind men and a man unable to speak', place: 'Capernaum', refs: { MAT: ['MAT 9:27-34'] } },
      {
        id: 'nazareth-2',
        title: 'A prophet without honor in his hometown',
        place: 'Nazareth',
        refs: { MAT: ['MAT 13:54-58'], MRK: ['MRK 6:1-6'] },
        notes: { LUK: 'See the rejection at Nazareth near the start of this period, which may be the same visit.' },
        debate: {
          kind: 'identity',
          q: 'The same visit as Luke 4?',
          text: 'Harmonies that count two visits put this second one here, in Matthew and Mark’s order. Scholars who count one visit take Luke 4:16–30 as Luke’s fuller, earlier-placed telling of this event.',
        },
      },
      {
        id: 'twelve-sent',
        title: 'The Twelve sent out two by two',
        place: 'Galilee',
        refs: { MAT: ['MAT 9:35-38', 'MAT 10:1', 'MAT 10:5-42', 'MAT 11:1'], MRK: ['MRK 6:6-13'], LUK: ['LUK 9:1-6'] },
      },
      {
        id: 'john-killed',
        title: 'Herod hears of Jesus; how John was beheaded',
        place: 'Machaerus (John’s death)',
        refs: { MAT: ['MAT 14:1-12'], MRK: ['MRK 6:14-29'], LUK: ['LUK 9:7-9'] },
        notes: { MAT: 'John’s death is told as a flashback.', MRK: 'John’s death is told as a flashback.', LUK: 'Only Herod’s puzzlement; Luke does not tell how John died.' },
      },
    ],
  },
  {
    id: 'withdrawals',
    title: 'Training the Twelve',
    short: 'The Twelve',
    when: 'Spring to autumn AD 29',
    summary: 'Jesus withdraws from the crowds and from Herod’s territory to teach his disciples; Peter confesses him as the Christ.',
    events: [
      {
        id: 'feed-5000',
        title: 'Feeding the five thousand',
        place: 'Near Bethsaida',
        refs: { MAT: ['MAT 14:13-21'], MRK: ['MRK 6:30-44'], LUK: ['LUK 9:10-17'], JHN: ['JHN 6:1-14'] },
        notes: { JHN: 'Near the Passover. Apart from the resurrection, the only miracle in all four Gospels.' },
      },
      {
        id: 'walks-on-water',
        title: 'Jesus walks on the water',
        place: 'Sea of Galilee',
        refs: { MAT: ['MAT 14:22-33'], MRK: ['MRK 6:45-52'], JHN: ['JHN 6:15-21'] },
        notes: { MAT: 'Only Matthew tells of Peter walking out to him.', LUK: 'Luke has nothing from here to Peter’s confession (Mark 6:45–8:26).' },
      },
      { id: 'gennesaret', title: 'All who touch him are healed', place: 'Gennesaret', refs: { MAT: ['MAT 14:34-36'], MRK: ['MRK 6:53-56'] } },
      { id: 'bread-of-life', title: '“I am the bread of life”; many turn away', place: 'Synagogue at Capernaum', refs: { JHN: ['JHN 6:22-71'] } },
      { id: 'clean-unclean', title: 'What makes a person unclean', place: 'Galilee', refs: { MAT: ['MAT 15:1-20'], MRK: ['MRK 7:1-23'], JHN: ['JHN 7:1'] }, notes: { JHN: 'One line: Jesus stays in Galilee, away from Judea.' } },
      { id: 'syrophoenician', title: 'A Canaanite woman’s faith', place: 'Region of Tyre and Sidon', refs: { MAT: ['MAT 15:21-28'], MRK: ['MRK 7:24-30'] } },
      { id: 'deaf-man', title: 'A deaf man healed; many healed', place: 'The Decapolis', refs: { MAT: ['MAT 15:29-31'], MRK: ['MRK 7:31-37'] } },
      {
        id: 'feed-4000',
        title: 'Feeding the four thousand',
        place: 'The Decapolis',
        refs: { MAT: ['MAT 15:32-39'], MRK: ['MRK 8:1-10'] },
        debate: {
          kind: 'identity',
          q: 'A second feeding, or the same one told twice',
          text: 'Harmonies count two feedings: the numbers, place and baskets differ, and in both Matthew (16:9–10) and Mark (8:19–20) Jesus refers back to the two. Many critical scholars think it began as one event remembered in two forms, one set among Jews and one among Gentiles.',
        },
      },
      { id: 'sign-leaven', title: 'Asked for a sign; the yeast of the Pharisees', place: 'Magadan / Dalmanutha', refs: { MAT: ['MAT 16:1-12'], MRK: ['MRK 8:11-21'] } },
      { id: 'bethsaida-blind', title: 'A blind man healed in two stages', place: 'Bethsaida', refs: { MRK: ['MRK 8:22-26'] } },
      {
        id: 'confession',
        title: 'Peter: “You are the Christ”',
        place: 'Caesarea Philippi',
        refs: { MAT: ['MAT 16:13-20'], MRK: ['MRK 8:27-30'], LUK: ['LUK 9:18-21'] },
        notes: { JHN: 'John has a similar confession by Peter after the bread of life teaching (6:66–69).' },
      },
      {
        id: 'first-prediction',
        title: 'Jesus foretells his death; take up your cross',
        place: 'Caesarea Philippi',
        refs: { MAT: ['MAT 16:21-28'], MRK: ['MRK 8:31-38', 'MRK 9:1'], LUK: ['LUK 9:22-27'] },
      },
      {
        id: 'transfiguration',
        title: 'The transfiguration',
        place: 'A high mountain (Hermon or Tabor)',
        refs: { MAT: ['MAT 17:1-13'], MRK: ['MRK 9:2-13'], LUK: ['LUK 9:28-36'] },
      },
      { id: 'boy-spirit', title: 'A boy with an unclean spirit healed', place: 'Near the mountain', refs: { MAT: ['MAT 17:14-21'], MRK: ['MRK 9:14-29'], LUK: ['LUK 9:37-43'] } },
      { id: 'second-prediction', title: 'He foretells his death again', place: 'Galilee', refs: { MAT: ['MAT 17:22-23'], MRK: ['MRK 9:30-32'], LUK: ['LUK 9:43-45'] } },
      { id: 'temple-tax', title: 'The temple tax and the coin in the fish', place: 'Capernaum', refs: { MAT: ['MAT 17:24-27'] } },
      {
        id: 'greatest',
        title: 'Who is the greatest; forgiving seventy times seven',
        place: 'Capernaum',
        refs: { MAT: ['MAT 18:1-35'], MRK: ['MRK 9:33-50'], LUK: ['LUK 9:46-50'] },
      },
      { id: 'brothers-urge', title: 'His brothers urge him to go to the feast', place: 'Galilee', refs: { JHN: ['JHN 7:2-9'] } },
      {
        id: 'leaves-galilee',
        title: 'He sets his face to Jerusalem; the cost of following',
        place: 'Samaria',
        refs: { MAT: ['MAT 8:19-22'], LUK: ['LUK 9:51-62'], JHN: ['JHN 7:10'] },
        notes: { MAT: 'Matthew places these sayings much earlier, before the storm on the lake.' },
        debate: {
          kind: 'order',
          q: 'Where Luke’s journey to Jerusalem fits',
          text: 'Luke 9:51–19:27 is one long journey to Jerusalem, but much of it is arranged by subject. Robertson fits it around John’s visits to Jerusalem (Tabernacles, Dedication) and a stay beyond the Jordan; other harmonies divide it differently. The order of the Luke-only events in the next two periods is the least certain in the harmony.',
        },
      },
    ],
  },
  {
    id: 'judea-later',
    title: 'Later ministry in Judea',
    short: 'Later Judea',
    when: 'Autumn to winter AD 29',
    summary: 'From the Feast of Tabernacles to the Feast of Dedication, told by John and in Luke’s travel narrative.',
    events: [
      { id: 'tabernacles', title: 'At the Feast of Tabernacles', place: 'Jerusalem', refs: { JHN: ['JHN 7:11-52'] } },
      {
        id: 'adulteress',
        title: 'A woman caught in adultery',
        place: 'The temple',
        refs: { JHN: ['JHN 7:53', 'JHN 8:1-11'] },
        debate: {
          kind: 'text',
          q: 'Part of John’s original text?',
          text: 'The earliest manuscripts of John do not have this story, and some later ones place it elsewhere (one group after Luke 21:38). Most scholars think it is an early and likely true account that was added to John later.',
        },
      },
      { id: 'light-of-world', title: '“I am the light of the world”; “before Abraham was, I am”', place: 'The temple', refs: { JHN: ['JHN 8:12-59'] } },
      { id: 'seventy', title: 'The seventy (-two) sent out and return', place: 'Judea', refs: { LUK: ['LUK 10:1-24'] } },
      {
        id: 'good-samaritan',
        title: 'The good Samaritan',
        place: 'Judea',
        refs: { LUK: ['LUK 10:25-37'] },
        notes: { LUK: 'Opens with the great commandment, which Matthew and Mark place in the last week.' },
      },
      { id: 'martha-mary', title: 'Martha and Mary', place: 'Bethany', refs: { LUK: ['LUK 10:38-42'] } },
      {
        id: 'teach-pray',
        title: 'Teach us to pray: the Lord’s Prayer',
        place: 'Judea',
        refs: { LUK: ['LUK 11:1-13'] },
        notes: { MAT: 'Matthew gives the Lord’s Prayer within the Sermon on the Mount (6:9–13).' },
      },
      {
        id: 'beelzebul-2',
        title: 'Beelzebul again; the sign of Jonah',
        place: 'Judea',
        refs: { LUK: ['LUK 11:14-36'] },
        notes: { MAT: 'Compare Matthew 12:22–45 in the Galilean ministry.', MRK: 'Compare Mark 3:20–30 in the Galilean ministry.' },
        debate: {
          kind: 'identity',
          q: 'A second controversy, or Luke’s telling of the first?',
          text: 'See the Beelzebul controversy in Galilee above. Robertson counts two occasions; many scholars count one.',
        },
      },
      { id: 'woes-lawyers', title: 'Woes to Pharisees and lawyers at a meal', place: 'Judea', refs: { LUK: ['LUK 11:37-54'] } },
      { id: 'warnings', title: 'Beware of hypocrisy; the rich fool; be ready', place: 'Judea', refs: { LUK: ['LUK 12:1-59'] } },
      { id: 'repent', title: 'Repent or perish; the barren fig tree', place: 'Judea', refs: { LUK: ['LUK 13:1-9'] } },
      { id: 'bent-woman', title: 'A bent woman healed on the Sabbath', place: 'A synagogue', refs: { LUK: ['LUK 13:10-21'] } },
      { id: 'born-blind', title: 'A man born blind is given sight', place: 'Jerusalem', refs: { JHN: ['JHN 9:1-41'] } },
      { id: 'good-shepherd', title: '“I am the good shepherd”', place: 'Jerusalem', refs: { JHN: ['JHN 10:1-21'] } },
      { id: 'dedication', title: 'At the Feast of Dedication: “I and the Father are one”', place: 'Solomon’s porch, the temple', refs: { JHN: ['JHN 10:22-39'] } },
    ],
  },
  {
    id: 'perea',
    title: 'Beyond the Jordan, toward Jerusalem',
    short: 'Perea',
    when: 'Winter to spring AD 30',
    summary: 'Teaching in Perea, the raising of Lazarus, and the last journey up to Jerusalem through Jericho.',
    events: [
      { id: 'beyond-jordan', title: 'Jesus withdraws beyond the Jordan', place: 'Perea', refs: { JHN: ['JHN 10:40-42'] } },
      {
        id: 'narrow-door',
        title: 'The narrow door; “Jerusalem, Jerusalem”',
        place: 'Perea',
        refs: { LUK: ['LUK 13:22-35'] },
        notes: { MAT: 'Matthew has the lament over Jerusalem in the temple in the last week (23:37–39).' },
      },
      { id: 'banquet', title: 'At a Pharisee’s table; the great banquet; counting the cost', place: 'Perea', refs: { LUK: ['LUK 14:1-35'] } },
      { id: 'lost', title: 'The lost sheep, the lost coin, the lost son', place: 'Perea', refs: { LUK: ['LUK 15:1-32'] } },
      { id: 'shrewd-manager', title: 'The shrewd manager; the rich man and Lazarus', place: 'Perea', refs: { LUK: ['LUK 16:1-31'] } },
      { id: 'faith-duty', title: 'Forgiveness, faith like a mustard seed, and duty', place: 'Perea', refs: { LUK: ['LUK 17:1-10'] } },
      { id: 'lazarus', title: 'Lazarus raised from the dead', place: 'Bethany', refs: { JHN: ['JHN 11:1-44'] } },
      { id: 'plot', title: 'The council plots his death; he withdraws to Ephraim', place: 'Jerusalem; Ephraim', refs: { JHN: ['JHN 11:45-54'] } },
      { id: 'ten-lepers', title: 'Ten lepers healed; one returns', place: 'Between Samaria and Galilee', refs: { LUK: ['LUK 17:11-19'] } },
      { id: 'kingdom-comes', title: 'How the kingdom comes; as in the days of Noah', place: 'On the way', refs: { LUK: ['LUK 17:20-37'] } },
      { id: 'two-prayers', title: 'The persistent widow; the Pharisee and the tax collector', place: 'On the way', refs: { LUK: ['LUK 18:1-14'] } },
      { id: 'divorce', title: 'A question about divorce', place: 'Judea beyond the Jordan', refs: { MAT: ['MAT 19:1-12'], MRK: ['MRK 10:1-12'] } },
      { id: 'children', title: 'Let the little children come', place: 'Perea', refs: { MAT: ['MAT 19:13-15'], MRK: ['MRK 10:13-16'], LUK: ['LUK 18:15-17'] } },
      { id: 'rich-ruler', title: 'The rich young ruler', place: 'Perea', refs: { MAT: ['MAT 19:16-30'], MRK: ['MRK 10:17-31'], LUK: ['LUK 18:18-30'] } },
      { id: 'vineyard', title: 'Workers in the vineyard', place: 'Perea', refs: { MAT: ['MAT 20:1-16'] } },
      { id: 'third-prediction', title: 'He foretells his death a third time', place: 'Road to Jerusalem', refs: { MAT: ['MAT 20:17-19'], MRK: ['MRK 10:32-34'], LUK: ['LUK 18:31-34'] } },
      { id: 'james-john', title: 'James and John ask for the best seats', place: 'Road to Jerusalem', refs: { MAT: ['MAT 20:20-28'], MRK: ['MRK 10:35-45'] } },
      {
        id: 'bartimaeus',
        title: 'Blind Bartimaeus receives his sight',
        place: 'Jericho',
        refs: { MAT: ['MAT 20:29-34'], MRK: ['MRK 10:46-52'], LUK: ['LUK 18:35-43'] },
        notes: { MAT: 'Two blind men, as Jesus leaves Jericho.', MRK: 'Names Bartimaeus, as Jesus leaves Jericho.', LUK: 'One blind man, as Jesus approaches Jericho.' },
        debate: {
          kind: 'differ',
          q: 'Entering or leaving Jericho; one man or two',
          text: 'Suggested answers: the healing happened between the old town and Herod’s new Jericho, so Jesus was both leaving one and approaching the other; Mark and Luke name only the better-known man; or Luke placed it before Zacchaeus to keep his story moving. No answer has won general agreement.',
        },
      },
      { id: 'zacchaeus', title: 'Zacchaeus', place: 'Jericho', refs: { LUK: ['LUK 19:1-10'] } },
      { id: 'minas', title: 'The parable of the ten minas', place: 'Near Jerusalem', refs: { LUK: ['LUK 19:11-28'] } },
      { id: 'arrives-bethany', title: 'Arrives at Bethany six days before the Passover', place: 'Bethany', refs: { JHN: ['JHN 11:55-57', 'JHN 12:1'] } },
      {
        id: 'bethany-anointing',
        title: 'Mary anoints Jesus at Bethany',
        place: 'Bethany',
        refs: { MAT: ['MAT 26:6-13'], MRK: ['MRK 14:3-9'], JHN: ['JHN 12:2-11'] },
        notes: {
          MAT: 'Told two days before the Passover, next to Judas’ plot; the woman is not named and pours the oil on his head.',
          MRK: 'Told two days before the Passover, next to Judas’ plot; the woman is not named and pours the oil on his head.',
          JHN: 'Six days before the Passover; names Mary, who anoints his feet.',
        },
        debate: {
          kind: 'timing',
          q: 'Saturday before the entry, or Wednesday of the last week',
          text: 'Robertson and most harmonies follow John’s date and read Matthew and Mark as telling it out of order, beside Judas’ betrayal, which it seems to have set off. Others think Matthew and Mark keep the true time. A minority count two anointings at Bethany.',
        },
      },
    ],
  },
  {
    id: 'passion',
    title: 'The last week',
    short: 'Last week',
    when: 'Spring AD 30 (or 33), Sunday to Friday',
    summary: 'From the entry into Jerusalem to the cross and the tomb. All four Gospels slow down here.',
    events: [
      {
        id: 'entry',
        title: 'The triumphal entry',
        place: 'Mount of Olives to Jerusalem (Sunday)',
        refs: { MAT: ['MAT 21:1-11'], MRK: ['MRK 11:1-11'], LUK: ['LUK 19:29-44'], JHN: ['JHN 12:12-19'] },
      },
      {
        id: 'fig-cursed',
        title: 'A fig tree cursed',
        place: 'Bethany to Jerusalem (Monday)',
        refs: { MAT: ['MAT 21:18-19'], MRK: ['MRK 11:12-14'] },
        notes: { MAT: 'Tells the cursing and the withering together; Mark spreads them over two mornings.' },
      },
      {
        id: 'temple-2',
        title: 'Jesus clears the temple',
        place: 'The temple (Monday)',
        refs: { MAT: ['MAT 21:12-17'], MRK: ['MRK 11:15-19'], LUK: ['LUK 19:45-48'] },
        notes: { MAT: 'Tells it straight after the entry, as if on Sunday; Mark puts it on the next day.', JHN: 'John tells a clearing at the start of the ministry instead (2:13–22).' },
        debate: {
          kind: 'identity',
          q: 'One clearing of the temple or two',
          text: 'See the clearing in John 2 near the start. Traditional harmonies count two; many scholars think there was one, at the end, as the Synoptics have it.',
        },
      },
      { id: 'greeks', title: 'Greeks ask to see Jesus: “the hour has come”', place: 'Jerusalem', refs: { JHN: ['JHN 12:20-50'] } },
      { id: 'fig-withered', title: 'The fig tree withered; have faith in God', place: 'Road to Jerusalem (Tuesday)', refs: { MAT: ['MAT 21:20-22'], MRK: ['MRK 11:20-26'] } },
      { id: 'authority', title: 'By what authority?', place: 'The temple (Tuesday)', refs: { MAT: ['MAT 21:23-27'], MRK: ['MRK 11:27-33'], LUK: ['LUK 20:1-8'] } },
      {
        id: 'three-parables',
        title: 'The two sons, the wicked tenants, the wedding feast',
        place: 'The temple',
        refs: { MAT: ['MAT 21:28-46', 'MAT 22:1-14'], MRK: ['MRK 12:1-12'], LUK: ['LUK 20:9-19'] },
      },
      { id: 'caesar', title: 'Paying taxes to Caesar', place: 'The temple', refs: { MAT: ['MAT 22:15-22'], MRK: ['MRK 12:13-17'], LUK: ['LUK 20:20-26'] } },
      { id: 'sadducees', title: 'The Sadducees and the resurrection', place: 'The temple', refs: { MAT: ['MAT 22:23-33'], MRK: ['MRK 12:18-27'], LUK: ['LUK 20:27-40'] } },
      {
        id: 'great-commandment',
        title: 'The greatest commandment',
        place: 'The temple',
        refs: { MAT: ['MAT 22:34-40'], MRK: ['MRK 12:28-34'] },
        notes: { LUK: 'Luke has a lawyer ask a similar question earlier, before the good Samaritan (10:25–28).' },
      },
      { id: 'davids-son', title: 'Whose son is the Christ?', place: 'The temple', refs: { MAT: ['MAT 22:41-46'], MRK: ['MRK 12:35-37'], LUK: ['LUK 20:41-44'] } },
      { id: 'woes', title: 'Woes to the scribes and Pharisees', place: 'The temple', refs: { MAT: ['MAT 23:1-39'], MRK: ['MRK 12:38-40'], LUK: ['LUK 20:45-47'] } },
      { id: 'widow', title: 'The widow’s two coins', place: 'The temple treasury', refs: { MRK: ['MRK 12:41-44'], LUK: ['LUK 21:1-4'] } },
      {
        id: 'olivet',
        title: 'On the Mount of Olives: the end of the age',
        place: 'Mount of Olives',
        refs: { MAT: ['MAT 24:1-51', 'MAT 25:1-46'], MRK: ['MRK 13:1-37'], LUK: ['LUK 21:5-38'] },
      },
      {
        id: 'betrayal-plot',
        title: 'The leaders plot; Judas agrees to betray him',
        place: 'Jerusalem (Wednesday)',
        refs: { MAT: ['MAT 26:1-5', 'MAT 26:14-16'], MRK: ['MRK 14:1-2', 'MRK 14:10-11'], LUK: ['LUK 22:1-6'] },
      },
      { id: 'prepare-passover', title: 'Preparing the Passover', place: 'Jerusalem (Thursday)', refs: { MAT: ['MAT 26:17-19'], MRK: ['MRK 14:12-16'], LUK: ['LUK 22:7-13'] } },
      {
        id: 'supper-begins',
        title: 'The meal begins; who is the greatest',
        place: 'The upper room (Thursday evening)',
        refs: { MAT: ['MAT 26:20'], MRK: ['MRK 14:17'], LUK: ['LUK 22:14-18', 'LUK 22:24-30'], JHN: ['JHN 13:1'] },
        notes: { JHN: 'Sets the meal “before the Feast of the Passover.”' },
        debate: {
          kind: 'timing',
          q: 'Was the Last Supper the Passover meal?',
          text: 'Matthew, Mark and Luke present it as the Passover meal. John has the leaders not yet having eaten the Passover the next morning (18:28) and Jesus dying on the “day of Preparation” (19:14), when the lambs were killed. Proposals: two calendars in use that year (Annie Jaubert and others); John’s “Passover” meaning the whole festival week, so all four agree (many evangelical scholars); or a farewell meal a day before Passover, with the Synoptics giving it Passover meaning (many critical scholars). Unresolved.',
        },
      },
      { id: 'foot-washing', title: 'Jesus washes the disciples’ feet', place: 'The upper room', refs: { JHN: ['JHN 13:2-20'] } },
      {
        id: 'betrayer',
        title: '“One of you will betray me”',
        place: 'The upper room',
        refs: { MAT: ['MAT 26:21-25'], MRK: ['MRK 14:18-21'], LUK: ['LUK 22:21-23'], JHN: ['JHN 13:21-30'] },
        notes: { LUK: 'Tells it after the bread and the cup.' },
        debate: {
          kind: 'order',
          q: 'Before or after the bread and cup; did Judas take them?',
          text: 'Matthew and Mark tell the announcement before the Lord’s Supper and Luke after it. Robertson follows Matthew, Mark and John, with Judas leaving before the bread and cup (John 13:30). Others follow Luke and think Judas was present for it.',
        },
      },
      {
        id: 'lords-supper',
        title: 'The Lord’s Supper',
        place: 'The upper room',
        refs: { MAT: ['MAT 26:26-29'], MRK: ['MRK 14:22-25'], LUK: ['LUK 22:19-20'] },
        notes: { JHN: 'John tells no bread and cup at the supper; his teaching on eating his flesh is in 6:51–58. Paul’s account is in 1 Corinthians 11:23–26.' },
      },
      {
        id: 'denial-foretold',
        title: 'A new command; Peter’s denial foretold',
        place: 'The upper room, or on the way to the Mount of Olives',
        refs: { MAT: ['MAT 26:31-35'], MRK: ['MRK 14:27-31'], LUK: ['LUK 22:31-38'], JHN: ['JHN 13:31-38'] },
        notes: { MAT: 'On the way to the Mount of Olives.', MRK: 'On the way to the Mount of Olives.', LUK: 'In the upper room.', JHN: 'In the upper room.' },
        debate: {
          kind: 'order',
          q: 'In the room or on the way',
          text: 'Luke and John place the warning in the upper room; Matthew and Mark after the hymn, on the way out. Robertson thinks Jesus warned Peter more than once that night; others think the Gospels place one warning differently.',
        },
      },
      { id: 'farewell', title: 'Farewell: the way, the vine, the coming Spirit', place: 'The upper room and the way out', refs: { JHN: ['JHN 14:1-31', 'JHN 15:1-27', 'JHN 16:1-33'] } },
      { id: 'jesus-prays', title: 'Jesus prays for his disciples and all who believe', place: 'Jerusalem', refs: { JHN: ['JHN 17:1-26'] } },
      {
        id: 'gethsemane',
        title: 'Praying in Gethsemane',
        place: 'Gethsemane',
        refs: { MAT: ['MAT 26:30', 'MAT 26:36-46'], MRK: ['MRK 14:26', 'MRK 14:32-42'], LUK: ['LUK 22:39-46'], JHN: ['JHN 18:1'] },
        notes: { JHN: 'Only that they went into a garden across the Kidron.' },
      },
      { id: 'arrest', title: 'Betrayed with a kiss and arrested', place: 'Gethsemane', refs: { MAT: ['MAT 26:47-56'], MRK: ['MRK 14:43-52'], LUK: ['LUK 22:47-53'], JHN: ['JHN 18:2-12'] } },
      { id: 'annas', title: 'Questioned by Annas', place: 'High priest’s house (Thursday night)', refs: { JHN: ['JHN 18:13-14', 'JHN 18:19-24'] } },
      {
        id: 'caiaphas',
        title: 'On trial before Caiaphas and the council',
        place: 'High priest’s house (night)',
        refs: { MAT: ['MAT 26:57', 'MAT 26:59-68'], MRK: ['MRK 14:53', 'MRK 14:55-65'], LUK: ['LUK 22:54', 'LUK 22:63-65'] },
        notes: { LUK: 'Tells only the mocking at night; the council’s questions come at daybreak.' },
      },
      {
        id: 'peter-denies',
        title: 'Peter denies him three times',
        place: 'High priest’s courtyard',
        refs: {
          MAT: ['MAT 26:58', 'MAT 26:69-75'],
          MRK: ['MRK 14:54', 'MRK 14:66-72'],
          LUK: ['LUK 22:55-62'],
          JHN: ['JHN 18:15-18', 'JHN 18:25-27'],
        },
        notes: { MRK: 'The rooster crows twice.' },
      },
      { id: 'council-morning', title: 'The council’s verdict at daybreak', place: 'Jerusalem (Friday morning)', refs: { MAT: ['MAT 27:1'], MRK: ['MRK 15:1'], LUK: ['LUK 22:66-71'] } },
      {
        id: 'judas-death',
        title: 'Judas hangs himself',
        place: 'Jerusalem',
        refs: { MAT: ['MAT 27:3-10'] },
        notes: { LUK: 'Luke’s second book tells Judas’ death differently (Acts 1:18–19).' },
        debate: {
          kind: 'differ',
          q: 'How Judas died',
          text: 'Matthew says Judas hanged himself and the priests bought a field with the money; Acts says he fell headlong and burst open in a field bought with his wages. A common harmonization is that the body fell when the rope or branch gave way, and the field was bought with his money in his name. Many scholars see two separate traditions.',
        },
      },
      {
        id: 'pilate',
        title: 'Before Pilate: “Are you the king of the Jews?”',
        place: 'The governor’s headquarters',
        refs: { MAT: ['MAT 27:2', 'MAT 27:11-14'], MRK: ['MRK 15:1-5'], LUK: ['LUK 23:1-5'], JHN: ['JHN 18:28-38'] },
      },
      { id: 'herod', title: 'Sent to Herod Antipas', place: 'Herod’s palace', refs: { LUK: ['LUK 23:6-12'] } },
      {
        id: 'sentenced',
        title: 'Barabbas released; Jesus sentenced',
        place: 'The Stone Pavement',
        refs: { MAT: ['MAT 27:15-26'], MRK: ['MRK 15:6-15'], LUK: ['LUK 23:13-25'], JHN: ['JHN 18:39-40', 'JHN 19:1-16'] },
        notes: { JHN: 'The flogging and mocking come before the sentence; it is “about the sixth hour.”' },
        debate: {
          kind: 'timing',
          q: 'The third hour or the sixth',
          text: 'Mark says Jesus was crucified at the third hour (about 9 a.m., 15:25); John says the sentence came about the sixth hour (19:14). Proposals: people reckoned time loosely by three-hour blocks; John counted hours from midnight (Roman style); or a copying error. Not settled.',
        },
      },
      { id: 'mocked', title: 'The soldiers mock him', place: 'The Praetorium', refs: { MAT: ['MAT 27:27-30'], MRK: ['MRK 15:16-19'] }, notes: { JHN: 'John tells the crown of thorns before the sentence (19:2–3).' } },
      {
        id: 'to-golgotha',
        title: 'The way to Golgotha; Simon of Cyrene',
        place: 'Jerusalem to Golgotha',
        refs: { MAT: ['MAT 27:31-34'], MRK: ['MRK 15:20-23'], LUK: ['LUK 23:26-33'], JHN: ['JHN 19:16-17'] },
        notes: { JHN: 'Jesus carries his own cross; Simon is not mentioned.' },
      },
      {
        id: 'crucified',
        title: 'The crucifixion; the two criminals',
        place: 'Golgotha',
        refs: { MAT: ['MAT 27:35-44'], MRK: ['MRK 15:24-32'], LUK: ['LUK 23:33-43'], JHN: ['JHN 19:18-27'] },
      },
      {
        id: 'death',
        title: 'Darkness, and Jesus dies',
        place: 'Golgotha',
        refs: { MAT: ['MAT 27:45-56'], MRK: ['MRK 15:33-41'], LUK: ['LUK 23:44-49'], JHN: ['JHN 19:28-30'] },
        notes: {
          MAT: '“My God, my God, why have you forsaken me?”',
          MRK: '“My God, my God, why have you forsaken me?”',
          LUK: '“Father, into your hands I commit my spirit.”',
          JHN: '“It is finished.”',
        },
      },
      { id: 'side-pierced', title: 'His side pierced', place: 'Golgotha', refs: { JHN: ['JHN 19:31-37'] } },
      {
        id: 'burial',
        title: 'Buried in Joseph’s tomb',
        place: 'A garden near Golgotha',
        refs: { MAT: ['MAT 27:57-61'], MRK: ['MRK 15:42-47'], LUK: ['LUK 23:50-56'], JHN: ['JHN 19:38-42'] },
      },
      { id: 'guard', title: 'A guard set at the tomb', place: 'The tomb (Saturday)', refs: { MAT: ['MAT 27:62-66'] } },
    ],
  },
  {
    id: 'resurrection',
    title: 'Resurrection and appearances',
    short: 'Risen',
    when: 'Forty days',
    summary: 'The empty tomb and the appearances in Jerusalem and Galilee, up to the ascension.',
    events: [
      {
        id: 'empty-tomb',
        title: 'The women find the tomb empty',
        place: 'The tomb (Sunday dawn)',
        refs: { MAT: ['MAT 28:1-8'], MRK: ['MRK 16:1-8'], LUK: ['LUK 24:1-11'], JHN: ['JHN 20:1-2'] },
        notes: { MAT: 'One angel, sitting on the stone.', MRK: 'A young man sitting inside.', LUK: 'Two men in dazzling clothes.', JHN: 'Mary Magdalene sees the stone moved and runs to Peter.' },
        debate: {
          kind: 'differ',
          q: 'How the Easter morning accounts fit together',
          text: 'The four accounts differ in which women came, how many angels there were, and what was said. Harmonists (Robertson; John Wenham, “Easter Enigma,” 1984) work out a sequence in which several groups of women came and went. Many scholars think the details cannot all be fitted together and reflect separate memories of the same morning.',
        },
      },
      { id: 'peter-john-run', title: 'Peter and John run to the tomb', place: 'The tomb', refs: { LUK: ['LUK 24:12'], JHN: ['JHN 20:3-10'] }, notes: { LUK: 'Only Peter is named.' } },
      {
        id: 'mary-magdalene',
        title: 'Jesus appears to Mary Magdalene',
        place: 'The garden tomb',
        refs: { MRK: ['MRK 16:9-11'], JHN: ['JHN 20:11-18'] },
        notes: { MRK: LONG_ENDING },
      },
      { id: 'other-women', title: 'He meets the women on the way', place: 'Near the tomb', refs: { MAT: ['MAT 28:9-10'] } },
      { id: 'guards-report', title: 'The guards are paid to say the body was stolen', place: 'Jerusalem', refs: { MAT: ['MAT 28:11-15'] } },
      {
        id: 'emmaus',
        title: 'On the road to Emmaus',
        place: 'Emmaus (Sunday afternoon)',
        refs: { MRK: ['MRK 16:12-13'], LUK: ['LUK 24:13-35'] },
        notes: { MRK: LONG_ENDING, LUK: 'Mentions an appearance to Peter the same day (24:34; also 1 Corinthians 15:5).' },
      },
      {
        id: 'upper-room',
        title: 'He appears to the disciples; Thomas is absent',
        place: 'Jerusalem (Sunday evening)',
        refs: { MRK: ['MRK 16:14'], LUK: ['LUK 24:36-43'], JHN: ['JHN 20:19-25'] },
        notes: { MRK: LONG_ENDING },
      },
      { id: 'thomas', title: 'A week later: Thomas believes', place: 'Jerusalem', refs: { JHN: ['JHN 20:26-31'] } },
      { id: 'by-the-lake', title: 'Breakfast by the lake; Peter restored', place: 'Sea of Galilee', refs: { JHN: ['JHN 21:1-25'] } },
      {
        id: 'great-commission',
        title: 'The Great Commission',
        place: 'A mountain in Galilee',
        refs: { MAT: ['MAT 28:16-20'], MRK: ['MRK 16:15-18'] },
        notes: { MRK: LONG_ENDING },
        debate: {
          kind: 'order',
          q: 'Galilee or Jerusalem',
          text: 'Matthew (and Mark’s angel) point the disciples to Galilee; Luke keeps all the appearances in and near Jerusalem and has them told to stay in the city. Harmonies place the Galilee appearances between the Jerusalem appearances of Easter week and the return before the ascension. Some scholars think Luke arranged his account around Jerusalem on purpose.',
        },
      },
      {
        id: 'ascension',
        title: 'Last words and the ascension',
        place: 'Bethany, on the Mount of Olives',
        refs: { MRK: ['MRK 16:19-20'], LUK: ['LUK 24:44-53'] },
        notes: { MRK: LONG_ENDING, LUK: 'Luke’s second book dates the ascension forty days after Easter (Acts 1:3–11).' },
        debate: {
          kind: 'timing',
          q: 'On Easter day or forty days later',
          text: 'Luke 24 reads as if it all happened on Easter day, but Acts 1, by the same author, puts the ascension forty days later. Most scholars read Luke 24:44–53 as a compressed summary.',
        },
      },
    ],
  },
];

export const HARMONY_EVENTS: HarmonyEvent[] = HARMONY.flatMap((p) => p.events);
export const PERIOD_OF: Record<string, HarmonyPeriod> = Object.fromEntries(HARMONY.flatMap((p) => p.events.map((e) => [e.id, p])));
