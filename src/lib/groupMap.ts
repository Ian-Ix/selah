import { GROUP_BY_ID, type Group } from '../data/groups';
import { PLACES } from '../data/places';

/** The located place a group's card points the map to, if it is tied to a place rather than a realm. */
export function groupPlace(g: Group): string | null {
  if (!g.map || !('place' in g.map)) return null;
  const name = g.map.place;
  return PLACES.find((p) => !p.minor && !p.unlocated && (p.name === name || p.aliases?.includes(name)))?.id
    ?? PLACES.find((p) => !p.unlocated && p.name === name)?.id
    ?? null;
}

/** Whether a group can be shown on the map at all. */
export const groupOnMap = (id: string) => {
  const g = GROUP_BY_ID[id];
  return !!g?.map && (!('place' in g.map) || !!groupPlace(g));
};
