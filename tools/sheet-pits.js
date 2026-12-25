// PIT LANE SHEET (dev tool, spec 035): deterministic SVG from
// node (house pattern from 034's contact sheet), rasterized with
// headless Chrome from file — immune to dev-server cache layers.
// Used for 035's evidence and the position AUDITS/calibration of
// every circuit whose lane or S/F line needs eyes (next up: the
// six 2027 circuits in feature calendario-2027).
// Usage: node tools/sheet-pits.js <all|focus> <out.svg>
const fs = require('fs');
const path = require('path');
const tg = require(path.join(__dirname, '..', 'harness-out', 'tracks-generator.js'));
const { ALL_TRACKS, TRACK_REALITY } = tg;

const mode = process.argv[2] || 'all';
const outFile = process.argv[3] || path.join(__dirname, '..', 'specs', '035-boxes-reales', 'evidence', `sheet-${mode}.svg`);

const FOCUS = ['Singapur', 'Melbourne', 'Yeda', 'Montreal', 'Yas Marina', 'Monza'];
const tracks = mode === 'focus' ? FOCUS.map((n) => ALL_TRACKS.find((t) => t.name === n)) : ALL_TRACKS;

const COLS = mode === 'focus' ? 2 : 3;
const CW = mode === 'focus' ? 900 : 640;
const CH = mode === 'focus' ? 980 : 700;
const rows = Math.ceil(tracks.length / COLS);

let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${COLS * CW}" height="${rows * CH}" viewBox="0 0 ${COLS * CW} ${rows * CH}">\n`;
svg += `<rect width="100%" height="100%" fill="#101113"/>\n`;

tracks.forEach((t, i) => {
  const trackIndex = ALL_TRACKS.indexOf(t);
  const x0 = (i % COLS) * CW;
  const y0 = Math.floor(i / COLS) * CH;
  const inset = 70;
  const sx = CW - 2 * inset;
  const sy = CH - 2 * inset - 60;
  const X = (p) => x0 + inset + p.x * sx;
  const Y = (p) => y0 + 60 + p.y * sy;

  svg += `<text x="${x0 + 20}" y="${y0 + 38}" fill="#E8E9EB" font-size="28" font-family="Segoe UI, sans-serif">${t.name} · pitSide=${TRACK_REALITY[trackIndex].pitSide}</text>\n`;

  // racing path
  svg += `<polyline points="${t.path.map((p) => X(p).toFixed(1) + ',' + Y(p).toFixed(1)).join(' ')}" fill="none" stroke="#8B8F96" stroke-width="5" stroke-linejoin="round"/>\n`;

  // pit lane
  svg += `<polyline points="${t.pitLane.path.map((p) => X(p).toFixed(1) + ',' + Y(p).toFixed(1)).join(' ')}" fill="none" stroke="#CDF630" stroke-width="5" stroke-linejoin="round"/>\n`;

  // boxes (team bays) — single accent, indexed labels
  t.pitLane.boxes.forEach((b, bi) => {
    const bx = X(b.point);
    const by = Y(b.point);
    svg += `<rect x="${(bx - 8).toFixed(1)}" y="${(by - 8).toFixed(1)}" width="16" height="16" fill="#CDF630" opacity="${bi === 5 ? 1 : 0.55}"/>\n`;
  });

  // S/F line tick at path[0], perpendicular to the start direction
  const p0 = t.path[0];
  const pA = t.path[2];
  let tx = pA.x - p0.x;
  let ty = pA.y - p0.y;
  const tl = Math.hypot(tx, ty) || 1;
  tx /= tl;
  ty /= tl;
  const nx = -ty;
  const ny = tx;
  const L = 26;
  const mx = X(p0);
  const my = Y(p0);
  svg += `<line x1="${(mx - nx * L).toFixed(1)}" y1="${(my - ny * L).toFixed(1)}" x2="${(mx + nx * L).toFixed(1)}" y2="${(my + ny * L).toFixed(1)}" stroke="#FFFFFF" stroke-width="4"/>\n`;
});

svg += '</svg>\n';
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, svg);
console.log(`Escrito ${outFile} (${tracks.length} circuitos, modo ${mode})`);
