// Zones cliquables des cartes (à pied et vues d'activité) : en vue d'ensemble, un rectangle
// transparent autour des Alpes et un autour des Pyrénées ; en zoomant, un par sous-massif ; plus
// près, plus rien. Un clic sur une zone zoome dessus et ne garde que ses sommets (carte et liste) ;
// dézoomer annule.
import { REGIONS } from './config.js';
import { PEAKS, state } from './store.js';
import { map as baseMap, syncMarkers, visibleCenter } from './map.js';
import { renderList } from './sidebar.js';

const REGIONS_MAX_ZOOM = 8; // vue d'ensemble (zoom 7 à 8 au chargement selon l'écran) : Alpes, Pyrénées
const SUBS_MAX_ZOOM = 10;   // jusqu'ici : sous-massifs ; au-delà, plus de rectangles
const MERGE_DEG = 0.4;      // ~45 km : rayon de rattachement d'un sous-massif d'un seul sommet
// Marge autour des sommets, en degrés de latitude (~111 km par degré) : large autour d'un massif
// (les Pyrénées, très plates, restent un vrai rectangle), plus serrée autour d'un sous-massif.
const REGION_MARGIN_DEG = 0.4;
const SUB_MARGIN_DEG = 0.1;

// Nom de sous-massif à partir du champ « massif » du catalogue : « Vanoise / Maurienne » → Vanoise,
// « Queyras (frontière) » → Queyras, « Écrins sud / Ubaye » → Écrins. null : pas un nom de massif,
// le sommet rejoint le sous-massif le plus proche.
const ALIASES = { 'Cirque de Gavarnie': 'Gavarnie', 'Frontière franco-espagnole': null };
export function subMassifName(massif) {
  const key = (massif || '').split(' / ')[0].replace(/\s*\(.*$/, '').replace(/ sud$/, '').trim();
  return key in ALIASES ? ALIASES[key] : (key || null);
}

const centroid = peaks => [peaks.reduce((s, p) => s + p.lat, 0) / peaks.length, peaks.reduce((s, p) => s + p.lon, 0) / peaks.length];

export function subMassifGroups(peaks) {
  const groups = new Map(), orphans = [];
  peaks.forEach(p => {
    const name = subMassifName(p.massif);
    if (!name) return orphans.push(p);
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(p);
  });
  orphans.forEach(p => {
    let best = null, bestD = Infinity;
    groups.forEach((list, name) => {
      const [lat, lon] = centroid(list);
      const d = (lat - p.lat) ** 2 + (lon - p.lon) ** 2;
      if (d < bestD) { bestD = d; best = name; }
    });
    if (best) groups.get(best).push(p);
  });
  // Sous-massif d'un seul sommet, proche d'un plus grand (moins de ~45 km) : rattaché à celui-ci,
  // pour ne pas empiler de petites étiquettes (Oisans → Écrins, Chambeyron → Ubaye…).
  [...groups].filter(([, list]) => list.length === 1).forEach(([name, [p]]) => {
    let best = null, bestD = MERGE_DEG ** 2;
    groups.forEach((list, other) => {
      if (other === name || list.length < 2) return;
      const [lat, lon] = centroid(list);
      const d = (lat - p.lat) ** 2 + ((lon - p.lon) * Math.cos(p.lat * Math.PI / 180)) ** 2;
      if (d < bestD) { bestD = d; best = other; }
    });
    if (best) { groups.get(best).push(p); groups.delete(name); }
  });
  return groups;
}

function boundsOf(peaks, margin) {
  const b = L.latLngBounds(peaks.map(p => [p.lat, p.lon]));
  const dLon = margin / Math.cos(b.getCenter().lat * Math.PI / 180); // même marge en km sur les 4 côtés
  return L.latLngBounds([b.getSouth() - margin, b.getWest() - dLon], [b.getNorth() + margin, b.getEast() + dLon]);
}

/**
 * Zones d'une carte. getPeaks() : sommets du catalogue de cette carte (comptés et encadrés) ;
 * list : liste à gauche (ordinateur), laissée libre au recadrage ; onFocus(ids | null) : massif
 * choisi d'un clic (ids de ses sommets) ou choix annulé.
 */
export function createMassifZones(map, { getPeaks, list, onFocus }) {
  const layer = L.layerGroup().addTo(map);
  let shown = null;   // 'regions', 'sub' ou null
  let focused = false;
  // Massif choisi : seuls ses sommets restent, jusqu'à ce qu'on dézoome en deçà du recadrage
  // (l'animation en cours ne compte pas).
  let focusZoom = null, focusReached = false;

  // Recadre en laissant libre la liste à gauche (ordinateur) et la barre du haut. Renvoie le zoom
  // visé (connu avant la fin de l'animation).
  function fitTo(bounds) {
    const left = window.matchMedia('(max-width: 760px)').matches || !list ? 16 : list.offsetWidth + 16;
    const zoom = map.getBoundsZoom(bounds, false, L.point(left + 16, 86));
    map.flyTo(visibleCenter(bounds.getCenter(), zoom, map, list), zoom, { duration: 1.2 }); // zoom progressif
    return zoom;
  }

  function setFocus(peaks, zoom) {
    focused = !!peaks;
    focusZoom = peaks ? zoom : null;
    focusReached = false;
    onFocus(peaks ? new Set(peaks.map(p => p.id)) : null);
  }

  function zone(bounds, label, peaks) {
    const rect = L.rectangle(bounds, { className: 'massif-zone', weight: 1.5 });
    rect.bindTooltip(label, { permanent: true, direction: 'center', className: 'massif-zone-label' });
    rect.on('click', (e) => {
      L.DomEvent.stop(e);
      setFocus(peaks, fitTo(bounds));
      update(true);
    });
    return rect;
  }

  // Vue d'ensemble : Alpes et Pyrénées ; un clic recadre sur le massif et montre ses sous-massifs.
  function regionZones() {
    return REGIONS.map(region => {
      const peaks = getPeaks().filter(p => p.region === region);
      return peaks.length && zone(boundsOf(peaks, REGION_MARGIN_DEG), `${region} · ${peaks.length}`, peaks);
    }).filter(Boolean);
  }

  // Zoom intermédiaire : sous-massifs de tous les massifs.
  function subZones() {
    return REGIONS.flatMap(region => [...subMassifGroups(getPeaks().filter(p => p.region === region))]
      .map(([name, peaks]) => zone(boundsOf(peaks, SUB_MARGIN_DEG), `${name} · ${peaks.length}`, peaks)));
  }

  // force : redessiner même au même niveau (sommets de la carte changés).
  function update(force = false) {
    const z = map.getZoom();
    if (focusZoom !== null) {
      if (z >= focusZoom) focusReached = true;
      else if (focusReached) setFocus(null);
    }
    // Massif choisi d'un clic : ses sous-massifs, même si le recadrage reste au zoom des massifs.
    const want = z > SUBS_MAX_ZOOM ? null : focused || z > REGIONS_MAX_ZOOM ? 'sub' : 'regions';
    if (want === shown && force !== true) return;
    shown = want;
    layer.clearLayers();
    (want === 'regions' ? regionZones() : want === 'sub' ? subZones() : []).forEach(r => layer.addLayer(r));
  }

  map.on('zoomend', () => update());
  update(true);
  return { refresh: () => update(true) };
}

// Carte à pied : sommets du catalogue, focus partagé avec la liste et les marqueurs (state.focus).
export function initMassifZones() {
  createMassifZones(baseMap, {
    getPeaks: () => PEAKS.filter(p => !p.custom),
    list: document.getElementById('sidebar'),
    onFocus: (ids) => {
      state.focus = ids;
      syncMarkers();
      renderList();
    }
  });
}
