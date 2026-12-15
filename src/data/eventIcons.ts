/**
 * A small line drawing for each event, used as its bullet on the timeline when pictures are turned on.
 * Each is an SVG path on a 24 × 24 grid, drawn with a round-capped stroke and no fill.
 */

/** A circle as a path, so an icon stays a single path. */
const c = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

const flame = 'M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5c0 2 1 3 2 3c0-3-1-5 1-8.5z';
const crown = 'M4 17l1-9 4 4 3-6 3 6 4-4 1 9zM4 20h16';
const temple = 'M3 9l9-5 9 5zM6 9v9M10 9v9M14 9v9M18 9v9M3 20h18';
const ship = 'M3 15h18l-3 4H6zM12 15V4l6 9h-6M12 7l-5 6h5';

export const EVENT_ICONS: Record<string, string> = {
  // Before dated history
  creation: `${c(12, 12, 4)}M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4`,
  fall: 'M12 8c-1.5-1.5-4-1.6-5.5 0C4.5 10 5 14 7 17c1.2 1.8 2.8 3 4 2.6.7-.2 1.3-.2 2 0 1.2.4 2.8-.8 4-2.6 1-1.5 1.5-3 1.6-4.4a2.2 2.2 0 0 1-2.3-3.3C15 8 13.3 7.2 12 8zM12 8c0-2 .8-3.5 2.5-4.5',
  flood: 'M4 13h16l-2.5 4h-11zM8 13V9h8v4M2 21c2-1.3 3-1.3 5 0s3 1.3 5 0 3-1.3 5 0 3 1.3 5 0',
  babel: 'M5 20h14M7 20v-4h10v4M8.5 16v-4h7v4M10 12V8h4v4M11 8V5h2v3',
  // Patriarchs
  'call-abraham': 'M3 19 12 5l9 14zM12 5v14M9 19l3-5 3 5',
  'covenant-abraham': 'M8 3.5l1.1 3 3 1.1-3 1.1L8 11.7 6.9 8.7l-3-1.1 3-1.1zM16.5 9l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9zM9.5 15l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z',
  sodom: flame,
  'binding-isaac': 'M5 20h14M6 20v-5h12v5M7 15l10-4M7 11l10 4',
  'jacob-ladder': 'M8 3v18M16 3v18M8 7h8M8 11h8M8 15h8M8 19h8',
  'joseph-sold': 'M9 4l3 2 3-2 4 3-2 4-2-1v10H9V10l-2 1-2-4zM9 13h6M9 16.5h6',
  'to-egypt': 'M2 19h20M4 19l8-13 8 13M12 6l2.5 13',
  // Exodus and conquest
  'burning-bush': 'M12 3c.8 2.5 4 4 4 8a4 4 0 0 1-8 0c0-1.5.7-2.6 1.5-3.4.2 1.4.9 2.2 1.5 2.4 0-2.4-.5-4 1-7zM6 21c1-2 3-3 6-3s5 1 6 3',
  exodus: 'M9 21V8a4 4 0 0 1 8 0v1.5',
  sinai: 'M4 20V7a3 3 0 0 1 6 0v13zM14 20V7a3 3 0 0 1 6 0v13zM6 11h2M6 14h2M16 11h2M16 14h2',
  spies: `M12 7V4l2.5-1.5${c(8.6, 9.5, 1.8)}${c(12, 9.5, 1.8)}${c(15.4, 9.5, 1.8)}${c(10.3, 12.8, 1.8)}${c(13.7, 12.8, 1.8)}${c(12, 16.1, 1.8)}`,
  'moses-dies': 'M3 18h18M6 18a6 6 0 0 1 12 0M12 9V6.5M5.5 12l1.7 1M18.5 12l-1.7 1M7.5 7.8l1.1 1.6M16.5 7.8l-1.1 1.6',
  jericho: 'M3 20h18M3 20v-9h6l1.5 3-1.5 2 2 4M21 20V9h-6l-1 2 1 3-2 6M3 15h4M17 14h4M6 11v4M18 9v5',
  // Judges
  deborah: 'M12 21v-9M12 12c-1.5-2.5-4.5-3.5-7.5-2.5M12 12c1.5-2.5 4.5-3.5 7.5-2.5M12 12c-2.5-.5-5 .5-6 3M12 12c2.5-.5 5 .5 6 3M12 12c-.5-3 .5-5.5 2.5-7',
  gideon: 'M9.5 21h5l1-8h-7zM12 13v-1.5M12 11.5c-2-1.5-2-4.2 0-7.5 2 3.3 2 6 0 7.5',
  samson: 'M4 4h6M4 20h6M5 4v16M9 4v16M14 5.5l6-1M14 20h6M15 5.3l1.5 14.7M19 4.7l1 15.3',
  ruth: 'M12 21V9M12 13 8.5 7.5M12 13l3.5-5.5M12 9l-2-5M12 9l2-5M9 16.5h6',
  // Kingdom
  'saul-anointed': 'M5 4c1.5 6 5.5 9.5 11 9.5l1.5 2.5C11 17 6 13 5 4zM17 18.5c0 1.3.8 2.2.8 2.2s.8-.9.8-2.2-.8-2.3-.8-2.3-.8 1-.8 2.3z',
  goliath: `M4 4c2 6 4 10 7 12.5M20 4c-2 6-4 10-7 12.5M10 16.5c.6 2.2 3.4 2.2 4 0${c(12, 16.8, 1.3)}`,
  'david-jerusalem': 'M4 20V10h3V8h2v2h2V6h2v4h2V8h2v2h3v10zM10 20v-4a2 2 0 0 1 4 0v4',
  'davidic-covenant': crown,
  temple,
  // Divided kingdom
  division: 'M4 5h7l-1 4 2 3-2 3 1 4H4zM14 5h6v14h-6l1-4-2-3 2-3z',
  carmel: 'M6 20h12M7 20v-4h10v4M12 3c.6 2 3 3 3 6a3 3 0 0 1-6 0c0-1.2.6-2 1.2-2.6.2 1 .7 1.6 1.3 1.8 0-1.8-.4-3 .5-5.2z',
  jonah: `M3 12c3-5 10-6 14-1l4-3v8l-4-3c-4 5-11 4-14-1z${c(7.5, 11, 0.7)}`,
  'isaiah-call': `M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z${c(12, 12, 2.5)}`,
  'samaria-falls': 'M10.5 13.5l-2 2a2.8 2.8 0 0 1-4-4l3-3a2.8 2.8 0 0 1 4 0M13.5 10.5l2-2a2.8 2.8 0 0 1 4 4l-3 3a2.8 2.8 0 0 1-4 0',
  sennacherib: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5',
  josiah: 'M6 5h10a2 2 0 0 1 2 2v12H8a2 2 0 0 1-2-2zM6 5a2 2 0 0 0 0 4h2M10 11h5M10 14h5M10 17h3',
  // Exile and return
  'daniel-taken': `${c(12, 13, 4.5)}M12 3.5V6M7.5 5l1.3 2.1M16.5 5l-1.3 2.1M4.5 9l2.2 1M19.5 9l-2.2 1M3.5 14h2.5M20.5 14H18M5.5 19l2-1.5M18.5 19l-2-1.5M11 14h2l-1 1.3z`,
  'jerusalem-falls': 'M4 20h16M5 20v-6h14v6M9 14c-.5-1.7-1.5-2.7-1.5-4.7 1 .8 1.5 1.5 1.5 2.2 0-2 1-4 3-5.5 0 2 2 3 2 5.5.5-.4.8-1 1-2 1 1.5 1 3.2 0 4.5',
  'cyrus-decree': `M6 3h9l3 3v15H6zM9 9h6M9 12h6${c(14, 16.5, 2)}`,
  'second-temple': 'M4 10l8-5 8 5M5 10h14v9H5zM10 19v-5h4v5M3 21h18',
  esther: `M5.5 18.5l9-9M4 20l1.5-1.5${c(16.5, 7.5, 2.5)}`,
  'ezra-returns': 'M19 4c-6 1-10 5-12 12l-2 4M19 4c-1 5-4 8-9 9M10 13l-2-1',
  walls: 'M3 20h18V8H3zM3 12h18M3 16h18M8 8v4M14 8v4M11 12v4M17 12v4M6 16v4M14 16v4',
  // Life of Jesus
  nativity: 'M12 3l2 5.5 5.5 2-5.5 2L12 18l-2-5.5-5.5-2 5.5-2zM12 18v3',
  magi: 'M4 11h16v9H4zM3 8h18v3H3zM12 8v12M12 8c-1-3-5-3-4 0M12 8c1-3 5-3 4 0',
  baptism: 'M3 11c2.5.5 5 0 7-3l3.5 3c2-1 4.5-1 6.5.2l-3 1.2c-.3 4-4 7-9 7l1.5-3C6 16 4 14 3 11z',
  cana: 'M9 3h6M10 3v3c-3 1-4 4-4 7 0 4 3 7 6 7s6-3 6-7c0-3-1-6-4-7V3M7 12h10',
  sermon: `M2 20l7-9 3 3 4-6 6 12z${c(16, 4.5, 1.5)}`,
  storm: 'M3 8c3-2 5 2 8 0s5-2 8 0M3 13c3-2 5 2 8 0s5-2 8 0M3 18c3-2 5 2 8 0s5-2 8 0',
  confession: `${c(15, 9, 4)}M12 12l-8 8M6 18l2 2M8.5 15.5l2 2`,
  lazarus: 'M10 4h4l1 4-1 12h-4L9 8zM9.5 8h5M9.6 11h4.8M9.8 14h4.4M10 17h4',
  crucifixion: 'M12 3v18M7 8h10',
  resurrection: `M3 20h18M4 20v-6a6 6 0 0 1 12 0v6M8 20v-4a2 2 0 0 1 4 0v4${c(18.5, 17, 2.5)}`,
  // Early church
  pentecost: 'M8 20c-2.5 0-4-2-4-4 0-2.5 2-3.5 2-6 1.5 1 2 2 2 3 .5-1 1-2 1-3.5 1.5 1.5 3 3.5 3 6.5 0 2-1.5 4-4 4zM16 20c-2.2 0-3.5-1.6-3.5-3.5 0-2.2 1.7-3 1.7-5.3 1.3.9 1.8 1.8 1.8 2.6.4-.8.9-1.7.9-3 1.3 1.3 2.6 3 2.6 5.7 0 1.9-1.3 3.5-3.5 3.5z',
  stephen: 'M4 18c0-2 2-3 4-3s4 1 4 3-2 2-4 2-4 0-4-2zM12.5 17.5c0-2.2 2.2-3.5 4-3.5s3.5 1.3 3.5 3.3-2 2.7-3.8 2.7-3.7-.5-3.7-2.5zM8 11.5c0-2 1.7-3 3.5-3s3.5 1 3.5 3-1.8 2.2-3.5 2.2S8 13.5 8 11.5z',
  damascus: 'M2 12s4-6 10-6c1.6 0 3 .4 4.3 1M22 12s-1.3 2-3.6 3.8M12 18c-6 0-10-6-10-6M4 4l16 16M10 10a2.8 2.8 0 0 0 4 4',
  cornelius: 'M5 21V4h10v17M15 4l4 2v15h-4M3 21h18M12 12.5v1',
  council: 'M3 6h18v12H3zM3 6l9 7 9-7',
  'first-journey': `${c(12, 12, 8.5)}M15.5 8.5l-2 5-5 2 2-5z`,
  philippi: `M12 21s-6-6-6-11a6 6 0 0 1 12 0c0 5-6 11-6 11z${c(12, 10, 2)}`,
  areopagus: 'M6 4h12M7 7h10M9 7v11M12 7v11M15 7v11M5 20h14M6 4c0 2 1 3 2 3M18 4c0 2-1 3-2 3',
  ephesus: 'M4 6c3-1 6-1 8 1 2-2 5-2 8-1v12c-3-1-6-1-8 1-2-2-5-2-8-1zM12 7v12',
  shipwreck: ship,
  rome: 'M3 20V6h18v14M3 9.5h18M9 20v-5a3 3 0 0 1 6 0v5M6 12.5v4M18 12.5v4',
  'temple-destroyed': 'M7 20h10M8 7h8l-1 2H9zM9.5 9v11M14.5 9v4l-1.5 1.5 1.5 1.5v4M17 18l3 2',
  patmos: 'M3 19c3-2 15-2 18 0M12 18v-6M12 12c-2-2-5-1-6 1M12 12c2-2 5-1 6 1M12 12c0-2-1-4-3-5',
  // Beyond the Bible: between the Testaments
  alexander: 'M6 20v-6a6 6 0 0 1 12 0v6M6 15h5v5M18 15h-3M10 8c1-3 4-5 9-5-1 2-2 3.5-4 4.5',
  diadochi: 'M12 12 5 5M12 12l7-7M12 12l-7 7M12 12l7 7M5 9V5h4M19 9V5h-4M5 15v4h4M19 15v4h-4',
  septuagint: 'M6 4h11a2 2 0 0 1 0 4H8M6 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h11a2 2 0 0 0 0-4H8V8M11 11h4M11 13.5h3',
  panium: 'M8 4v16M8 4 5 7M8 4l3 3M16 20V4M16 20l-3-3M16 20l3-3',
  'antiochus-temple': 'M5 20h14M7 20v-7h10v7M6 13h12M10 10c0-2 2-2 2-4 0 2 2 2 2 4M4 4l16 16',
  'maccabean-revolt': 'M4 20l9-9M11 7l4-4 6 6-4 4zM13 9l2 2',
  hanukkah: 'M12 6v14M8 20h8M5 8v3a7 7 0 0 0 14 0V8M8.5 8v3a3.5 3.5 0 0 0 7 0V8M12 3v1M5 5v1M19 5v1M8.5 5v1M15.5 5v1',
  hasmonean: crown,
  qumran: 'M9 3h6M8 5h8v2c2 1 2 3 2 5v7a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-7c0-2 0-4 2-5zM6 11h12',
  pompey: 'M12 21V9M8 21h8M12 9c-3 0-5-2-6-5 2 0 4 1 6 2.5C14 5 16 4 18 4c-1 3-3 5-6 5zM9 13h6v3H9z',
  'herod-king': crown,
  'herod-temple': temple,
  // The apostolic age
  'judea-province': 'M9 21V7M12 21V5M15 21V7M8 10h8M8 17h8M15 7l4-3v6l-4-1',
  'claudius-edict': 'M4 12h12M12 7l5 5-5 5M20 4v16',
  'james-killed': `${c(8, 16, 3)}${c(16, 16, 3)}${c(12, 9, 3)}`,
  'nero-persecution': flame,
  'peter-paul-martyred': 'M8 3v18M5 15h6M16 3v12M13.5 12.5h5M16 15v6',
  'jewish-war': 'M2 20l6-9 4 5 3-4 7 8zM13 6h7M17 3l3 3-3 3',
  masada: 'M2 20h20M4 20l3-9h10l3 9M7 11V8h2v1.5h2V8h2v1.5h2V8h2v3',
  clement: 'M3 6h18v12H3zM3 6l9 7 9-7',
  'john-dies': 'M20 4C12 5 7 10 5 19l2-1c1-3 3-5 6-6 3-1 6-4 7-8zM5 19l-1 2',
  // The church fathers
  ignatius: 'M4 9h5a3 3 0 0 1 0 6H4M10 12h4M20 9h-5a3 3 0 0 0 0 6h5',
  marcion: `${c(6, 18, 2.5)}${c(18, 18, 2.5)}M8 16 17 4M16 16 7 4`,
  'bar-kokhba': 'M12 3l2.6 5.8 6.4.6-4.8 4.3 1.4 6.3L12 16.8 6.4 20l1.4-6.3L3 9.4l6.4-.6z',
  polycarp: 'M12 20c-4 0-8-4-8-9M12 20c4 0 8-4 8-9M5 7l1.2 3M3.8 12l2.2.8M19 7l-1.2 3M20.2 12l-2.2.8M7 16l1.5-.6M17 16l-1.5-.6',
  justin: 'M4 5h16v10H9l-5 4zM8 9h8M8 12h5',
  irenaeus: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM12 7v10M8 11h8',
  decius: `M5 3h11v13H5zM8 7h5M8 10h5${c(16, 17, 3)}`,
  diocletian: 'M4 20V7h11v13zM4 7l3-3h11v13l-3 3M9.5 17c-1.5 0-2-1-2-2 0-1.5 2-2 2-4 1 1 2.5 2 2.5 4 0 1-.5 2-2.5 2z',
  constantine: 'M12 3v18M12 3h3a3 3 0 0 1 0 6h-3M6 9l12 10M18 9 6 19',
  nicaea: `M4 13h16M6 13v6M18 13v6${c(7, 8, 2)}${c(12, 7, 2)}${c(17, 8, 2)}`,
  'athanasius-canon': 'M3 20h18M5 20V8h3v12M9 20V5h3v15M13 20V9h3v11M17 10.5l2.8-.8 2 9.6',
  constantinople: 'M3 12c3 0 5-2 7-5 1 3 3 4 6 4l5-2-2 4c-1 4-5 6-9 6H6l2-2c-3 0-4-2-5-5z',
  augustine: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',
  vulgate: 'M4 5h7v14H4zM13 5h7v14h-7zM6 9h3M15 9h3M6 12h3M15 12h3M6 15h2M15 15h2',
  'rome-sacked': 'M4 20V10a8 8 0 0 1 9-7.9M20 20V10a8 8 0 0 0-4-6.9M8 20v-8a4 4 0 0 1 4-4M16 20v-8M13 2.1l1 2.4 2-1.4',
  chalcedon: `${c(9, 12, 5)}${c(15, 12, 5)}`,
};
