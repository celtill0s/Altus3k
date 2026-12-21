// État partagé : catalogue chargé, sommets faits, filtres actifs.
import { DIFFS, REGIONS } from './config.js';

export const PEAKS = [];
export const ACTIVITY_PEAKS = [];

// Utilisateur connecté et espace affiché (voir main.js) :
// - me        : {username, role} ;
// - space     : utilisateur dont on affiche les données (null pour un invité : catalogue seul) ;
// - canEdit   : modifications autorisées (faux pour un invité, ou un admin qui consulte l'espace
//               d'un autre) — le serveur applique de toute façon les mêmes règles.
export const session = { me: null, space: null, canEdit: false, viewingOther: false };
export const doneSet = new Set(); // ids des sommets faits
export const wishSet = new Set(); // ids des sommets de la liste d'envies

// État d'un sommet pour l'affichage : 'done' (fait), 'wish' (envie), 'todo' (à faire) ;
// 'plain' pour un invité, qui n'a pas d'espace personnel.
export function peakState(p) {
  if (session.space === null) return 'plain';
  if (doneSet.has(p.id)) return 'done';
  if (wishSet.has(p.id)) return 'wish';
  return 'todo';
}

export const state = {
  regions: new Set(REGIONS),
  difficulties: new Set(DIFFS),
  status: 'Tous',
  query: '',
  sort: 'default', // ordre de la liste : default (faits, envies, reste), altitude, name, distance
  position: null,  // dernière position GPS (L.LatLng) quand la localisation est active, pour le tri
  focus: null      // ids des sommets du massif choisi d'un clic sur sa zone (js/massif-zones.js)
};

export function passesBaseFilter(p) {
  if (!state.regions.has(p.region)) return false;
  if (state.focus && !state.focus.has(p.id)) return false;
  if (!state.difficulties.has(p.difficulty)) return false;
  if (state.status === 'Fait' && !doneSet.has(p.id)) return false;
  if (state.status === 'À faire' && doneSet.has(p.id)) return false;
  if (state.status === 'Envies' && !wishSet.has(p.id)) return false;
  if (state.query) {
    const q = state.query.toLowerCase();
    if (!(p.name.toLowerCase().includes(q) || p.massif.toLowerCase().includes(q))) return false;
  }
  return true;
}
