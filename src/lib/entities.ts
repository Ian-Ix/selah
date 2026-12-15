import { ALL_EVENTS as EVENTS } from '../data/events';
import { PEOPLE, PERSON_BY_ID, RELATIONS, REL_COLORS, REL_TYPES, relLabel, type RelCategory } from '../data/people';
import { PLACE_BY_ID } from '../data/places';
import { ERA_BY_ID } from '../data/eras';
import { formatYear } from '../data/books';

export function eventsAtPlace(placeId: string) {
  return EVENTS.filter((e) => e.place === placeId);
}

export function eventsWithPerson(personId: string) {
  return EVENTS.filter((e) => e.people.includes(personId));
}

export function peopleAtPlace(placeId: string) {
  return PEOPLE.filter((p) => p.place === placeId);
}

export interface RelView {
  otherId: string;
  /** 'out': this person <label> other. 'in': other <label> this person. */
  dir: 'out' | 'in';
  label: string;
  color: string;
  cat: RelCategory;
  ref?: string;
}

const INVERSE: Record<string, string> = {
  parent: 'child of',
  ancestor: 'descendant of',
  disciple: 'teacher of',
  succeeded: 'succeeded by',
  prophesied: 'foretold by',
  foreshadowed: 'foreshadowed by',
};

const SYMMETRIC = new Set(['spouse', 'sibling', 'friend', 'companion']);

export function relationsOf(personId: string): RelView[] {
  const out: RelView[] = [];
  for (const r of RELATIONS) {
    const cat = REL_TYPES[r.type].category;
    const color = REL_COLORS[cat];
    if (r.from === personId) out.push({ otherId: r.to, dir: 'out', label: relLabel(r), color, cat, ref: r.ref });
    else if (r.to === personId) {
      if (SYMMETRIC.has(r.type) && !r.label) out.push({ otherId: r.from, dir: 'out', label: relLabel(r), color, cat, ref: r.ref });
      else if (INVERSE[r.type] && !r.label) out.push({ otherId: r.from, dir: 'out', label: INVERSE[r.type], color, cat, ref: r.ref });
      else out.push({ otherId: r.from, dir: 'in', label: relLabel(r), color, cat, ref: r.ref });
    }
  }
  return out;
}

export function personTime(id: string): string {
  const p = PERSON_BY_ID[id];
  if (!p) return '';
  if (p.when) return p.when;
  const era = ERA_BY_ID[p.era];
  if (!era.range) return era.name + ' (undated)';
  return `${era.name}, ${formatYear(era.range[0])} – ${formatYear(era.range[1])}`;
}

export function placeName(id?: string) {
  return id ? PLACE_BY_ID[id]?.name : undefined;
}
