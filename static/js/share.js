// Image de progression à partager (« Mes 3000 ») : anneau X/N, barres par massif et petite carte
// des sommets (pleins = faits), dessinées sur un canvas, sans tuiles ni requête réseau.
import { REGIONS } from './config.js';
import { MOUNTAIN_PATH } from './icons.js';
import { PEAKS, doneSet } from './store.js';
import { nativeApp } from './app-bridge.js';

const W = 1080, H = 1350;
const C = { bg: '#f3f1ea', ink: '#1b3a2c', accent: '#2c5f4a', soft: '#6b7a71', track: '#dfe3dc', todo: '#9aa59f' };
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const mountain = new Path2D(MOUNTAIN_PATH);

// Projection équirectangulaire simple sur le cadre (x, y, w, h), échelle identique en x et y
// (longitude corrigée par cos(latitude)) pour ne pas déformer les massifs.
export function projector(peaks, x, y, w, h, pad = 30) {
  const lats = peaks.map(p => p.lat), lons = peaks.map(p => p.lon);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLon = Math.min(...lons), maxLon = Math.max(...lons);
  const k = Math.cos(((minLat + maxLat) / 2) * Math.PI / 180);
  const spanX = Math.max((maxLon - minLon) * k, 1e-6), spanY = Math.max(maxLat - minLat, 1e-6);
  const scale = Math.min((w - 2 * pad) / spanX, (h - 2 * pad) / spanY);
  const ox = x + (w - spanX * scale) / 2, oy = y + (h - spanY * scale) / 2;
  return p => [ox + (p.lon - minLon) * k * scale, oy + (maxLat - p.lat) * scale];
}

function drawPeak(ctx, cx, cy, size, done) {
  ctx.save();
  ctx.translate(cx - size / 2, cy - size * 0.6);
  ctx.scale(size / 24, size / 24);
  ctx.lineJoin = 'round';
  if (done) {
    ctx.fillStyle = C.accent;
    ctx.fill(mountain);
  } else {
    ctx.fillStyle = '#fff';
    ctx.fill(mountain);
    ctx.lineWidth = 2;
    ctx.strokeStyle = C.todo;
    ctx.stroke(mountain);
  }
  ctx.restore();
}

export function drawProgress(canvas) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const catalog = PEAKS.filter(p => !p.custom);
  const done = catalog.filter(p => doneSet.has(p.id));
  const ratio = catalog.length ? done.length / catalog.length : 0;

  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = C.ink;
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText('Mes 3000', 80, 130);
  ctx.fillStyle = C.soft;
  ctx.font = `500 30px ${FONT}`;
  ctx.fillText('Sommets de plus de 3 000 m à pied · Alpes et Pyrénées', 80, 180);

  // Anneau de progression.
  const rx = 250, ry = 400, r = 150;
  ctx.lineWidth = 34;
  ctx.lineCap = 'round';
  ctx.strokeStyle = C.track;
  ctx.beginPath(); ctx.arc(rx, ry, r, 0, 2 * Math.PI); ctx.stroke();
  if (ratio > 0) {
    ctx.strokeStyle = C.accent;
    ctx.beginPath(); ctx.arc(rx, ry, r, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * ratio); ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = C.ink;
  ctx.font = `800 76px ${FONT}`;
  ctx.fillText(`${done.length}/${catalog.length}`, rx, ry + 14);
  ctx.fillStyle = C.soft;
  ctx.font = `600 32px ${FONT}`;
  ctx.fillText(`${Math.round(ratio * 100)} %`, rx, ry + 62);
  ctx.textAlign = 'left';

  // Barres par massif.
  REGIONS.forEach((region, i) => {
    const all = catalog.filter(p => p.region === region);
    const n = all.filter(p => doneSet.has(p.id)).length;
    const bx = 500, by = 320 + i * 120, bw = 500;
    ctx.fillStyle = C.ink;
    ctx.font = `600 34px ${FONT}`;
    ctx.fillText(region, bx, by);
    ctx.textAlign = 'right';
    ctx.font = `800 34px ${FONT}`;
    ctx.fillText(`${n}/${all.length}`, bx + bw, by);
    ctx.textAlign = 'left';
    ctx.fillStyle = C.track;
    ctx.beginPath(); ctx.roundRect(bx, by + 22, bw, 18, 9); ctx.fill();
    if (n) {
      ctx.fillStyle = C.accent;
      ctx.beginPath(); ctx.roundRect(bx, by + 22, Math.max(18, bw * n / all.length), 18, 9); ctx.fill();
    }
  });

  // Une petite carte par massif (Alpes et Pyrénées sont trop loin l'une de l'autre pour une
  // seule carte lisible) : sommets à faire d'abord, faits par-dessus.
  const frames = { Alpes: [60, 640, 560, 560], Pyrénées: [640, 640, 380, 560] };
  REGIONS.forEach(region => {
    const [fx, fy, fw, fh] = frames[region] || frames.Alpes;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.roundRect(fx, fy, fw, fh, 28); ctx.fill();
    ctx.fillStyle = C.soft;
    ctx.font = `600 26px ${FONT}`;
    ctx.fillText(region, fx + 26, fy + 46);
    const peaks = catalog.filter(p => p.region === region);
    if (!peaks.length) return;
    const project = projector(peaks, fx, fy + 50, fw, fh - 50, 40);
    [...peaks].sort((a, b) => doneSet.has(a.id) - doneSet.has(b.id)).forEach(p => {
      const [x, y] = project(p);
      drawPeak(ctx, x, y, doneSet.has(p.id) ? 40 : 30, doneSet.has(p.id));
    });
  });
  ctx.fillStyle = C.soft;
  ctx.font = `500 26px ${FONT}`;
  drawPeak(ctx, 92, 1250, 30, true);
  ctx.fillText('fait', 116, 1254);
  drawPeak(ctx, 212, 1250, 26, false);
  ctx.fillText('à faire', 234, 1254);
  ctx.textAlign = 'right';
  ctx.fillStyle = C.ink;
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText('Altus', W - 80, 1254);
  ctx.textAlign = 'left';
  return canvas;
}

// Partage : menu de partage d'Android dans l'appli ; Web Share API si le navigateur sait joindre
// un fichier ; sinon téléchargement de l'image.
export async function shareProgress() {
  const canvas = drawProgress(document.createElement('canvas'));
  const filename = `mes-3000-${new Date().toISOString().slice(0, 10)}.png`;
  if (nativeApp && typeof nativeApp.shareImage === 'function') {
    return nativeApp.shareImage(filename, canvas.toDataURL('image/png').split(',')[1]);
  }
  if (nativeApp && typeof nativeApp.saveFile === 'function') { // appli d'avant le partage
    return nativeApp.saveFile(filename, 'image/png', canvas.toDataURL('image/png').split(',')[1]);
  }
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  const file = new File([blob], filename, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Mes 3000' });
      return true;
    } catch (e) {
      if (e.name === 'AbortError') return false; // partage annulé
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return true;
}
