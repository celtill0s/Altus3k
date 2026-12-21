// Paramètres › Hors-ligne : télécharge d'avance tout ce qui sert sans réseau (fiches et données
// personnelles, traces GPX, photos et photos du catalogue). Chaque fichier est demandé une fois :
// le service worker (/sw.js) le met en cache au passage, comme lors d'une consultation normale.
// Non inclus : les tuiles de carte (gardées seulement une fois affichées) et les vidéos (lues par
// morceaux, jamais mises en cache).
import { ACTIVITY_PEAKS, PEAKS, session } from './store.js';
import { mediaUrls } from './api.js';
import { isVideoFile } from './util.js';

const PARALLEL = 4;

function storageKey() {
  return `altus.offline.${session.me?.username || ''}`;
}

export function offlineUrls(peaks) {
  // Fichiers du site (/v/<empreinte>/…) chargés par cette page : en cache seulement s'ils sont passés
  // par le service worker, pas ceux de la toute première visite (avant son activation).
  // share.js : chargé seulement au clic sur « Partager ma progression » (js/mine.js).
  const assets = performance.getEntriesByType('resource').map(e => new URL(e.name).pathname)
    .filter(path => path.startsWith('/v/'));
  const urls = new Set(['/', '/api/me', '/mountains.json', ...assets, new URL('./share.js', import.meta.url).pathname]);
  for (const p of peaks) {
    if (p.gpx) urls.add(p.gpx);
    if (p.image?.url && /^img\/peaks\/[a-z0-9-]+\.jpg$/.test(p.image.url)) urls.add('/' + p.image.url);
    for (const file of p.photos || []) {
      if (isVideoFile(file)) continue;
      const { thumb, full } = mediaUrls(p, file);
      urls.add(thumb).add(full);
    }
  }
  return [...urls];
}

function showStatus(text) {
  document.getElementById('offline-status').textContent = text;
}

function showLast() {
  let last = null;
  try { last = localStorage.getItem(storageKey()); } catch { /* stockage indisponible */ }
  showStatus(last ? `Dernier téléchargement : ${new Date(last).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}.` : '');
}

async function download(button) {
  if (!navigator.serviceWorker?.controller) {
    showStatus('Hors-ligne indisponible sur ce navigateur, ou page à recharger une fois.');
    return;
  }
  button.disabled = true;
  const urls = offlineUrls([...PEAKS, ...ACTIVITY_PEAKS]);
  let done = 0, failed = 0;
  const queue = [...urls];
  const worker = async () => {
    for (let url = queue.shift(); url; url = queue.shift()) {
      try {
        const res = await fetch(url);
        if (!res.ok) failed++;
        await res.arrayBuffer(); // lu en entier : le cache est complet avant la suite
      } catch { failed++; }
      showStatus(`Téléchargement… ${++done} / ${urls.length}`);
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, worker));
  button.disabled = false;
  if (failed) {
    showStatus(`${failed} fichier(s) sur ${urls.length} non téléchargé(s) : réessaie avec du réseau.`);
    return;
  }
  try { localStorage.setItem(storageKey(), new Date().toISOString()); } catch { /* sans date */ }
  showLast();
}

export function initOffline() {
  const button = document.getElementById('offline-download');
  // Espace d'un autre membre (admin, lecture seule) : seul son propre espace est mis hors-ligne.
  if (session.viewingOther) {
    button.disabled = true;
    showStatus('Disponible seulement pour ton propre espace.');
    return;
  }
  button.addEventListener('click', () => download(button));
  showLast();
}
