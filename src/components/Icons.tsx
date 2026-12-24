import type { SVGProps } from 'react';

const base = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', viewBox: '0 0 24 24' } as const;
type P = SVGProps<SVGSVGElement>;

export const IconRead = (p: P) => (<svg {...base} {...p}><path d="M3 5.5c3-1.5 6-1.5 9 .5v13c-3-2-6-2-9-.5z" /><path d="M21 5.5c-3-1.5-6-1.5-9 .5v13c3-2 6-2 9-.5z" /></svg>);
export const IconMap = (p: P) => (<svg {...base} {...p}><path d="M9 4 3 6.5v13.5L9 17.5l6 2.5 6-2.5V4l-6 2.5z" /><path d="M9 4v13.5M15 6.5V20" /></svg>);
export const IconTimeline = (p: P) => (<svg {...base} {...p}><path d="M3 12h18" /><circle cx="7" cy="12" r="2" /><circle cx="14" cy="12" r="2" /><path d="M7 4v4M14 16v4M19 6v12" /></svg>);
export const IconPeople = (p: P) => (<svg {...base} {...p}><circle cx="6" cy="7" r="2.5" /><circle cx="18" cy="7" r="2.5" /><circle cx="12" cy="17.5" r="2.5" /><path d="M8 8.5 10.5 15.5M16 8.5 13.5 15.5M8.5 7h7" /></svg>);
export const IconTopics = (p: P) => (<svg {...base} {...p}><path d="M4 5h7v6H4zM13 5h7v6h-7zM4 13h7v6H4z" /><path d="M13 16h7M16.5 13v6" /></svg>);
export const IconWords = (p: P) => (<svg {...base} {...p}><path d="M4 19 9 5l5 14M5.8 14h6.4" /><path d="M15 9.5c.8-.7 1.7-1 2.7-1 1.6 0 2.8 1 2.8 2.7V19M20.5 13.5c-3.8 0-5.5 1-5.5 3 0 1.4 1 2.5 2.6 2.5 1.6 0 2.9-1.2 2.9-3" /></svg>);
export const IconTextSize = (p: P) => (<svg {...base} {...p}><path d="M3 18 7.5 7 12 18M4.6 14.2h5.8" /><path d="M13.5 18 17.2 9l3.8 9M14.8 15h4.9" /></svg>);
export const IconSun = (p: P) => (<svg {...base} {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>);
export const IconMoon = (p: P) => (<svg {...base} {...p}><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></svg>);
export const IconChevronL = (p: P) => (<svg {...base} {...p}><path d="m15 18-6-6 6-6" /></svg>);
export const IconChevronR = (p: P) => (<svg {...base} {...p}><path d="m9 18 6-6-6-6" /></svg>);
export const IconClose = (p: P) => (<svg {...base} {...p}><path d="M6 6l12 12M18 6 6 18" /></svg>);
export const IconSearch = (p: P) => (<svg {...base} {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>);
export const IconBack = (p: P) => (<svg {...base} {...p}><path d="M19 12H5M11 6l-6 6 6 6" /></svg>);
export const IconForward = (p: P) => (<svg {...base} {...p}><path d="M5 12h14M13 6l6 6-6 6" /></svg>);
export const IconArrow = (p: P) => (<svg {...base} {...p}><path d="M5 12h14M13 6l6 6-6 6" /></svg>);
export const IconColumns = (p: P) => (<svg {...base} {...p}><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M12 4v16" /></svg>);
export const IconPanel = (p: P) => (<svg {...base} {...p}><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M15 4v16" /></svg>);
export const IconPin = (p: P) => (<svg {...base} {...p}><path d="M12 21s-7-6.1-7-11.5a7 7 0 0 1 14 0C19 14.9 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>);
export const IconLayers = (p: P) => (<svg {...base} {...p}><path d="m12 3 9 5-9 5-9-5z" /><path d="m3 13 9 5 9-5" /></svg>);

export const Logo = () => (
  <svg viewBox="0 0 128 128" aria-hidden>
    <path d="M30 40c12-6 24-6 34 2v52c-10-8-22-8-34-2z" fill="#f6f3ec" opacity=".95" />
    <path d="M98 40c-12-6-24-6-34 2v52c10-8 22-8 34-2z" fill="#f6f3ec" opacity=".8" />
    <circle cx="64" cy="26" r="7" fill="#e8c46a" />
  </svg>
);
/** Context: a compass, for where and when. */
export const IconCompass = (p: P) => (<svg {...base} {...p}><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></svg>);
/** Study: an open book with a bookmark. */
export const IconGlobe = (p: P) => (<svg {...base} {...p}><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18" /></svg>);
export const IconStudy = (p: P) => (<svg {...base} {...p}><path d="M4 4.5h6a2 2 0 0 1 2 2V20a2 2 0 0 0-2-2H4z" /><path d="M20 4.5h-6a2 2 0 0 0-2 2V20a2 2 0 0 1 2-2h6z" /><path d="M16 4.5V10l1.5-1 1.5 1V4.5" /></svg>);
/** Gospel harmony: four columns running down through time, with the events each one tells. */
export const IconGospels = (p: P) => (<svg {...base} {...p}><path d="M4.5 3.5v17M9.5 3.5v17M14.5 3.5v17M19.5 3.5v17" strokeOpacity=".45" /><circle cx="4.5" cy="7" r="1.6" fill="currentColor" /><circle cx="9.5" cy="7" r="1.6" fill="currentColor" /><circle cx="14.5" cy="7" r="1.6" fill="currentColor" /><circle cx="19.5" cy="12" r="1.6" fill="currentColor" /><circle cx="9.5" cy="17" r="1.6" fill="currentColor" /><circle cx="14.5" cy="17" r="1.6" fill="currentColor" /></svg>);
/** Commentaries: a speech bubble over lines of text. */
export const IconCommentary = (p: P) => (<svg {...base} {...p}><path d="M4 5h16v10H9l-4 4v-4H4z" /><path d="M8 9h8M8 12h5" /></svg>);
export const IconCheck = (p: P) => (<svg {...base} {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>);
export const IconNotebook = (p: P) => (<svg {...base} {...p}><rect x="5" y="3" width="14.5" height="18" rx="2" /><path d="M9 3v18M12.5 8h4M12.5 11.5h4M3.5 7h3M3.5 12h3M3.5 17h3" /></svg>);

/* The study panel's tabs. */
/** People & places: one round shape, half globe and half face, divided by the face's profile. */
export const IconGlobeFace = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="9.3" />
    <path d="M12.6 2.8c-.9 2.2-1.2 4-.8 5.800l-1.900 3.600c-.2.500 0 .8.500.9l1 .2c-.3 1.300-.2 2.400.5 3.400.5 1.400.6 2.800.2 4.500" />
    <path d="M9.500 3.100C6.700 5.600 5.600 8.700 5.600 12s1.100 6.400 3.900 8.900M2.800 12h6.600M4.200 7.200h6.800M4.200 16.800h7" strokeWidth="1.35" />
    <path d="M14.600 15.700c1.400.2 2.500-.3 3.200-1.400" />
    <circle cx="16.200" cy="9.700" r="1.150" fill="currentColor" stroke="none" />
  </svg>
);
/** Languages: a Hebrew alef beside a Greek omega. */
export const IconAlefOmega = (p: P) => (
  <svg {...base} {...p} viewBox="0 0 32 24">
    <path d="M3 4.500 14 19.500" strokeWidth="2.500" />
    <path d="M13.300 4.500c.5 3-.5 5-3.300 6.500M6.300 9.300C3.500 11.500 3 14.500 3.700 19.500" strokeWidth="1.900" />
    <path d="M18 19.500h4.200v-2.400c-2-1.200-3.200-3.200-3.200-5.800 0-4 2.200-6.800 5.300-6.800s5.300 2.800 5.300 6.800c0 2.600-1.200 4.600-3.200 5.800v2.400h4.200" strokeWidth="1.900" />
  </svg>
);
/** Commentary: a thought bubble. */
export const IconThought = (p: P) => (
  <svg {...base} {...p}>
    <path d="M7.200 15.600a4 4 0 0 1-1.900-7.500 4.300 4.300 0 0 1 6.300-3.900 4.600 4.600 0 0 1 7.200 3 4.200 4.200 0 0 1-1.100 8.200 4.400 4.400 0 0 1-5.500 1 4.200 4.200 0 0 1-5-.8z" />
    <circle cx="7.300" cy="19" r="1.500" />
    <circle cx="3.700" cy="21.300" r=".9" fill="currentColor" stroke="none" />
  </svg>
);
/** Notes: a pad bound along the top. */
export const IconNotepad = (p: P) => (
  <svg {...base} {...p}>
    <path d="M6.500 4.800h11a2 2 0 0 1 2 2v9.400l-5 5h-8a2 2 0 0 1-2-2V6.800a2 2 0 0 1 2-2z" />
    <path d="M19.500 16.200h-3a2 2 0 0 0-2 2v3M8.200 2.800v3.800M12 2.800v3.800M15.800 2.800v3.800M8 10.800h8M8 14.300h5" />
  </svg>
);

/** A scroll with a spark: prophecy. */
export const IconProphecy = (p: P) => (<svg {...base} {...p}><path d="M6 4.5h10.500a2 2 0 0 1 2 2V17" /><path d="M6 4.5a2 2 0 0 0-2 2v1h2.500M6 4.5a2 2 0 0 1 2 2v12a2 2 0 0 0 2 2h8.500a2 2 0 0 0 2-2V17H10.500v1.500a2 2 0 0 1-2 2" /><path d="M13 7.800l.7 1.800 1.800.7-1.800.7-.7 1.800-.7-1.800-1.800-.7 1.800-.7z" /></svg>);
