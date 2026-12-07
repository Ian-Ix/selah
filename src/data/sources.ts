// Translations and commentaries. Most are served by the Free Use Bible API (bible.helloao.org);
// licensed ones (ESV, NIV) come from their publishers' APIs with the reader's own key — see lib/licensed.ts.

export interface Translation {
  id: string;
  short: string;
  name: string;
  otOnly?: boolean;
  ntOnly?: boolean;
  /** Licensed translation that needs a personal API key from this provider. */
  provider?: 'esv' | 'apiBible';
}

export const TRANSLATIONS: Translation[] = [
  { id: 'BSB', short: 'BSB', name: 'Berean Standard Bible' },
  { id: 'ESV', short: 'ESV', name: 'English Standard Version', provider: 'esv' },
  { id: 'NIV', short: 'NIV', name: 'New International Version', provider: 'apiBible' },
  { id: 'eng_kjv', short: 'KJV', name: 'King James Version' },
  { id: 'ENGWEBP', short: 'WEB', name: 'World English Bible' },
  { id: 'eng_net', short: 'NET', name: 'NET Bible' },
  { id: 'eng_leb', short: 'LEB', name: 'Lexham English Bible' },
  { id: 'eng_asv', short: 'ASV', name: 'American Standard Version (1901)' },
  { id: 'eng_ylt', short: 'YLT', name: "Young's Literal Translation" },
  { id: 'eng_lsv', short: 'LSV', name: 'Literal Standard Version' },
  { id: 'eng_dby', short: 'Darby', name: 'Darby Translation' },
  { id: 'eng_gnv', short: 'Geneva', name: 'Geneva Bible (1599)' },
  { id: 'eng_dra', short: 'DRA', name: 'Douay–Rheims (1899)' },
  { id: 'eng_bbe', short: 'BBE', name: 'Bible in Basic English' },
  { id: 'eng_jps', short: 'JPS', name: 'JPS Tanakh (1917)', otOnly: true },
  { id: 'eng_tnt', short: 'Tyndale', name: 'Tyndale New Testament', ntOnly: true },
];

export type Perspective = 'Reformed' | 'Wesleyan-Arminian' | 'Lutheran' | 'Dispensational' | 'Patristic & Catholic' | 'Restorationist' | 'Evangelical' | 'Jewish background';

export interface Commentary {
  id: string;
  name: string;
  author: string;
  year: string;
  perspective: Perspective;
  scope?: 'OT' | 'NT' | 'Gospels' | 'selected';
}

export const COMMENTARIES: Commentary[] = [
  { id: 'matthew-henry', name: 'Commentary on the Whole Bible', author: 'Matthew Henry', year: '1706', perspective: 'Reformed' },
  { id: 'calvincommentaries', name: 'Commentaries', author: 'John Calvin', year: '1540s–60s', perspective: 'Reformed' },
  { id: 'john-gill', name: 'Exposition of the Bible', author: 'John Gill', year: '1763', perspective: 'Reformed' },
  { id: 'adam-clarke', name: 'Commentary and Critical Notes', author: 'Adam Clarke', year: '1832', perspective: 'Wesleyan-Arminian' },
  { id: 'luther', name: 'Commentary on Selected Passages', author: 'Martin Luther', year: '1500s', perspective: 'Lutheran', scope: 'selected' },
  { id: 'keil-delitzsch', name: 'Commentary on the Old Testament', author: 'Keil & Delitzsch', year: '1861', perspective: 'Lutheran', scope: 'OT' },
  { id: 'scofield', name: 'Scofield Reference Notes', author: 'C. I. Scofield', year: '1917', perspective: 'Dispensational' },
  { id: 'catena', name: 'Catena Aurea', author: 'Thomas Aquinas (compiling the Fathers)', year: '1260s', perspective: 'Patristic & Catholic', scope: 'Gospels' },
  { id: 'pnt', name: "The People's New Testament", author: 'B. W. Johnson', year: '1891', perspective: 'Restorationist', scope: 'NT' },
  { id: 'jamieson-fausset-brown', name: 'Commentary Critical and Explanatory', author: 'Jamieson, Fausset & Brown', year: '1871', perspective: 'Evangelical' },
  { id: 'barnes', name: "Notes on the New Testament", author: 'Albert Barnes', year: '1834', perspective: 'Evangelical', scope: 'NT' },
  { id: 'tyndale', name: 'Tyndale Open Study Notes', author: 'Tyndale House', year: '2017', perspective: 'Evangelical' },
  { id: 'lightfoot', name: 'Horae Hebraicae et Talmudicae', author: 'John Lightfoot', year: '1658–74', perspective: 'Jewish background', scope: 'selected' },
];

export const PERSPECTIVE_COLORS: Record<Perspective, string> = {
  Reformed: '#3554c4',
  'Wesleyan-Arminian': '#c2564b',
  Lutheran: '#7a59c2',
  Dispensational: '#d08a3c',
  'Patristic & Catholic': '#b0447e',
  Restorationist: '#2a9b8f',
  Evangelical: '#4f8a3a',
  'Jewish background': '#8a6d3b',
};
