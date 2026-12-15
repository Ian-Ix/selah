export type EraId =
  | 'primeval'
  | 'patriarchs'
  | 'exodus'
  | 'judges'
  | 'kingdom'
  | 'divided'
  | 'exile'
  | 'return'
  | 'gospels'
  | 'church'
  | 'between'
  | 'fathers';

export interface Era {
  id: EraId;
  name: string;
  range: [number, number] | null; // null = undated
  color: string;
}

export const ERAS: Era[] = [
  { id: 'primeval', name: 'Primeval history', range: null, color: '#8a7f6a' },
  { id: 'patriarchs', name: 'Patriarchs', range: [-2166, -1805], color: '#b5763a' },
  { id: 'exodus', name: 'Exodus & conquest', range: [-1526, -1375], color: '#c49a2c' },
  { id: 'judges', name: 'Judges', range: [-1375, -1050], color: '#7d8a3a' },
  { id: 'kingdom', name: 'United kingdom', range: [-1050, -931], color: '#3f8f5a' },
  { id: 'divided', name: 'Divided kingdom', range: [-931, -586], color: '#2a8b9b' },
  { id: 'exile', name: 'Exile', range: [-586, -538], color: '#4b5fc0' },
  { id: 'return', name: 'Return & restoration', range: [-538, -400], color: '#7a59c2' },
  { id: 'gospels', name: 'Life of Jesus', range: [-6, 30], color: '#2f6fd6' },
  { id: 'church', name: 'Early church', range: [30, 100], color: '#b0447e' },
];

/** Periods outside the Bible's own story, for the history events shown with "Beyond the Bible". */
export const EXTRA_ERAS: Era[] = [
  { id: 'between', name: 'Between the Testaments', range: [-400, -6], color: '#9a8f7a' },
  { id: 'fathers', name: 'Church fathers', range: [100, 451], color: '#a0603a' },
];

export const ERA_BY_ID = Object.fromEntries([...ERAS, ...EXTRA_ERAS].map((e) => [e.id, e])) as Record<EraId, Era>;
