import type { BibleEvent } from './events';

/**
 * Events from outside the Bible's own story: the years between the Testaments, the apostolic age
 * after Acts, and the church of the fathers up to the Council of Chalcedon (AD 451). They are shown on
 * the timeline only when "Beyond the Bible" is turned on.
 *
 * `source` names where the event is known from. `scripture` ties it to passages: ones read as foretelling
 * it, ones that mention or assume it, and ones it turned on. Prophecies that scholarship relates to an
 * event list it in their own `events` (see prophecies.ts), and those links are shown with the event too.
 */
export const HISTORY_EVENTS: BibleEvent[] = [
  // Between the Testaments
  {
    id: 'alexander', title: 'Alexander conquers Persia', year: -331, dateNote: 'Battles of Issus (333 BC) and Gaugamela (331 BC)', era: 'between', place: 'babylon', people: [], extra: true,
    source: 'Arrian, Anabasis; Plutarch, Life of Alexander; Josephus, Antiquities 11.8',
    summary: 'Alexander of Macedon overthrows the Persian empire in three years and carries Greek language and rule as far as India. Judea passes peacefully under Greek control.',
    scripture: [
      { ref: 'DAN 8:5-8', note: 'The goat with one great horn that tramples the ram, and the horn broken at the height of its power. Gabriel names the goat “the king of Greece” (8:21).' },
      { ref: 'DAN 11:3', note: 'A mighty king who rules with great dominion and does as he pleases.' },
      { ref: 'ZEC 9:1-8', note: 'Many read this march down the coast, Tyre burned and Philistia humbled while Jerusalem is spared, as Alexander’s campaign of 332 BC.' },
    ],
  },
  {
    id: 'diadochi', title: 'Alexander’s empire divided', year: -301, dateNote: 'Alexander died in 323 BC; the division was settled at Ipsus, 301 BC', era: 'between', people: [], extra: true,
    source: 'Diodorus Siculus, Library of History 18–21',
    summary: 'Alexander dies at 32 without an adult heir. His generals fight over the empire, and four kingdoms emerge; Judea lies between two of them, the Ptolemies of Egypt and the Seleucids of Syria.',
    scripture: [
      { ref: 'DAN 8:8', note: 'In place of the great horn, four horns grow up toward the four winds.' },
      { ref: 'DAN 11:4', note: 'The kingdom is broken and divided to the four winds, “but not to his posterity.”' },
    ],
  },
  {
    id: 'septuagint', title: 'The Septuagint translated', year: -250, dateNote: 'The Law c. 280–250 BC; the other books over the next century', era: 'between', place: 'aee7248', people: [], extra: true,
    source: 'Letter of Aristeas; Philo, Life of Moses 2.25–44',
    summary: 'Jews in Alexandria translate the Hebrew Scriptures into Greek. The Septuagint becomes the Bible of Greek-speaking Jews and of the first churches, and the New Testament quotes it often.',
    scripture: [
      { ref: 'MAT 1:23', note: 'Matthew quotes Isaiah 7:14 in the Septuagint’s wording, “the virgin” (parthenos), where the Hebrew has “the young woman.”' },
      { ref: 'HEB 10:5-7', note: '“A body you have prepared for me” follows the Septuagint of Psalm 40:6; the Hebrew reads “ears you have dug for me.”' },
      { ref: 'ACT 15:16-17', note: 'James quotes Amos 9:11-12 in a form close to the Septuagint, which speaks of “the rest of mankind” seeking the Lord.' },
    ],
  },
  {
    id: 'panium', title: 'Judea passes to the Seleucids', year: -198, era: 'between', place: 'ab7bf48', people: [], extra: true,
    source: 'Polybius, Histories 16.18; Josephus, Antiquities 12.3',
    summary: 'Antiochus III of Syria defeats Egypt’s army at Panium, near the springs of the Jordan, and takes Judea from the Ptolemies after a century of their rule.',
    scripture: [
      { ref: 'DAN 11:13-16', note: 'The king of the north besieges a fortified city, the forces of the south cannot stand, and he stands in “the glorious land.” Most readers, traditional and critical, see Antiochus III here.' },
    ],
  },
  {
    id: 'antiochus-temple', title: 'Antiochus IV defiles the temple', year: -167, era: 'between', place: 'jerusalem', people: [], extra: true,
    source: '1 Maccabees 1:20-64; 2 Maccabees 5–6; Josephus, Antiquities 12.5',
    summary: 'Antiochus IV Epiphanes plunders the temple, bans circumcision, Sabbath and the Law on pain of death, and sets up an altar to Olympian Zeus on the altar of burnt offering.',
    scripture: [
      { ref: 'DAN 11:31', note: 'Forces from the king profane the sanctuary, take away the regular burnt offering, and set up “the abomination that makes desolate.” 1 Maccabees 1:54 uses Daniel’s phrase for this altar.' },
      { ref: 'DAN 8:9-12', note: 'A little horn grows great toward the glorious land, takes away the regular offering, and throws truth to the ground.' },
      { ref: 'MAT 24:15', note: 'Jesus speaks of “the abomination of desolation spoken of by the prophet Daniel” as still to come.' },
    ],
  },
  {
    id: 'maccabean-revolt', title: 'The Maccabean revolt', year: -167, dateNote: '167–164 BC', era: 'between', people: [], extra: true,
    source: '1 Maccabees 2–4; 2 Maccabees 8',
    summary: 'The priest Mattathias refuses to sacrifice to the king’s gods at Modein and flees to the hills with his five sons. His son Judas, called Maccabeus (“the hammer”), leads a guerrilla war against the Seleucid armies.',
    scripture: [
      { ref: 'DAN 11:32-35', note: '“The people who know their God shall stand firm and take action”; the wise fall by sword and flame, and receive “a little help.” Many see the Maccabees and the martyrs of these years.' },
      { ref: 'HEB 11:35-38', note: 'Those “tortured, refusing to accept release, so that they might rise again to a better life” recalls the martyrs of 2 Maccabees 6–7.' },
      { ref: 'ZEC 9:13', note: '“I will stir up your sons, O Zion, against your sons, O Greece.” Some read the war against the Greek kings here.' },
    ],
  },
  {
    id: 'hanukkah', title: 'Temple rededicated (Hanukkah)', year: -164, dateNote: 'December 164 BC', era: 'between', place: 'jerusalem', people: [], extra: true,
    source: '1 Maccabees 4:36-59; 2 Maccabees 10:1-8',
    summary: 'Judas retakes Jerusalem, cleanses the temple and builds a new altar. The eight days of dedication become a yearly feast, Hanukkah.',
    scripture: [
      { ref: 'DAN 8:13-14', note: '“For 2,300 evenings and mornings; then the sanctuary shall be restored.” Read as the time from the halting of the offerings to the rededication.' },
      { ref: 'JHN 10:22-23', note: 'Jesus walks in the temple, in Solomon’s colonnade, at “the Feast of Dedication,” this festival.' },
    ],
  },
  {
    id: 'hasmonean', title: 'Judea independent under the Hasmoneans', year: -142, era: 'between', place: 'jerusalem', people: [], extra: true,
    source: '1 Maccabees 13:41-42; 14:41-47',
    summary: 'Simon, the last of the Maccabee brothers, wins freedom from Seleucid tribute and is made high priest and ruler. His family, the Hasmoneans, rule an independent Judea for about eighty years.',
    scripture: [
      { ref: 'DAN 11:34', note: 'The faithful receive “a little help.” Readers who take Daniel 11 as these years often see the Maccabean successes here.' },
    ],
  },
  {
    id: 'qumran', title: 'The Qumran community', year: -150, dateNote: 'Approximate; settled until AD 68', era: 'between', people: [], extra: true,
    source: 'The Dead Sea Scrolls (found 1947–56); Josephus and Pliny on the Essenes',
    summary: 'A priestly community withdraws to the shore of the Dead Sea to wait for God’s coming. Its library, the Dead Sea Scrolls, preserves the oldest known copies of nearly every Old Testament book, among them a complete scroll of Isaiah.',
    scripture: [
      { ref: 'ISA 40:3', note: 'The community took “in the wilderness prepare the way of the LORD” as its calling (Community Rule 8:14); the Gospels apply the same verse to John the Baptist (Mark 1:3).' },
    ],
  },
  {
    id: 'pompey', title: 'Pompey takes Jerusalem', year: -63, era: 'between', place: 'jerusalem', people: [], extra: true,
    source: 'Josephus, Antiquities 14.4; Psalms of Solomon 2, 8, 17',
    summary: 'Called in to settle a civil war between two Hasmonean brothers, the Roman general Pompey besieges the temple mount for three months and walks into the Holy of Holies. Judea becomes subject to Rome.',
    scripture: [
      { ref: 'DAN 2:40', note: 'A fourth kingdom, strong as iron, that crushes and shatters all things. The traditional reading counts this as Rome.' },
      { ref: 'DAN 7:7', note: 'The fourth beast, “terrifying and dreadful and exceedingly strong,” with iron teeth; again read by the traditional view as Rome.' },
    ],
  },
  {
    id: 'herod-king', title: 'Herod made king of the Jews', year: -37, dateNote: 'Named king by the Roman senate in 40 BC; took Jerusalem in 37 BC', era: 'between', place: 'jerusalem', people: ['herod-great'], extra: true,
    source: 'Josephus, Antiquities 14.14–16; Jewish War 1.14–18',
    summary: 'Rome names Herod, an Idumean, king of Judea. With Roman troops he takes Jerusalem from the last Hasmonean king and rules until his death in 4 BC.',
    scripture: [
      { ref: 'MAT 2:1-3', note: 'Jesus is born “in the days of Herod the king,” who is troubled to hear of one “born king of the Jews.”' },
      { ref: 'GEN 49:10', note: 'Early Christian writers (Justin, Eusebius) saw rule passing to a foreigner as the scepter departing from Judah when the Messiah came. The argument depends on how “scepter” is read.' },
    ],
  },
  {
    id: 'herod-temple', title: 'Herod rebuilds the temple', year: -20, dateNote: 'Begun 20/19 BC; finished c. AD 63', era: 'between', place: 'jerusalem', people: ['herod-great'], extra: true,
    source: 'Josephus, Antiquities 15.11',
    summary: 'Herod begins rebuilding the modest second temple on a magnificent scale, doubling the temple mount. This is the temple of the Gospels and Acts.',
    scripture: [
      { ref: 'JHN 2:20', note: '“It has taken forty-six years to build this temple,” which dates this exchange to about AD 27.' },
      { ref: 'MRK 13:1', note: 'A disciple marvels: “Look, Teacher, what wonderful stones and what wonderful buildings!”' },
      { ref: 'HAG 2:7-9', note: '“The latter glory of this house shall be greater than the former.” Christians have read this as fulfilled when Christ came to this temple.' },
    ],
  },

  // The apostolic age, beyond the story of Acts
  {
    id: 'judea-province', title: 'Judea under Roman governors', year: 6, era: 'church', place: 'jerusalem', people: [], extra: true,
    source: 'Josephus, Antiquities 17.13; 18.1',
    summary: 'Augustus deposes Herod’s son Archelaus and puts Judea under a Roman prefect. The census taken by Quirinius provokes the revolt of Judas the Galilean.',
    scripture: [
      { ref: 'ACT 5:37', note: 'Gamaliel recalls “Judas the Galilean” who “rose up in the days of the census.”' },
      { ref: 'MAT 2:22', note: 'Joseph avoids Judea because Archelaus is reigning there.' },
      { ref: 'GEN 49:10', note: 'Christian writers saw the scepter departing as Judea lost its own king; a Talmudic tradition adds that the Sanhedrin lost power over life and death forty years before the temple fell (Sanhedrin 41a). Many think the argument reads too much into the verse.' },
    ],
  },
  {
    id: 'claudius-edict', title: 'Claudius expels the Jews from Rome', year: 49, era: 'church', place: 'rome', people: ['priscilla', 'aquila'], extra: true,
    source: 'Suetonius, Claudius 25.4; Orosius 7.6',
    summary: 'The emperor expels the Jews from Rome over disturbances “at the instigation of Chrestus,” probably a garbled report of disputes about Christ.',
    scripture: [
      { ref: 'ACT 18:2', note: 'Paul meets Aquila and Priscilla in Corinth, “because Claudius had commanded all the Jews to leave Rome.”' },
    ],
  },
  {
    id: 'james-killed', title: 'James the Lord’s brother killed', year: 62, era: 'church', place: 'jerusalem', people: ['james-brother'], extra: true,
    source: 'Josephus, Antiquities 20.9.1; Hegesippus in Eusebius, Church History 2.23',
    summary: 'In the gap between two Roman governors, the high priest Ananus has James, leader of the Jerusalem church, stoned. Josephus calls him “the brother of Jesus who was called Christ.”',
    scripture: [
      { ref: 'GAL 1:19', note: 'Paul meets “James the Lord’s brother” in Jerusalem.' },
      { ref: 'ACT 15:13', note: 'James speaks for the church at the Council of Jerusalem.' },
    ],
  },
  {
    id: 'nero-persecution', title: 'Nero’s persecution', year: 64, dateNote: 'After the great fire of Rome, July AD 64', era: 'church', place: 'rome', people: [], extra: true,
    source: 'Tacitus, Annals 15.44; 1 Clement 5–6',
    summary: 'Blamed for the great fire, Christians in Rome are arrested in large numbers and killed: torn by dogs, crucified, or burned as torches in Nero’s gardens.',
    scripture: [
      { ref: '1PE 4:12-16', note: '“Do not be surprised at the fiery trial when it comes upon you”: Peter writes from “Babylon,” probably Rome, as suffering for the name begins.' },
      { ref: 'MAT 24:9', note: '“They will deliver you up to tribulation and put you to death, and you will be hated by all nations for my name’s sake.”' },
    ],
  },
  {
    id: 'peter-paul-martyred', title: 'Peter and Paul martyred in Rome', year: 65, dateNote: 'under Nero, AD 64–68', era: 'church', place: 'rome', people: ['peter', 'paul'], extra: true,
    source: '1 Clement 5; Ignatius, Romans 4; Dionysius of Corinth and Tertullian in Eusebius, Church History 2.25',
    summary: 'By early and consistent tradition, Peter is crucified and Paul beheaded in Rome under Nero.',
    scripture: [
      { ref: 'JHN 21:18-19', note: 'Jesus tells Peter he will “stretch out his hands,” “to show by what kind of death he was to glorify God.”' },
      { ref: '2TI 4:6-8', note: 'Paul: “I am already being poured out as a drink offering, and the time of my departure has come.”' },
      { ref: '2PE 1:14', note: 'Peter knows that the putting off of his body “will be soon, as our Lord Jesus Christ made clear to me.”' },
    ],
  },
  {
    id: 'jewish-war', title: 'The Jewish revolt; Christians flee', year: 66, dateNote: 'The war began in AD 66', era: 'church', place: 'jerusalem', people: [], extra: true,
    source: 'Josephus, Jewish War 2–6; Eusebius, Church History 3.5.3',
    summary: 'Judea rises against Rome. As the legions close in, the Jerusalem church, Eusebius records, obeys a warning and escapes across the Jordan to Pella.',
    scripture: [
      { ref: 'LUK 21:20-22', note: '“When you see Jerusalem surrounded by armies, then know that its desolation has come near. Then let those who are in Judea flee to the mountains.”' },
      { ref: 'MAT 24:16-20', note: 'The same warning in Matthew: flee without going back for a cloak, and pray it is not in winter or on a Sabbath.' },
    ],
  },
  {
    id: 'temple-destroyed', title: 'Rome destroys the temple', year: 70, dateNote: 'August AD 70', era: 'church', place: 'jerusalem', people: [], extra: true,
    source: 'Josephus, Jewish War 6; Tacitus, Histories 5; the Arch of Titus in Rome',
    summary: 'After a siege of five months, the legions under Titus take Jerusalem and burn the temple. The city is razed and the sacrifices end; they have never resumed.',
    scripture: [
      { ref: 'MRK 13:1-2', note: '“There will not be left here one stone upon another that will not be thrown down.”' },
      { ref: 'LUK 19:41-44', note: 'Jesus weeps over the city: enemies will set up a barricade around it and tear it down, “because you did not know the time of your visitation.”' },
      { ref: 'LUK 21:24', note: '“Jerusalem will be trampled underfoot by the Gentiles, until the times of the Gentiles are fulfilled.”' },
      { ref: 'DAN 9:26', note: '“The people of the prince who is to come shall destroy the city and the sanctuary.”' },
    ],
  },
  {
    id: 'masada', title: 'Fall of Masada', year: 73, dateNote: 'AD 73 or 74', era: 'church', people: [], extra: true,
    source: 'Josephus, Jewish War 7.8–9',
    summary: 'The last rebels hold Herod’s desert fortress until a Roman siege ramp reaches its walls. Josephus says the defenders took their own lives rather than be captured.',
    scripture: [],
  },
  {
    id: 'clement', title: 'Clement of Rome writes to Corinth', year: 96, dateNote: 'Approximate', era: 'church', place: 'rome', people: [], extra: true,
    source: '1 Clement',
    summary: 'The church of Rome writes to the church of Corinth, which has deposed its elders. It is the earliest Christian writing outside the New Testament, and it speaks of the deaths of Peter and Paul.',
    scripture: [
      { ref: '1CO 1:10-12', note: 'Clement reminds the Corinthians that Paul had already written to them about their factions (1 Clement 47).' },
    ],
  },
  {
    id: 'john-dies', title: 'Death of John, the last apostle', year: 100, dateNote: 'Approximate, in the reign of Trajan', era: 'church', place: 'ephesus', people: ['john-apostle'], extra: true,
    source: 'Irenaeus, Against Heresies 2.22.5; 3.3.4',
    summary: 'Irenaeus reports that John lived on in Ephesus into the reign of Trajan (98–117), the last of the Twelve to die, and the only one by tradition not martyred.',
    scripture: [
      { ref: 'JHN 21:22-23', note: '“If it is my will that he remain until I come, what is that to you?” The Gospel corrects the rumor that this disciple would not die.' },
    ],
  },

  // The church fathers
  {
    id: 'ignatius', title: 'Ignatius taken to Rome', year: 110, dateNote: 'between AD 107 and 115', era: 'fathers', place: 'antioch', people: [], extra: true,
    source: 'The seven letters of Ignatius; Polycarp, Philippians 9, 13',
    summary: 'Ignatius, bishop of Antioch, is taken under guard to Rome to die in the arena. On the way he writes seven letters to churches, urging unity around their bishop and the reality of Christ’s flesh.',
    scripture: [
      { ref: 'PHP 1:21-23', note: 'Like Paul, Ignatius counts death as gain: “Let me be food for the wild beasts, through whom I can attain to God” (Romans 4).' },
    ],
  },
  {
    id: 'marcion', title: 'Marcion rejected at Rome', year: 144, era: 'fathers', place: 'rome', people: [], extra: true,
    source: 'Tertullian, Against Marcion; Irenaeus, Against Heresies 1.27',
    summary: 'Marcion teaches that the God of the Old Testament is not the Father of Jesus and keeps only an edited Luke and ten letters of Paul. The church of Rome expels him, and the question of which books are Scripture is sharpened.',
    scripture: [
      { ref: 'ACT 20:29-30', note: 'Paul warns that “from among your own selves will arise men speaking twisted things, to draw away the disciples after them.”' },
      { ref: 'LUK 24:27', note: 'Against Marcion, the church held with Luke that Moses and all the Prophets speak of Christ.' },
    ],
  },
  {
    id: 'bar-kokhba', title: 'Bar Kokhba revolt; Jerusalem renamed', year: 132, dateNote: 'AD 132–135', era: 'fathers', place: 'jerusalem', people: [], extra: true,
    source: 'Cassius Dio, Roman History 69.12–14; Eusebius, Church History 4.6; the Bar Kokhba letters',
    summary: 'Simon bar Kosiba leads a second Jewish revolt. Rabbi Akiva hails him as the Messiah, “son of the star.” Hadrian crushes the revolt, refounds Jerusalem as the Roman colony Aelia Capitolina, and bars Jews from the city.',
    scripture: [
      { ref: 'NUM 24:17', note: 'Akiva applied “a star shall come out of Jacob” to Simon, so he was called Bar Kokhba, “son of the star.” Christians read the verse of Christ, and many Jews, after the defeat, called Simon Bar Koziba, “son of the lie.”' },
      { ref: 'MAT 24:23-24', note: '“False christs and false prophets will arise.”' },
      { ref: 'LUK 21:24', note: '“Jerusalem will be trampled underfoot by the Gentiles.” Aelia Capitolina was a Gentile city for two centuries.' },
    ],
  },
  {
    id: 'polycarp', title: 'Polycarp martyred at Smyrna', year: 155, dateNote: 'between AD 155 and 160', era: 'fathers', place: 'a2e65fb', people: [], extra: true,
    source: 'The Martyrdom of Polycarp; Irenaeus, Against Heresies 3.3.4',
    summary: 'Polycarp, bishop of Smyrna and a disciple of John, refuses to curse Christ: “Eighty-six years I have served him, and he has done me no wrong.” He is burned in the stadium.',
    scripture: [
      { ref: 'REV 2:8-10', note: 'The risen Christ to the church at Smyrna: “Be faithful unto death, and I will give you the crown of life.”' },
    ],
  },
  {
    id: 'justin', title: 'Justin Martyr’s defence of the faith', year: 155, dateNote: 'Apology c. AD 155; martyred c. 165', era: 'fathers', place: 'rome', people: [], extra: true,
    source: 'Justin, First Apology; Dialogue with Trypho',
    summary: 'A philosopher turned Christian, Justin addresses the emperor, explains the faith, and describes Sunday worship: readings from “the memoirs of the apostles” and the prophets, a sermon, prayer and the Eucharist. He argues at length from Old Testament prophecy.',
    scripture: [
      { ref: '1PE 3:15', note: '“Always being prepared to make a defence to anyone who asks you for a reason for the hope that is in you.”' },
    ],
  },
  {
    id: 'irenaeus', title: 'Irenaeus writes Against Heresies', year: 180, era: 'fathers', people: [], extra: true,
    source: 'Irenaeus, Against Heresies',
    summary: 'Irenaeus, bishop of Lyons and a hearer of Polycarp, answers the Gnostics. He defends one God, Creator and Father, the four Gospels and no others, and the faith handed down from the apostles through the bishops.',
    scripture: [
      { ref: '1JN 4:2-3', note: 'Every spirit that confesses that Jesus Christ has come in the flesh is from God: an early test against those who denied his flesh.' },
      { ref: '1TI 6:20', note: '“Avoid the irreverent babble and contradictions of what is falsely called knowledge (gnōsis)”: Irenaeus takes his full title from this verse.' },
    ],
  },
  {
    id: 'decius', title: 'Persecution under Decius', year: 250, era: 'fathers', people: [], extra: true,
    source: 'Cyprian, On the Lapsed; Eusebius, Church History 6.39–41; surviving sacrifice certificates',
    summary: 'For the first time an emperor orders everyone in the empire to sacrifice to the gods and obtain a certificate. Many Christians die; many lapse, and the church divides over whether to restore them.',
    scripture: [
      { ref: 'MAT 10:32-33', note: '“Whoever denies me before men, I also will deny before my Father.” The question of the lapsed turned on verses like these, and on forgiveness.' },
    ],
  },
  {
    id: 'diocletian', title: 'The Great Persecution', year: 303, dateNote: 'AD 303–311', era: 'fathers', people: [], extra: true,
    source: 'Lactantius, On the Deaths of the Persecutors; Eusebius, Church History 8',
    summary: 'Diocletian orders churches destroyed, Scriptures surrendered and burned, and clergy arrested. It is the last and fiercest persecution by the Roman state.',
    scripture: [
      { ref: 'REV 2:10', note: '“You will have tribulation for ten days.” Orosius and later writers counted ten Roman persecutions, this the last, and some matched them to these ten days; Augustine doubted the count (City of God 18.52), and most readers take the ten days as a short, limited time.' },
    ],
  },
  {
    id: 'constantine', title: 'Constantine and the Edict of Milan', year: 313, dateNote: 'Battle of the Milvian Bridge, AD 312', era: 'fathers', place: 'rome', people: [], extra: true,
    source: 'Lactantius, On the Deaths of the Persecutors 44, 48; Eusebius, Life of Constantine',
    summary: 'Constantine wins Rome under the sign of Christ, and with Licinius grants freedom of worship to all, returning confiscated church property. The persecuted church becomes the favoured church.',
    scripture: [
      { ref: 'PSA 98:1-2', note: 'Eusebius opens the last book of his Church History, on the church’s new peace, with “Sing to the LORD a new song, for he has done marvellous things,” reading the change as God’s doing. Others since have seen the alliance of church and empire as a mixed blessing.' },
      { ref: '1TI 2:1-2', note: 'Prayer “for kings and all who are in high positions, that we may lead a peaceful and quiet life.”' },
    ],
  },
  {
    id: 'nicaea', title: 'Council of Nicaea', year: 325, era: 'fathers', people: [], extra: true,
    source: 'The Nicene Creed and canons; Athanasius, On the Decrees; Eusebius, Life of Constantine 3',
    summary: 'About 300 bishops gather at Nicaea against Arius, who taught that the Son was created. They confess the Son “of one substance (homoousios) with the Father.”',
    scripture: [
      { ref: 'JHN 1:1-3', note: '“The Word was God,” and all things were made through him: central to the case against Arius.' },
      { ref: 'COL 1:15', note: '“The firstborn of all creation”: Arius read this as the Son being made; Athanasius as his supremacy over creation.' },
      { ref: 'PRO 8:22', note: 'Wisdom says “The LORD created (or possessed) me at the beginning of his work”: a key verse in the debate.' },
    ],
  },
  {
    id: 'athanasius-canon', title: 'Athanasius lists the 27 books', year: 367, era: 'fathers', place: 'aee7248', people: [], extra: true,
    source: 'Athanasius, Festal Letter 39',
    summary: 'In his Easter letter, Athanasius of Alexandria lists exactly the 27 books of today’s New Testament as Scripture, the earliest list to do so. Councils at Hippo (393) and Carthage (397) agree.',
    scripture: [
      { ref: '2TI 3:16', note: '“All Scripture is breathed out by God.”' },
      { ref: '2PE 3:15-16', note: 'Peter already counts Paul’s letters with “the other Scriptures.”' },
    ],
  },
  {
    id: 'constantinople', title: 'Council of Constantinople', year: 381, era: 'fathers', people: [], extra: true,
    source: 'The Niceno-Constantinopolitan Creed',
    summary: 'A year after Theodosius makes Nicene Christianity the empire’s religion, the council confirms Nicaea and confesses the Holy Spirit, “the Lord and giver of life, who proceeds from the Father.” This is the Nicene Creed said today.',
    scripture: [
      { ref: 'JHN 15:26', note: '“The Spirit of truth, who proceeds from the Father”: the creed takes its words from this verse.' },
    ],
  },
  {
    id: 'augustine', title: 'Augustine’s conversion', year: 386, era: 'fathers', people: [], extra: true,
    source: 'Augustine, Confessions 8.12',
    summary: 'In a garden in Milan, Augustine hears a child’s voice chanting “Take up and read,” opens Paul’s letters, and reads the passage that ends his long resistance. He becomes the most influential theologian of the Latin West.',
    scripture: [
      { ref: 'ROM 13:13-14', note: 'The passage Augustine read: “not in orgies and drunkenness… but put on the Lord Jesus Christ.”' },
    ],
  },
  {
    id: 'vulgate', title: 'Jerome’s Latin Bible', year: 405, dateNote: 'Completed c. AD 405', era: 'fathers', place: 'bethlehem', people: [], extra: true,
    source: 'Jerome’s prefaces and letters',
    summary: 'Working in Bethlehem, Jerome translates the Old Testament from the Hebrew and revises the Latin Gospels. His version, the Vulgate, becomes the Bible of the West for a thousand years.',
    scripture: [],
  },
  {
    id: 'rome-sacked', title: 'Rome sacked by the Visigoths', year: 410, era: 'fathers', place: 'rome', people: [], extra: true,
    source: 'Augustine, City of God; Jerome, Letter 127',
    summary: 'Alaric’s Goths sack Rome, the first time in 800 years. Pagans blame the Christians; Augustine answers with The City of God, contrasting the city of this world with the city of God.',
    scripture: [
      { ref: '2TH 2:6-7', note: 'Tertullian and others had taken “what is restraining” the lawless one to be the Roman empire, so its decline was watched closely.' },
      { ref: 'DAN 2:41-43', note: 'Jerome, in his commentary on Daniel (c. 407), saw the iron mixed with clay in a Rome that had been the strongest of kingdoms and was now the weakest.' },
      { ref: 'HEB 13:14', note: '“Here we have no lasting city, but we seek the city that is to come”: the theme of Augustine’s answer.' },
    ],
  },
  {
    id: 'chalcedon', title: 'Council of Chalcedon', year: 451, era: 'fathers', people: [], extra: true,
    source: 'The Definition of Chalcedon; the Tome of Leo',
    summary: 'The council confesses one Christ “in two natures, without confusion, without change, without division, without separation,” fully God and fully man. Several eastern churches do not accept its wording, and remain apart to this day.',
    scripture: [
      { ref: 'JHN 1:14', note: '“The Word became flesh and dwelt among us.”' },
      { ref: 'PHP 2:6-8', note: 'He was in the form of God, and took the form of a servant.' },
    ],
  },
];
