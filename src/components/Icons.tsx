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
/** Commentaries: a speech bubble over lines of text. */
export const IconCommentary = (p: P) => (<svg {...base} {...p}><path d="M4 5h16v10H9l-4 4v-4H4z" /><path d="M8 9h8M8 12h5" /></svg>);
export const IconCheck = (p: P) => (<svg {...base} {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>);
export const IconNotebook = (p: P) => (<svg {...base} {...p}><rect x="5" y="3" width="14.5" height="18" rx="2" /><path d="M9 3v18M12.5 8h4M12.5 11.5h4M3.5 7h3M3.5 12h3M3.5 17h3" /></svg>);
