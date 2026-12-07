// Topical research: curated syntheses. Each topic gathers the texts, groups them,
// sets out the main traditions fairly, names the real tensions, and offers a synthesis
// of what the texts jointly establish. Scripture text itself is loaded live.

export interface TopicRef { ref: string; note: string }
export interface TopicCategory { title: string; summary: string; refs: TopicRef[] }
export interface TopicView { name: string; held: string; summary: string; keyTexts: string[] }

export interface Topic {
  id: string;
  title: string;
  field: string;
  question: string;
  overview: string;
  categories: TopicCategory[];
  views: TopicView[];
  tensions: { title: string; refs: string[]; text: string }[];
  synthesis: string;
  accent: string;
}

export const TOPICS: Topic[] = [
  {
    id: 'soteriology',
    title: 'Soteriology',
    field: 'The doctrine of salvation',
    question: 'What does it mean to be saved, how does it happen, and who brings it about?',
    accent: '#3554c4',
    overview:
      'Scripture presents salvation as God’s rescue of sinners from guilt, power and penalty of sin, accomplished in the death and resurrection of Christ and received by faith. It spans past (justified), present (being sanctified) and future (glorified) tenses. Traditions agree on these broad lines and divide over the relation between divine and human agency, the nature of justification, and the role of the sacraments.',
    categories: [
      { title: 'The human predicament', summary: 'Sin is universal, separates from God, and brings death; humanity cannot remedy it alone.', refs: [
        { ref: 'ROM 3:23', note: 'All have sinned and fall short' },
        { ref: 'EPH 2:1-3', note: 'Dead in trespasses, by nature children of wrath' },
        { ref: 'ISA 59:2', note: 'Iniquities have separated you from your God' },
        { ref: 'ROM 6:23', note: 'The wages of sin is death' },
      ] },
      { title: 'God’s gracious initiative', summary: 'Salvation originates in the love and mercy of God, not human merit.', refs: [
        { ref: 'EPH 2:8-9', note: 'By grace through faith, not of works' },
        { ref: 'TIT 3:4-7', note: 'Not by works of righteousness, but by his mercy' },
        { ref: 'ROM 5:8', note: 'While we were still sinners, Christ died for us' },
        { ref: 'JHN 6:44', note: 'No one can come unless the Father draws him' },
      ] },
      { title: 'The work of Christ (atonement)', summary: 'Christ’s death is described as substitution, ransom, sacrifice, propitiation, reconciliation and victory over evil powers.', refs: [
        { ref: 'ISA 53:5-6', note: 'He was pierced for our transgressions' },
        { ref: 'MRK 10:45', note: 'A ransom for many' },
        { ref: 'ROM 3:24-26', note: 'Propitiation by his blood; God just and justifier' },
        { ref: '2CO 5:21', note: 'Made sin for us, that we might become righteousness' },
        { ref: 'COL 2:13-15', note: 'Disarmed the powers, triumphing over them' },
        { ref: '1PE 2:24', note: 'Bore our sins in his body on the tree' },
      ] },
      { title: 'Faith and repentance', summary: 'The human response: turning from sin and trusting Christ.', refs: [
        { ref: 'MRK 1:15', note: 'Repent and believe the gospel' },
        { ref: 'ACT 16:31', note: 'Believe in the Lord Jesus and you will be saved' },
        { ref: 'ROM 10:9-10', note: 'Confess with your mouth, believe in your heart' },
        { ref: 'ACT 2:38', note: 'Repent and be baptized for forgiveness' },
      ] },
      { title: 'Justification', summary: 'God’s verdict that the sinner is in the right with him.', refs: [
        { ref: 'ROM 4:5', note: 'God justifies the ungodly; faith counted as righteousness' },
        { ref: 'ROM 5:1', note: 'Justified by faith, we have peace with God' },
        { ref: 'GAL 2:16', note: 'Not by works of the law but through faith in Christ' },
        { ref: 'JAS 2:24', note: 'Justified by works and not by faith alone' },
      ] },
      { title: 'New birth', summary: 'Salvation includes inner renewal by the Spirit.', refs: [
        { ref: 'EZK 36:26', note: 'A new heart and a new spirit' },
        { ref: 'JHN 3:3-8', note: 'You must be born again / from above' },
        { ref: 'TIT 3:5', note: 'Washing of regeneration and renewal of the Holy Spirit' },
      ] },
      { title: 'Perseverance and warning', summary: 'Texts of strong assurance stand beside serious warnings against falling away.', refs: [
        { ref: 'JHN 10:27-29', note: 'No one will snatch them out of my hand' },
        { ref: 'PHP 1:6', note: 'He who began a good work will complete it' },
        { ref: 'HEB 6:4-6', note: 'Impossible to restore those who have fallen away' },
        { ref: 'PHP 2:12-13', note: 'Work out your salvation, for God works in you' },
      ] },
      { title: 'The scope of salvation', summary: 'God desires all to be saved; yet Scripture also speaks of election.', refs: [
        { ref: '1TI 2:4', note: 'Desires all people to be saved' },
        { ref: '2PE 3:9', note: 'Not wishing that any should perish' },
        { ref: 'ROM 9:15-16', note: 'Not of him who wills, but of God who has mercy' },
        { ref: 'ACT 13:48', note: 'As many as were appointed to eternal life believed' },
      ] },
    ],
    views: [
      { name: 'Reformed (Calvinist)', held: 'Presbyterian, Reformed, many Baptists', summary: 'God unconditionally elects a people, Christ’s death secures their salvation, the Spirit regenerates them irresistibly so that they believe, and God preserves them to the end. Justification is a forensic declaration based on Christ’s imputed righteousness, received by faith alone.', keyTexts: ['ROM 8:29-30', 'EPH 1:4-5', 'JHN 6:37-44', 'ROM 9:15-16'] },
      { name: 'Arminian / Wesleyan', held: 'Methodist, Nazarene, many Pentecostals and Baptists', summary: 'Prevenient grace enables every person to respond; election is grounded in God’s foreknowledge of faith; grace can be resisted, and true believers can fall away. Wesleyans add an emphasis on entire sanctification — perfect love.', keyTexts: ['1TI 2:4', 'ACT 7:51', 'HEB 6:4-6', 'TIT 2:11'] },
      { name: 'Lutheran', held: 'Lutheran churches', summary: 'Conversion is wholly God’s work through Word and sacrament, yet those who perish do so by their own resistance. Justification by faith alone is the article on which the church stands or falls; baptism is a real means of grace.', keyTexts: ['ROM 3:28', 'ROM 10:17', 'TIT 3:5', 'ROM 4:4-5'] },
      { name: 'Roman Catholic', held: 'Catholic Church', summary: 'Justification is both forgiveness and inner renewal, begun in baptism, received by faith working through love, increased by cooperation with grace, and restored by penance. Grace has primacy; merit is itself God’s gift.', keyTexts: ['GAL 5:6', 'JAS 2:24', 'JHN 6:53-54', 'ROM 2:6-7'] },
      { name: 'Eastern Orthodox', held: 'Orthodox churches', summary: 'Salvation is theosis — participation in the divine life, healing of human nature united to God in Christ. Synergy between grace and human freedom; less use of forensic categories.', keyTexts: ['2PE 1:4', 'JHN 17:21-23', '2CO 3:18', 'PHP 2:12-13'] },
    ],
    tensions: [
      { title: 'Paul and James on justification', refs: ['ROM 3:28', 'JAS 2:24'], text: 'Paul denies justification by “works of the law”; James denies justification by a faith that has no works. Most traditions harmonize by distinguishing initial justification from its demonstration, or Paul’s “works of the law” from James’s “works of faith.”' },
      { title: 'Sovereignty and responsibility', refs: ['PHP 2:12-13', 'ACT 2:23'], text: 'Scripture affirms God’s determining purpose and real human accountability, often in the same breath, without explaining how they fit.' },
      { title: 'Assurance and warning', refs: ['JHN 10:28', 'HEB 6:4-6'], text: 'Promises of preservation and warnings of apostasy are read as either means God uses to preserve believers, or as genuine possibilities of loss.' },
      { title: 'Extent of the atonement', refs: ['1JN 2:2', 'JHN 10:15'], text: 'Christ is the propitiation “for the whole world,” and he lays down his life “for the sheep.” Positions range from definite (particular) atonement to unlimited atonement.' },
    ],
    synthesis:
      'Across the texts, salvation is (1) God’s initiative, rooted in love and grace; (2) accomplished by Christ’s death and resurrection, interpreted through many complementary images; (3) received by repentant faith that inevitably bears fruit; and (4) brought to completion at the resurrection. The traditions agree on far more than they dispute. Their differences arise mainly where Scripture holds two truths in tension — divine sovereignty and human response, assurance and warning — and where they weight forensic or participatory language differently.',
  },
  {
    id: 'christology',
    title: 'Christology',
    field: 'The person and work of Christ',
    question: 'Who is Jesus of Nazareth — and how can he be both God and man?',
    accent: '#b0447e',
    overview:
      'The New Testament presents Jesus as the promised Messiah, truly human, and yet identified with Israel’s one God — sharing his name, worship, creative work and throne. The early church formulated this at Nicaea (325) and Chalcedon (451): one person in two natures, “without confusion, change, division or separation.”',
    categories: [
      { title: 'Pre-existence and deity', summary: 'Jesus existed before creation and is identified with God.', refs: [
        { ref: 'JHN 1:1-3', note: 'The Word was God; all things made through him' },
        { ref: 'JHN 8:58', note: '“Before Abraham was, I am”' },
        { ref: 'PHP 2:6-7', note: 'Being in the form of God… emptied himself' },
        { ref: 'COL 1:15-17', note: 'In him all things were created' },
        { ref: 'HEB 1:3', note: 'Radiance of God’s glory, exact imprint of his nature' },
        { ref: 'JHN 20:28', note: '“My Lord and my God!”' },
      ] },
      { title: 'True humanity', summary: 'He was born, grew, hungered, wept, was tempted and died.', refs: [
        { ref: 'JHN 1:14', note: 'The Word became flesh' },
        { ref: 'LUK 2:52', note: 'Increased in wisdom and stature' },
        { ref: 'HEB 2:17', note: 'Made like his brothers in every respect' },
        { ref: 'HEB 4:15', note: 'Tempted in every way, yet without sin' },
        { ref: 'JHN 11:35', note: 'Jesus wept' },
      ] },
      { title: 'Messiah and fulfillment', summary: 'Jesus fulfills Israel’s hopes for a Davidic king and suffering servant.', refs: [
        { ref: 'ISA 9:6-7', note: 'Mighty God, on the throne of David' },
        { ref: 'MIC 5:2', note: 'Ruler from Bethlehem, whose origin is from of old' },
        { ref: 'MAT 16:16', note: '“You are the Christ, the Son of the living God”' },
        { ref: 'LUK 24:27', note: 'Beginning with Moses, all the Scriptures concerning himself' },
      ] },
      { title: 'Titles', summary: 'Son of Man, Son of God, Lord — each carrying Old Testament weight.', refs: [
        { ref: 'DAN 7:13-14', note: 'One like a son of man receiving everlasting dominion' },
        { ref: 'MRK 14:62', note: 'Jesus applies Daniel 7 and Psalm 110 to himself' },
        { ref: 'PHP 2:9-11', note: 'The name above every name — echoing Isaiah 45:23' },
        { ref: 'ACT 2:36', note: 'God has made him both Lord and Christ' },
      ] },
      { title: 'Prophet, priest and king', summary: 'Christ fulfills the three anointed offices of Israel.', refs: [
        { ref: 'ACT 3:22', note: 'The prophet like Moses (Deut 18:15)' },
        { ref: 'HEB 7:24-27', note: 'A permanent priesthood; offered himself once for all' },
        { ref: 'REV 19:16', note: 'King of kings and Lord of lords' },
        { ref: '1TI 2:5', note: 'One mediator, the man Christ Jesus' },
      ] },
      { title: 'Death, resurrection and exaltation', summary: 'Vindicated as Son of God by the resurrection; seated at God’s right hand.', refs: [
        { ref: '1CO 15:3-8', note: 'Died, buried, raised, appeared' },
        { ref: 'ROM 1:4', note: 'Declared Son of God in power by the resurrection' },
        { ref: 'EPH 1:20-22', note: 'Seated far above all rule and authority' },
        { ref: 'ACT 1:9-11', note: 'Ascended, and will come again in the same way' },
      ] },
    ],
    views: [
      { name: 'Chalcedonian orthodoxy', held: 'Catholic, Orthodox, and historic Protestant churches', summary: 'One divine person, the eternal Son, who assumed a complete human nature. Two natures, each retaining its properties, united in one person. Jesus has a human mind and will as well as divine (Third Council of Constantinople, 681).', keyTexts: ['JHN 1:14', 'PHP 2:6-8', 'COL 2:9', 'MAT 26:39'] },
      { name: 'Miaphysite', held: 'Oriental Orthodox (Coptic, Armenian, Ethiopian, Syriac)', summary: 'One united divine-human nature of the incarnate Word, without mixture. Modern dialogues have widely concluded that the difference with Chalcedon is largely terminological.', keyTexts: ['JHN 1:14', 'JHN 10:30'] },
      { name: 'Kenotic christology', held: 'Various modern Protestant theologians', summary: 'In becoming man the Son “emptied himself” (Phil 2:7) by voluntarily limiting the use or exercise of divine attributes such as omniscience. Versions range from orthodox to revisionist.', keyTexts: ['PHP 2:7', 'MRK 13:32', 'LUK 2:52'] },
      { name: 'Non-trinitarian views', held: 'Arianism (4th c.); today Jehovah’s Witnesses, Unitarians, Oneness Pentecostals (modalist)', summary: 'Either the Son is the first and highest creature (Arian), or Jesus is a uniquely inspired human (Unitarian), or Father, Son and Spirit are modes of one person (Oneness). Rejected by the creeds as failing to account for the full witness of Scripture.', keyTexts: ['PRO 8:22', 'COL 1:15', 'JHN 14:28'] },
    ],
    tensions: [
      { title: 'Limited knowledge', refs: ['MRK 13:32', 'JHN 21:17'], text: 'The Son does not know the day or hour, yet Peter says, “Lord, you know everything.” Classical christology assigns these to his human and divine natures respectively.' },
      { title: 'Equal with, yet subordinate to, the Father', refs: ['JHN 10:30', 'JHN 14:28'], text: '“I and the Father are one” and “the Father is greater than I.” Readings include the incarnate state, eternal relations of origin, or functional subordination (itself debated).' },
      { title: '“Firstborn of all creation”', refs: ['COL 1:15-16', 'PSA 89:27'], text: 'Read by Arians as “first created,” by orthodox interpreters as preeminent heir, since the next verse says all things were created through him.' },
      { title: 'How early was “high” christology?', refs: ['PHP 2:6-11', '1CO 8:6'], text: 'Some scholars trace a gradual development from a human Messiah to a divine Christ; others (e.g. Hurtado, Bauckham) argue that worship of Jesus within Jewish monotheism appears from the very earliest letters.' },
    ],
    synthesis:
      'The texts converge on a Jesus who stands on both sides of the Creator–creature line: he does what only Israel’s God does (creates, forgives, receives worship, sits on the divine throne) and he lives a fully human life of growth, dependence, suffering and death. The creeds do not explain this mystery so much as fence it — guarding against denying either the deity (Arianism), the humanity (Docetism), the unity of the person (Nestorianism) or the distinctness of the natures (Eutychianism).',
  },
  {
    id: 'eschatology',
    title: 'Eschatology',
    field: 'The last things',
    question: 'How will God bring history to its goal — and what happens after death?',
    accent: '#2a8b9b',
    overview:
      'Biblical eschatology is not only about the end; it is about the kingdom of God that has already broken in through Jesus and awaits consummation at his return. Christians universally confess Christ’s return, the resurrection of the dead, final judgment and the new creation. They disagree about the millennium, the sequence of events, and how to read prophetic and apocalyptic texts.',
    categories: [
      { title: 'The kingdom: already and not yet', summary: 'The kingdom is present in Jesus’ ministry but still to come in fullness.', refs: [
        { ref: 'MRK 1:15', note: 'The kingdom of God is at hand' },
        { ref: 'LUK 17:20-21', note: 'The kingdom is in your midst' },
        { ref: 'MAT 6:10', note: 'Your kingdom come' },
        { ref: '1CO 15:24-26', note: 'He must reign until he has put all enemies under his feet' },
      ] },
      { title: 'The return of Christ', summary: 'Personal, visible and glorious.', refs: [
        { ref: 'ACT 1:11', note: 'Will come in the same way you saw him go' },
        { ref: '1TH 4:16-17', note: 'The Lord will descend; we will be caught up' },
        { ref: 'MAT 24:30-31', note: 'The Son of Man coming on the clouds' },
        { ref: 'TIT 2:13', note: 'The blessed hope, the appearing of our great God and Savior' },
      ] },
      { title: 'Resurrection of the body', summary: 'Not escape from the body but its transformation.', refs: [
        { ref: 'DAN 12:2', note: 'Many who sleep in the dust will awake' },
        { ref: 'JHN 5:28-29', note: 'All in the tombs will hear his voice' },
        { ref: '1CO 15:42-44', note: 'Sown perishable, raised imperishable' },
      ] },
      { title: 'Death and the intermediate state', summary: 'Believers who die are “with Christ” while awaiting resurrection.', refs: [
        { ref: 'LUK 23:43', note: '“Today you will be with me in paradise”' },
        { ref: 'PHP 1:23', note: 'To depart and be with Christ' },
        { ref: '2CO 5:8', note: 'Away from the body, at home with the Lord' },
      ] },
      { title: 'Tribulation and antichrist', summary: 'A time of distress and an opposing figure precede the end.', refs: [
        { ref: 'DAN 9:27', note: 'The seventieth week' },
        { ref: 'MAT 24:21', note: 'Great tribulation' },
        { ref: '2TH 2:3-4', note: 'The man of lawlessness' },
        { ref: '1JN 2:18', note: 'Many antichrists have come' },
      ] },
      { title: 'The millennium', summary: 'The one explicit passage on a thousand-year reign.', refs: [
        { ref: 'REV 20:1-6', note: 'Satan bound; saints reign with Christ a thousand years' },
        { ref: 'ISA 65:20-25', note: 'Long life and peace — read of a millennium or the new creation' },
      ] },
      { title: 'Israel’s future', summary: 'Paul anticipates a future turning of Israel to Christ.', refs: [
        { ref: 'ZEC 12:10', note: 'They will look on him whom they have pierced' },
        { ref: 'ROM 11:25-27', note: 'And so all Israel will be saved' },
      ] },
      { title: 'Final judgment', summary: 'All will give account before Christ.', refs: [
        { ref: 'MAT 25:31-46', note: 'The sheep and the goats' },
        { ref: '2CO 5:10', note: 'All must appear before the judgment seat of Christ' },
        { ref: 'REV 20:11-15', note: 'The great white throne' },
      ] },
      { title: 'New creation', summary: 'The goal is a renewed heavens and earth where God dwells with his people.', refs: [
        { ref: 'ISA 65:17', note: 'New heavens and a new earth' },
        { ref: 'ROM 8:19-23', note: 'Creation set free from bondage to decay' },
        { ref: '2PE 3:13', note: 'In which righteousness dwells' },
        { ref: 'REV 21:1-5', note: 'God will dwell with them; behold, I make all things new' },
      ] },
    ],
    views: [
      { name: 'Historic premillennialism', held: 'Many early fathers (e.g. Irenaeus); G. E. Ladd; many evangelicals', summary: 'Christ returns after a period of tribulation and then reigns on earth for a millennium before the final judgment and new creation. The church passes through the tribulation.', keyTexts: ['REV 20:4-6', '1CO 15:23-24', 'MAT 24:29-31'] },
      { name: 'Dispensational premillennialism', held: 'Many evangelical and independent churches; Scofield, Ryrie, Walvoord', summary: 'The church is raptured before a seven-year tribulation (Daniel’s seventieth week); Christ then returns and reigns from Jerusalem for a literal thousand years, fulfilling promises to national Israel.', keyTexts: ['1TH 4:16-17', 'DAN 9:24-27', 'REV 3:10', 'ROM 11:25-27'] },
      { name: 'Amillennialism', held: 'Augustine; Catholic, Orthodox, Lutheran and most Reformed churches', summary: 'The “thousand years” symbolizes the present reign of Christ and the saints between his first and second comings; Satan is bound in that the gospel goes to the nations. One return, one resurrection, one judgment.', keyTexts: ['REV 20:1-6', 'MAT 12:29', 'JHN 5:28-29', 'EPH 1:20-22'] },
      { name: 'Postmillennialism', held: 'Many Puritans; Jonathan Edwards; some Reformed today', summary: 'Through the Spirit-empowered gospel, the world will be largely Christianized in a long era of peace before Christ returns.', keyTexts: ['MAT 13:31-33', 'PSA 110:1', 'MAT 28:18-20', 'ISA 2:2-4'] },
    ],
    tensions: [
      { title: '“This generation”', refs: ['MAT 24:34', 'MAT 24:36'], text: 'Jesus says all these things will happen within “this generation,” yet no one knows the day. Preterist readings see much fulfilled in AD 70; futurist readings see a double reference or “this race.”' },
      { title: 'One return or two stages?', refs: ['1TH 4:16-17', 'MAT 24:29-31'], text: 'Whether the “catching up” and the visible coming are one event or separated by the tribulation.' },
      { title: 'The final state of the lost', refs: ['MAT 25:46', 'MAT 10:28', 'COL 1:20'], text: 'Eternal conscious punishment is the majority historic view; conditional immortality (annihilationism) and hopeful universalism are held by minorities, each appealing to different texts.' },
      { title: 'Reading Revelation', refs: ['REV 1:1-3', 'REV 1:19'], text: 'Preterist (mostly fulfilled in the first century), historicist (church history), futurist (still to come) and idealist (timeless pattern) approaches; many interpreters combine them.' },
    ],
    synthesis:
      'Scripture’s future hope is concrete and earthly as well as heavenly: the risen Christ will return, the dead will be raised bodily, all will be judged in righteousness, and God will renew creation and dwell with his people. The millennial debate turns largely on how Revelation 20 relates to the rest of the canon and on how literally Old Testament restoration promises should be fulfilled. The practical thrust of every eschatological passage is the same: watchfulness, holiness, perseverance and hope.',
  },
  {
    id: 'baptism',
    title: 'Baptism',
    field: 'Sacraments and ordinances',
    question: 'What is baptism, who should receive it, and what does it accomplish?',
    accent: '#2f6fd6',
    overview:
      'Baptism is commanded by Jesus and practiced universally in the New Testament as the rite of entry into the Christian community. Texts closely link it with repentance, faith, forgiveness, the Spirit and union with Christ in his death and resurrection. Churches divide over its recipients (believers only, or also infants), its efficacy (sign or means of grace), and its mode.',
    categories: [
      { title: 'Background and John’s baptism', summary: 'Prophetic cleansing imagery and John’s baptism of repentance prepared for Christian baptism.', refs: [
        { ref: 'EZK 36:25-27', note: 'I will sprinkle clean water on you' },
        { ref: 'MAT 3:11', note: 'I baptize with water; he will baptize with the Spirit and fire' },
        { ref: 'ACT 19:3-5', note: 'Disciples of John rebaptized in the name of Jesus' },
      ] },
      { title: 'Jesus’ baptism and commission', summary: 'Jesus is baptized and commands his disciples to baptize the nations.', refs: [
        { ref: 'MAT 3:13-17', note: 'To fulfill all righteousness' },
        { ref: 'MAT 28:19', note: 'Baptizing them in the name of the Father, Son and Holy Spirit' },
      ] },
      { title: 'Baptism with repentance and faith', summary: 'In Acts, baptism follows promptly upon hearing and believing.', refs: [
        { ref: 'ACT 2:38', note: 'Repent and be baptized… for forgiveness' },
        { ref: 'ACT 8:36-38', note: 'The Ethiopian: “What prevents me from being baptized?”' },
        { ref: 'ACT 16:31-33', note: 'The jailer and his household believed and were baptized' },
      ] },
      { title: 'Union with Christ', summary: 'Baptism enacts dying and rising with Christ.', refs: [
        { ref: 'ROM 6:3-4', note: 'Buried with him by baptism into death' },
        { ref: 'COL 2:11-12', note: 'Circumcision made without hands… buried with him in baptism' },
        { ref: 'GAL 3:27', note: 'Baptized into Christ, you have put on Christ' },
      ] },
      { title: 'Baptism, cleansing and salvation', summary: 'Strong sacramental language that each tradition must interpret.', refs: [
        { ref: 'ACT 22:16', note: 'Be baptized and wash away your sins' },
        { ref: '1PE 3:21', note: 'Baptism now saves you — not removal of dirt but an appeal to God' },
        { ref: 'TIT 3:5', note: 'The washing of regeneration' },
        { ref: 'JHN 3:5', note: 'Born of water and the Spirit' },
      ] },
      { title: 'Households and children', summary: 'Whole households are baptized; the promise is “for you and your children.”', refs: [
        { ref: 'ACT 16:15', note: 'Lydia and her household' },
        { ref: '1CO 1:16', note: 'The household of Stephanas' },
        { ref: 'ACT 2:39', note: 'The promise is for you and for your children' },
        { ref: 'MRK 10:14', note: 'Let the little children come to me' },
      ] },
      { title: 'Spirit baptism', summary: 'The Spirit’s coming relates to water baptism in varied sequences in Acts.', refs: [
        { ref: 'ACT 1:5', note: 'You will be baptized with the Holy Spirit' },
        { ref: 'ACT 8:14-17', note: 'Samaritans baptized, later receive the Spirit' },
        { ref: 'ACT 10:44-48', note: 'Cornelius receives the Spirit before water baptism' },
        { ref: '1CO 12:13', note: 'In one Spirit we were all baptized into one body' },
      ] },
      { title: 'Mode', summary: 'Descriptions suggest going down into water; the word can also mean wash.', refs: [
        { ref: 'MRK 1:10', note: 'Coming up out of the water' },
        { ref: 'ACT 8:38-39', note: 'Both went down into the water' },
        { ref: 'MRK 7:4', note: 'baptizō used of washing cups and pots' },
      ] },
    ],
    views: [
      { name: 'Believer’s baptism (Baptist)', held: 'Baptists, many evangelicals and free churches', summary: 'Baptism is an ordinance for those who profess faith, ideally by immersion, picturing union with Christ. It signifies rather than conveys regeneration. Household texts are read as households that believed.', keyTexts: ['ACT 2:41', 'ACT 8:36-38', 'ROM 6:3-4', 'COL 2:12'] },
      { name: 'Covenantal infant baptism (Reformed)', held: 'Presbyterian, Reformed, many Anglicans', summary: 'Baptism is the new-covenant sign corresponding to circumcision, given to believers and their children. It is a means of grace, effective as the Spirit wills, not automatically regenerating.', keyTexts: ['GEN 17:7', 'COL 2:11-12', 'ACT 2:39', 'ACT 16:15'] },
      { name: 'Baptismal regeneration (Lutheran)', held: 'Lutheran churches', summary: 'Baptism is God’s work through water and Word that truly forgives and regenerates, given to infants who receive it by Spirit-worked faith.', keyTexts: ['TIT 3:5', '1PE 3:21', 'ACT 2:38', 'MRK 10:14'] },
      { name: 'Sacramental (Catholic and Orthodox)', held: 'Catholic and Orthodox churches', summary: 'Baptism removes original and actual sin and incorporates into Christ and the church; infants are baptized. Orthodoxy baptizes by triple immersion and immediately chrismates and communes the child.', keyTexts: ['JHN 3:5', 'ACT 22:16', 'ROM 6:3-4'] },
      { name: 'Believers’ baptism for remission (Restorationist)', held: 'Churches of Christ, Christian Churches', summary: 'Immersion of penitent believers is the point at which God forgives sins, following the pattern of Acts.', keyTexts: ['ACT 2:38', 'ACT 22:16', 'MRK 16:16'] },
      { name: 'Two-stage Spirit baptism (Pentecostal)', held: 'Classical Pentecostals', summary: 'Water baptism of believers by immersion, and a distinct, subsequent baptism in the Spirit for empowerment, evidenced by tongues.', keyTexts: ['ACT 2:4', 'ACT 8:14-17', 'ACT 19:1-6'] },
    ],
    tensions: [
      { title: 'Sign or means?', refs: ['1PE 3:21', '1CO 1:17'], text: '“Baptism now saves you,” yet Paul says Christ did not send him to baptize but to preach. Traditions differ on how the sign and the thing signified relate.' },
      { title: 'Order of Spirit and water', refs: ['ACT 8:16', 'ACT 10:47'], text: 'Acts records the Spirit given after, before and with water baptism, resisting a single formula.' },
      { title: 'Infants', refs: ['ACT 2:39', 'ACT 8:12'], text: 'No text explicitly records or forbids infant baptism; arguments rest on covenant continuity or on the pattern of profession.' },
      { title: 'Mark 16:16', refs: ['MRK 16:16'], text: 'This text is absent from the earliest manuscripts of Mark, so most interpreters avoid building doctrine on it alone.' },
    ],
    synthesis:
      'The New Testament treats baptism not as optional but as the normal, prompt response to the gospel, tied inseparably to repentance, faith, forgiveness, the gift of the Spirit and incorporation into Christ’s body. Its rich language — washing, burial, new birth, putting on Christ — resists reduction to bare symbol, while its consistent pairing with faith resists mechanical views. Disagreements over infants and efficacy largely follow from prior convictions about the continuity of the covenants.',
  },
  {
    id: 'covenants',
    title: 'Dispensationalism & Covenant Theology',
    field: 'Biblical frameworks',
    question: 'How do the testaments fit together — and how do Israel and the church relate?',
    accent: '#7a59c2',
    overview:
      'These are overarching frameworks for reading the whole Bible. Covenant theology sees one covenant of grace unfolding through successive administrations, with one people of God. Dispensationalism distinguishes God’s purposes for Israel and the church and expects literal fulfillment of national promises to Israel. Mediating positions — progressive dispensationalism and progressive covenantalism — have narrowed the gap.',
    categories: [
      { title: 'The biblical covenants', summary: 'The storyline advances through covenants with Noah, Abraham, Israel, David, and the new covenant.', refs: [
        { ref: 'GEN 9:9-17', note: 'Noah: never again a flood' },
        { ref: 'GEN 12:1-3', note: 'Abraham: land, seed, blessing to all nations' },
        { ref: 'EXO 19:5-6', note: 'Sinai: a kingdom of priests' },
        { ref: '2SA 7:12-16', note: 'David: an everlasting throne' },
        { ref: 'JER 31:31-34', note: 'The new covenant' },
        { ref: 'LUK 22:20', note: 'This cup is the new covenant in my blood' },
      ] },
      { title: 'Is there a covenant with Adam?', summary: 'Texts used for a pre-fall “covenant of works.”', refs: [
        { ref: 'HOS 6:7', note: '“Like Adam they transgressed the covenant” (or “at Adam”)' },
        { ref: 'ROM 5:12-21', note: 'Adam and Christ as two representative heads' },
        { ref: 'GEN 3:15', note: 'The first gospel promise' },
      ] },
      { title: 'Israel and the church', summary: 'Texts of continuity and of distinction.', refs: [
        { ref: 'ROM 9:6-8', note: 'Not all who are descended from Israel belong to Israel' },
        { ref: 'GAL 3:7-9', note: 'Those of faith are sons of Abraham' },
        { ref: 'GAL 3:29', note: 'If you are Christ’s, you are Abraham’s offspring' },
        { ref: 'EPH 2:11-22', note: 'One new man; fellow citizens' },
        { ref: '1PE 2:9-10', note: 'Israel’s titles applied to the church' },
        { ref: 'ROM 11:25-29', note: 'All Israel will be saved; the gifts are irrevocable' },
        { ref: 'GAL 6:16', note: '“The Israel of God” — church or ethnic Israel?' },
      ] },
      { title: 'The land promise', summary: 'Literal territory, typological pointer, or both?', refs: [
        { ref: 'GEN 15:18-21', note: 'From the river of Egypt to the Euphrates' },
        { ref: 'EZK 37:21-28', note: 'Gathered to their own land under David' },
        { ref: 'ROM 4:13', note: 'Abraham heir of the world' },
        { ref: 'HEB 11:13-16', note: 'Seeking a better, heavenly country' },
      ] },
      { title: 'Law and the believer', summary: 'How the Mosaic law applies after Christ.', refs: [
        { ref: 'MAT 5:17-19', note: 'Not to abolish but to fulfill' },
        { ref: 'ROM 10:4', note: 'Christ is the end (telos) of the law' },
        { ref: 'GAL 3:24-25', note: 'The law was our guardian until Christ' },
        { ref: 'HEB 8:13', note: 'The first covenant made obsolete' },
      ] },
      { title: 'Administrations of history', summary: 'Texts on God’s ordered “stewardships.”', refs: [
        { ref: 'EPH 1:10', note: 'A plan (oikonomia) for the fullness of time' },
        { ref: 'EPH 3:2-6', note: 'The stewardship of grace; the mystery now revealed' },
        { ref: 'HEB 1:1-2', note: 'Long ago… in these last days, by his Son' },
        { ref: 'ACT 1:6-7', note: '“Will you at this time restore the kingdom to Israel?”' },
      ] },
    ],
    views: [
      { name: 'Classical dispensationalism', held: 'J. N. Darby, C. I. Scofield (Scofield Reference Bible, 1909/1917)', summary: 'History is divided into distinct dispensations. God has two peoples with distinct destinies — earthly Israel and heavenly church. The church age is a parenthesis; the kingdom offered to Israel was postponed. Consistent literal hermeneutic; pretribulation rapture.', keyTexts: ['EPH 3:2-6', 'ROM 11:25-27', 'DAN 9:24-27', 'ACT 1:6-7'] },
      { name: 'Revised and progressive dispensationalism', held: 'C. Ryrie (revised); C. Blaising, D. Bock, R. Saucy (progressive)', summary: 'One people of God with ethnic distinctions preserved; the Davidic kingdom is inaugurated now in Christ and consummated in a future millennium in which national Israel is restored.', keyTexts: ['ACT 2:30-36', 'ACT 15:16-17', 'ROM 11:26-29', 'AMO 9:11-15'] },
      { name: 'Covenant theology', held: 'Reformed and Presbyterian churches (Westminster Confession ch. 7)', summary: 'A covenant of redemption within the Trinity; a covenant of works with Adam; a covenant of grace from Genesis 3:15 onward, administered under law and gospel. One people of God; the church is the continuation and fulfillment of Israel. Supports infant baptism.', keyTexts: ['GEN 3:15', 'ROM 5:12-21', 'GAL 3:7-9', 'HEB 8:6-13'] },
      { name: 'Progressive covenantalism / new covenant theology', held: 'P. Gentry, S. Wellum; many Reformed Baptists', summary: 'The covenants unfold progressively and are all fulfilled in Christ; the new covenant community consists of regenerate believers only. Israel’s promises are fulfilled in Christ and his people, with a renewed earth as the true “land.”', keyTexts: ['JER 31:31-34', 'ROM 4:13', '2CO 1:20', 'HEB 11:13-16'] },
    ],
    tensions: [
      { title: 'Fulfillment: literal or typological?', refs: ['ACT 15:16-17', 'AMO 9:11-12'], text: 'James applies Amos’s promise of a rebuilt “booth of David” to the Gentile mission. Is that the fulfillment, or a first stage of a still-future national restoration?' },
      { title: 'Romans 11', refs: ['ROM 11:1-2', 'ROM 11:25-29'], text: 'Paul insists God has not rejected his people and foresees “all Israel” saved. Covenant theologians increasingly affirm a future ingathering of ethnic Jews, while denying a separate program.' },
      { title: 'Continuity of the sign', refs: ['COL 2:11-12', 'ROM 2:28-29'], text: 'Whether baptism replaces circumcision in a way that carries over to children is a key fault line between paedobaptist and credobaptist covenant theologies.' },
    ],
    synthesis:
      'Both frameworks are attempts to honor the Bible’s unity and its real progression. The texts clearly establish a single redemptive purpose centered in Christ, a succession of covenants that build on one another, the inclusion of Gentiles as full heirs of Abraham, and continued divine faithfulness to ethnic Israel. The live questions are how much discontinuity the new covenant introduces, and whether the Old Testament’s national and territorial promises are fulfilled typologically in Christ and the church or will also be fulfilled literally in a restored Israel.',
  },
  {
    id: 'sexual-ethics',
    title: 'Sexual Ethics',
    field: 'Christian ethics',
    question: 'What does Scripture teach about sex, marriage, singleness and holiness?',
    accent: '#c2564b',
    overview:
      'Scripture grounds sexuality in creation: male and female made in God’s image, joined as “one flesh” in marriage, which in turn pictures Christ and the church. It celebrates sexual love within marriage, honors singleness, prohibits sexual sin, and offers forgiveness and restoration. The historic consensus of the churches is that sexual union belongs within the marriage of a man and a woman; that consensus is now contested in some denominations.',
    categories: [
      { title: 'Creation design', summary: 'Sexual difference and marriage are rooted in God’s creative intent.', refs: [
        { ref: 'GEN 1:27-28', note: 'Male and female he created them; be fruitful' },
        { ref: 'GEN 2:18-25', note: 'It is not good to be alone; one flesh' },
        { ref: 'MAT 19:4-6', note: 'Jesus cites both Genesis texts on marriage' },
        { ref: 'EPH 5:31-32', note: 'One flesh as a picture of Christ and the church' },
      ] },
      { title: 'The goodness of marital love', summary: 'Scripture celebrates sexual delight and mutual self-giving in marriage.', refs: [
        { ref: 'SNG 8:6-7', note: 'Love is strong as death' },
        { ref: 'PRO 5:18-19', note: 'Rejoice in the wife of your youth' },
        { ref: '1CO 7:3-5', note: 'Mutual conjugal rights and authority' },
        { ref: 'HEB 13:4', note: 'Let marriage be held in honor and the bed undefiled' },
      ] },
      { title: 'Prohibitions and purity', summary: 'Adultery, sexual immorality (porneia) and lust are named as sin.', refs: [
        { ref: 'EXO 20:14', note: 'You shall not commit adultery' },
        { ref: 'MAT 5:27-28', note: 'Lust as adultery of the heart' },
        { ref: '1CO 6:18-20', note: 'Flee immorality; your body is a temple of the Spirit' },
        { ref: '1TH 4:3-5', note: 'Abstain from sexual immorality; control your body in holiness' },
        { ref: 'ACT 15:20', note: 'Gentile believers to abstain from porneia' },
      ] },
      { title: 'Same-sex relations', summary: 'The texts most debated in contemporary discussion.', refs: [
        { ref: 'LEV 18:22', note: 'Holiness Code prohibition' },
        { ref: 'ROM 1:26-27', note: 'Exchanging natural relations' },
        { ref: '1CO 6:9-11', note: 'Lists including malakoi and arsenokoitai; “such were some of you”' },
        { ref: '1TI 1:10', note: 'arsenokoitai in a vice list' },
      ] },
      { title: 'Divorce and remarriage', summary: 'God hates divorce; Jesus and Paul permit limited exceptions.', refs: [
        { ref: 'MAL 2:16', note: '“I hate divorce,” says the LORD' },
        { ref: 'DEU 24:1-4', note: 'Mosaic regulation of divorce' },
        { ref: 'MAT 19:8-9', note: 'Because of hardness of heart; except for sexual immorality' },
        { ref: '1CO 7:10-15', note: 'Do not separate; if the unbeliever leaves, the believer is not bound' },
      ] },
      { title: 'Singleness and celibacy', summary: 'Singleness is a gift and a fruitful calling, not a lesser state.', refs: [
        { ref: 'MAT 19:11-12', note: 'Eunuchs for the sake of the kingdom' },
        { ref: '1CO 7:7-8', note: 'I wish all were as I am; each has his own gift' },
        { ref: '1CO 7:32-35', note: 'Undivided devotion to the Lord' },
        { ref: 'ISA 56:3-5', note: 'An everlasting name better than sons and daughters' },
      ] },
      { title: 'Grace, dignity and restoration', summary: 'Jesus welcomes and restores sexual sinners while calling them to holiness.', refs: [
        { ref: 'LUK 7:36-50', note: 'The sinful woman forgiven much, loving much' },
        { ref: 'JHN 8:3-11', note: '“Neither do I condemn you; go and sin no more” (textually uncertain passage)' },
        { ref: '1CO 6:11', note: 'Washed, sanctified, justified' },
      ] },
    ],
    views: [
      { name: 'Historic Christian teaching', held: 'Catholic, Orthodox, most Protestant and evangelical churches worldwide', summary: 'Sexual union is intended for the lifelong covenant marriage of one man and one woman; all sexual activity outside it, including same-sex sexual acts, falls short of God’s design. Same-sex attraction is not itself condemned; chastity and community are commended for all.', keyTexts: ['GEN 2:24', 'MAT 19:4-6', 'ROM 1:26-27', '1CO 6:9-11'] },
      { name: 'Catholic distinctives', held: 'Catholic Church', summary: 'Marriage is a sacrament and indissoluble; the unitive and procreative meanings of sex are inseparable, so artificial contraception is excluded (Humanae Vitae, 1968). Annulment declares that a valid marriage never existed.', keyTexts: ['MAT 19:6', 'EPH 5:31-32', 'GEN 1:28'] },
      { name: 'Protestant traditional distinctives', held: 'Most confessional Protestant churches', summary: 'Marriage is a creation ordinance, not a sacrament; contraception generally permitted; divorce and remarriage allowed for adultery and desertion (e.g. Westminster Confession 24.5–6).', keyTexts: ['MAT 19:9', '1CO 7:15', 'HEB 13:4'] },
      { name: 'Revisionist / affirming readings', held: 'Some mainline Protestant denominations and scholars', summary: 'Covenantal faithfulness, mutuality and self-giving are the core biblical norms. Prohibitive texts are read as addressing exploitative, pederastic, cultic or excessive acts of the ancient world rather than committed same-sex partnerships, which can therefore be blessed as marriages.', keyTexts: ['GAL 3:28', 'ROM 13:8-10', 'ACT 10:28', '1JN 4:7-8'] },
    ],
    tensions: [
      { title: 'Meaning of arsenokoitai', refs: ['1CO 6:9', '1TI 1:10'], text: 'A rare compound probably formed from the Greek of Leviticus 18:22 and 20:13 (arsēn + koitē). Traditional readings take it to cover male same-sex intercourse generally; revisionist readings argue for a narrower, exploitative sense.' },
      { title: '“Nature” in Romans 1', refs: ['ROM 1:26-27', '1CO 11:14'], text: 'Whether Paul’s appeal to nature refers to the created order or to cultural convention (as in the hair-length argument of 1 Corinthians 11).' },
      { title: 'Grounds for divorce', refs: ['MAT 19:9', '1CO 7:15', 'MAT 5:32'], text: 'Views range from no remarriage while a spouse lives, to the two exceptions (adultery, desertion), to wider grounds such as abuse by analogy.' },
      { title: 'Polygamy in the Old Testament', refs: ['GEN 29:28-30', 'DEU 17:17', '1TI 3:2'], text: 'Patriarchs and kings practiced polygamy; narratives depict its harms, and the New Testament reaffirms the Genesis pattern of one man and one woman.' },
    ],
    synthesis:
      'The canon presents sex as good, powerful and sacred — rooted in creation, celebrated in marriage, guarded by commands, and ultimately pointing to the union of Christ and his people. Its vision applies equally to married and single, and it couples a high standard with deep compassion and real forgiveness. The present disagreement in some churches is primarily hermeneutical: whether the creation pattern and the prohibitive texts are normative for all times, or whether deeper principles of love and covenant should reshape their application.',
  },
];

export const TOPIC_BY_ID: Record<string, Topic> = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
