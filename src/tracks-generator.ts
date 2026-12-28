import { PitLane, Track } from './types';
import { buildTrackSampler } from './track-path';
import { REAL_LAYOUTS } from './real-layouts';

// ============================================================
// TRACKS GENERATOR (Phase 5): the season's 20 circuits use the
// REAL layouts (GPS traces of the actual tracks, see
// src/real-layouts.ts). Fixed coordinates => deterministic.
// The renderer's Catmull-Rom turns the control points into a
// smooth closed circuit. Gameplay numbers come from the profiles
// below (real-ish values).
// ============================================================

interface TrackProfile {
  slug: string; // stable id suffix: gp-<slug> (survives reordering)
  name: string;
  laps: number; // real-ish race distance
  km: number; // real-ish lap length (display/tuning reference)
  corneriness: number; // 0..1: twisty street circuit vs flowing speed temple
  deg: number; // tyreDegradationFactor
  pit: number; // pitLaneTimeLoss (seconds)
}

// The season's GPs in REAL calendar order — the 2027 championship as
// Rafa delivered it (spec 036): Baréin opens, Abu Dhabi closes, 24
// rounds, 100% real (Jerez's era as the kept classic ended with
// Rafa's own call "quita Jerez para que sea más realista").
export const TRACK_PROFILES: readonly TrackProfile[] = [
  // Spec 036: the season is the REAL 2027 calendar in Rafa's exact
  // order (24 rounds). New circuits carry real-ish figures from the
  // plan (specs/036/plan.md); existing ones keep their numbers.
  { slug: 'barein', name: 'Baréin', laps: 57, km: 5.41, corneriness: 0.55, deg: 1.0, pit: 23 },
  { slug: 'yeda', name: 'Yeda', laps: 50, km: 6.2, corneriness: 0.7, deg: 0.9, pit: 24 },
  { slug: 'melbourne', name: 'Melbourne', laps: 58, km: 5.3, corneriness: 0.45, deg: 0.95, pit: 21 },
  { slug: 'suzuka', name: 'Suzuka', laps: 53, km: 5.8, corneriness: 0.5, deg: 1.1, pit: 23 },
  { slug: 'shanghai', name: 'China', laps: 56, km: 5.45, corneriness: 0.6, deg: 1.05, pit: 23 },
  // Spec 020: Miami joins. Real figures: 5.412 km, 57 laps, 19 turns.
  { slug: 'miami', name: 'Miami', laps: 57, km: 5.4, corneriness: 0.6, deg: 1.1, pit: 22 },
  { slug: 'montreal', name: 'Montreal', laps: 70, km: 4.4, corneriness: 0.5, deg: 0.8, pit: 20 },
  { slug: 'monaco', name: 'Mónaco', laps: 78, km: 3.3, corneriness: 0.95, deg: 0.7, pit: 19 },
  { slug: 'portimao', name: 'Portugal', laps: 66, km: 4.65, corneriness: 0.6, deg: 1.0, pit: 21 },
  { slug: 'silverstone', name: 'Silverstone', laps: 52, km: 5.9, corneriness: 0.3, deg: 1.2, pit: 22 },
  { slug: 'spielberg', name: 'Austria', laps: 71, km: 4.32, corneriness: 0.5, deg: 0.95, pit: 20 },
  { slug: 'spa', name: 'Spa', laps: 44, km: 7.0, corneriness: 0.25, deg: 1.1, pit: 24 },
  { slug: 'hungria', name: 'Hungría', laps: 70, km: 4.4, corneriness: 0.8, deg: 0.75, pit: 20 },
  { slug: 'monza', name: 'Monza', laps: 53, km: 5.8, corneriness: 0.15, deg: 1.15, pit: 23 },
  { slug: 'madrid', name: 'Madrid', laps: 55, km: 5.5, corneriness: 0.65, deg: 1.0, pit: 22 },
  { slug: 'baku', name: 'Bakú', laps: 51, km: 6.0, corneriness: 0.6, deg: 0.9, pit: 25 },
  { slug: 'estambul', name: 'Turquía', laps: 58, km: 5.34, corneriness: 0.55, deg: 1.1, pit: 21 },
  { slug: 'singapur', name: 'Singapur', laps: 62, km: 5.0, corneriness: 0.9, deg: 0.85, pit: 23 },
  { slug: 'austin', name: 'Austin', laps: 56, km: 5.5, corneriness: 0.45, deg: 1.1, pit: 22 },
  { slug: 'mexico', name: 'México', laps: 71, km: 4.3, corneriness: 0.5, deg: 0.85, pit: 21 },
  { slug: 'interlagos', name: 'Interlagos', laps: 71, km: 4.3, corneriness: 0.6, deg: 0.9, pit: 21 },
  { slug: 'lasvegas', name: 'Las Vegas', laps: 50, km: 6.2, corneriness: 0.55, deg: 1.05, pit: 24 },
  { slug: 'lusail', name: 'Catar', laps: 57, km: 5.42, corneriness: 0.6, deg: 1.15, pit: 24 },
  { slug: 'yasmarina', name: 'Yas Marina', laps: 58, km: 5.3, corneriness: 0.5, deg: 0.9, pit: 22 },
];

// The layouts are dense already (real traces), so a light smoothing
// pass is enough.
export const SUBDIVISIONS_PER_SEGMENT = 3; // (spec 020: harness fidelity check recomputes the real path)
const NORMALIZATION_MARGIN = 0.06;

// ============================================================
// Spec 034: the REAL start/finish line, as data. The trace's point
// 0 is wherever the GPS recording happened to start — the old line
// "came out wherever it felt like". Each circuit now declares where
// its real S/F sits (fraction 0..1 along the ORIGINAL dense
// polyline, before rotation) and which side of the straight the pit
// lane hugs. Calibrated visually against the real track maps
// (specs/034-carrera-de-verdad, research R3).
// ============================================================
export interface TrackReality {
  // Stable id suffix, mirrors TRACK_PROFILES[i].slug — the harness
  // checks the alignment so the table can never silently drift.
  slug: string;
  // Fraction of the lap where the REAL start/finish line is.
  sfFrac: number;
  // Side of the start straight the pit lane hugs: 'in' toward the
  // circuit's interior (the usual), 'out' where the interior is
  // occupied by the layout itself.
  pitSide: 'in' | 'out';
}

// One entry per TRACK_PROFILES, same order. sfFrac starts at 0
// (= the trace's own start) and is calibrated in T008 against the
// calibrate-sf contact sheet; the harness expectation rotates with
// it (fidelity is "the published path IS the real trace", rotation
// included).
export const TRACK_REALITY: readonly TrackReality[] = [
  // Spec 036: the 2027 calendar order; the six new circuits start at
  // trace fraction 0 pending the calibration pass (method 035: GPS
  // coordinates + sheet against the real maps) — see
  // specs/036/plan.md for the provisional pitSide rationale.
  { slug: 'barein', sfFrac: 0, pitSide: 'in' },
  { slug: 'yeda', sfFrac: 0.05, pitSide: 'in' },
  { slug: 'melbourne', sfFrac: 0.52, pitSide: 'in' },
  { slug: 'suzuka', sfFrac: 0.4, pitSide: 'in' },
  { slug: 'shanghai', sfFrac: 0, pitSide: 'in' },
  { slug: 'miami', sfFrac: 0.33, pitSide: 'in' },
  { slug: 'montreal', sfFrac: 0.52, pitSide: 'in' },
  { slug: 'monaco', sfFrac: 0.58, pitSide: 'in' },
  { slug: 'portimao', sfFrac: 0, pitSide: 'in' },
  { slug: 'silverstone', sfFrac: 0.47, pitSide: 'in' },
  { slug: 'spielberg', sfFrac: 0, pitSide: 'in' },
  { slug: 'spa', sfFrac: 0.11, pitSide: 'in' },
  { slug: 'hungria', sfFrac: 0.52, pitSide: 'in' },
  { slug: 'monza', sfFrac: 0.58, pitSide: 'in' },
  { slug: 'madrid', sfFrac: 0.18, pitSide: 'in' },
  { slug: 'baku', sfFrac: 0.47, pitSide: 'in' },
  { slug: 'estambul', sfFrac: 0, pitSide: 'out' },
  { slug: 'singapur', sfFrac: 0, pitSide: 'out' }, // real S/F: the purpose-built straight by the Singapore Flyer (trace fraction 0 — recalibrated by GPS coordinates in spec 035; the old 0.53 sat mid-lap on the Esplanade)
  { slug: 'austin', sfFrac: 0.38, pitSide: 'in' },
  { slug: 'mexico', sfFrac: 0.49, pitSide: 'in' },
  { slug: 'interlagos', sfFrac: 0.52, pitSide: 'out' }, // Reta Oposta runs parallel inside (real layout)
  { slug: 'lasvegas', sfFrac: 0.07, pitSide: 'in' },
  { slug: 'lusail', sfFrac: 0, pitSide: 'in' },
  { slug: 'yasmarina', sfFrac: 0.51, pitSide: 'in' },
];

// --- Declash (spec 018) ---
// A track drawn as a road ribbon fuses wherever the lap runs close to
// itself (Singapore's castle esses, Mónaco's port section, Suzuka's
// bridge). declash() pushes path points apart until non-neighbor
// sections keep a minimum gap, then the caller re-normalizes. Two
// target gaps: pairs 6-10% of the lap apart are FOLDS of the same
// complex (esses, snake) and only need to peel apart a little; pairs
// further apart are true parallel sections and must fully separate.
// Pairs closer than ROAD_DECLASH_ARC_FRAC of the lap along the arc are
// left alone — that is the SAME corner (a hairpin or a chicane), not a
// clash. Deterministic: no randomness, fixed iteration budget.
const ROAD_DECLASH_TARGET = 0.078; // min gap between far parallel sections
const ROAD_DECLASH_NEAR_TARGET = 0.058; // softer gap for near folds (6-10% arc)
const ROAD_DECLASH_ARC_FRAC = 0.06; // arc share below which a pair is "same corner"
const ROAD_DECLASH_NEAR_ARC_FRAC = 0.1; // folds vs parallels boundary
const ROAD_DECLASH_ITERS = 300;
const ROAD_DECLASH_STEP = 0.28; // fraction of the gap closed per iteration
const ROAD_DECLASH_SMOOTH = 3; // displacement smoothing window (samples)

export function declash(points: { x: number; y: number }[]): { x: number; y: number }[] {
  const n = points.length;
  const pts = points.map((p) => ({ ...p }));
  // Arc length of the ORIGINAL positions: the "same corner" test does
  // not change as points move a little.
  const cum: number[] = [0];
  for (let i = 1; i <= n; i++) {
    const a = pts[i - 1];
    const b = pts[i % n];
    cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const total = cum[n];
  const minArc = total * ROAD_DECLASH_ARC_FRAC;
  const nearArc = total * ROAD_DECLASH_NEAR_ARC_FRAC;

  for (let iter = 0; iter < ROAD_DECLASH_ITERS; iter++) {
    const push = Array.from({ length: n }, () => ({ x: 0, y: 0 }));
    let worst = 1;
    // Spatial hash with target-sized cells: only close pairs are
    // examined instead of the full n x n.
    const grid = new Map<string, number[]>();
    const cellKey = (x: number, y: number): string =>
      Math.floor(x / ROAD_DECLASH_TARGET) + ':' + Math.floor(y / ROAD_DECLASH_TARGET);
    for (let i = 0; i < n; i++) {
      const k = cellKey(pts[i].x, pts[i].y);
      const list = grid.get(k);
      if (list) list.push(i);
      else grid.set(k, [i]);
    }
    for (let i = 0; i < n; i++) {
      const gx = Math.floor(pts[i].x / ROAD_DECLASH_TARGET);
      const gy = Math.floor(pts[i].y / ROAD_DECLASH_TARGET);
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const list = grid.get(`${gx + dx}:${gy + dy}`);
          if (!list) continue;
          for (const j of list) {
            if (j <= i) continue;
            const arc = Math.min(cum[j] - cum[i], total - (cum[j] - cum[i]));
            if (arc < minArc) continue;
            const target = arc < nearArc ? ROAD_DECLASH_NEAR_TARGET : ROAD_DECLASH_TARGET;
            const ddx = pts[j].x - pts[i].x;
            const ddy = pts[j].y - pts[i].y;
            const d = Math.hypot(ddx, ddy);
            if (d >= target) continue;
            if (d < worst) worst = d;
            // The push normalizes by d, so it must be CAPPED — at a
            // true crossing (Suzuka's bridge) d ~ 0 and the raw force
            // would explode and shred the layout.
            const f = ((target - d) / Math.max(d, target * 0.25)) * 0.5 * ROAD_DECLASH_STEP;
            push[i].x -= ddx * f;
            push[i].y -= ddy * f;
            push[j].x += ddx * f;
            push[j].y += ddy * f;
          }
        }
      }
    }
    if (worst >= ROAD_DECLASH_NEAR_TARGET) break; // nothing left to fix
    // Smooth displacements along the path so single samples do not spike.
    const smoothed = push.map((_, i) => {
      let sx = 0;
      let sy = 0;
      for (let k = -ROAD_DECLASH_SMOOTH; k <= ROAD_DECLASH_SMOOTH; k++) {
        const q = push[(i + k + n) % n];
        sx += q.x;
        sy += q.y;
      }
      const c = 2 * ROAD_DECLASH_SMOOTH + 1;
      return { x: sx / c, y: sy / c };
    });
    for (let i = 0; i < n; i++) {
      pts[i].x += smoothed[i].x;
      pts[i].y += smoothed[i].y;
    }
  }
  return pts;
}

// Fit a closed path into NORMALIZATION_MARGIN..1-margin, keeping the
// aspect ratio (shared by the first pass and the post-declash pass).
export function normalizeIntoMargin(
  pts: { x: number; y: number }[]
): { x: number; y: number }[] {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const q of pts) {
    if (q.x < minX) minX = q.x;
    if (q.x > maxX) maxX = q.x;
    if (q.y < minY) minY = q.y;
    if (q.y > maxY) maxY = q.y;
  }
  const span = Math.max(1e-6, maxX - minX, maxY - minY);
  const scale = (1 - 2 * NORMALIZATION_MARGIN) / span;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return pts.map((q) => ({
    x: 0.5 + (q.x - cx) * scale,
    y: 0.5 + (q.y - cy) * scale,
  }));
}

// Rotate a closed polyline so its index 0 lands at `frac` of the lap
// (spec 034): the real start/finish becomes the world's origin and
// every t=0 consumer (line, grid, lap wrap, pit entry) inherits it
// for free. Pure index shift: same shape, same points, same order.
function rotateToStart(pts: { x: number; y: number }[], frac: number): { x: number; y: number }[] {
  const n = pts.length;
  const k = Math.round((((frac % 1) + 1) % 1) * n);
  if (k === 0) return pts;
  return pts.map((_, i) => pts[(i + k) % n]);
}

// The published path pipeline (spec 034, shared by generateTrack and
// the harness's fidelity check): Catmull-Rom smoothing into a closed
// dense loop, rotation so the REAL start/finish is point 0, then
// straight normalization. Spec 020 still rules: the REAL shape is
// the truth — declash (018) is not applied; sections that run close
// in the real circuit may visually merge, by design.
export function buildPublishedPath(
  layout: { x: number; y: number }[],
  sfFrac: number
): { x: number; y: number }[] {
  const smooth = buildTrackSampler(layout, SUBDIVISIONS_PER_SEGMENT).polyline();
  return normalizeIntoMargin(rotateToStart(smooth, sfFrac));
}

// ============================================================
// Spec 034: the pit lane pocket (derived geometry). A teardrop
// alongside the start straight, BOTH ends anchored on the S/F line
// (path[0]): the engine enters the pits exactly when crossing the
// line and freezes lapProgress at 0 for the stop (simulation.ts), so
// a pocket that leaves AND rejoins at the line renders the whole
// stop as one continuous journey — no teleports, engine untouched.
// Shape: leave the line ramping laterally out to the box corridor,
// run past the 10 team boxes, then a slip-road diagonal back to the
// line. 'in' hugs the circuit's interior, 'out' the outside.
// Compact by design (real pit complexes are ~5% of a lap): the
// pocket SELF-FITS — preferred side first, then the other side, then
// progressively smaller pockets — until it clears the racing ribbon
// (deterministic given the path; the harness verifies the result).
// ============================================================
const PIT_OFFSET = 0.046; // corridor centerline offset from the racing line (world units)
const PIT_RAMP = 0.022; // lateral ramp length leaving the line (world units)
const PIT_TIP_CLEAR = 0.01; // corridor kept clear before the return tip
const PIT_CLEAR_MIN = 0.035; // lane center vs racing center (half-road + hair)
const PIT_SCALES = [1, 0.75, 0.55]; // progressive shrink if a neighbor section crowds
const PIT_POCKET_MIN = 0.042; // FR-008 (spec 035): the pocket may shrink below the old comfort floor to stay on its straight

// Min distance from every lane point (outside the anchor ramp) to
// the racing line — shared shape with the harness's "carril sano".
function pitClearance(
  path: { x: number; y: number }[],
  lane: { path: { x: number; y: number }[] }
): number {
  const anchor = path[0];
  let worst = 1;
  for (const lp of lane.path) {
    // The anchor neighborhood is the junction by design: the ramp
    // leaves the line and the exit slip road merges back into it —
    // both necessarily graze the racing ribbon near the line.
    if (Math.hypot(lp.x - anchor.x, lp.y - anchor.y) < 0.09) continue;
    for (const rp of path) {
      const d = Math.hypot(lp.x - rp.x, lp.y - rp.y);
      if (d < worst) worst = d;
    }
  }
  return worst;
}

export function buildPitLane(
  path: { x: number; y: number }[],
  side: 'in' | 'out'
): PitLane {
  const sampler = buildTrackSampler(path, 1);
  const at = (f: number): { x: number; y: number } => sampler.pointAt(((f % 1) + 1) % 1);

  // Anchor, tangent and the two sides at the S/F line.
  const p0 = at(0);
  const pA = at(0.0025);
  const pB = at(0.9975);
  const ux = pA.x - pB.x;
  const uy = pA.y - pB.y;
  const ul = Math.hypot(ux, uy) || 1;
  const tx = ux / ul;
  const ty = uy / ul;
  // Circuit centroid decides which perpendicular points "in".
  let cx = 0;
  let cy = 0;
  const dense = sampler.polyline();
  for (const p of dense) {
    cx += p.x;
    cy += p.y;
  }
  cx /= dense.length;
  cy /= dense.length;
  const towardCentroid = (cx - p0.x) * -ty + (cy - p0.y) * tx; // cross(t, c-p0)

  // Pocket length adapts to the straight after the line: walk until
  // the heading deviates ~25° from the start direction (real pit
  // complexes live on the straight, not around the corner).
  const heading = (f: number): number => {
    const a = at(f - 0.002);
    const b = at(f + 0.002);
    return Math.atan2(b.y - a.y, b.x - a.x);
  };
  const h0 = heading(0.004);
  // Start the walk at 0.008 (spec 035): the old 0.03 jump skipped
  // past short pit straights entirely, so tiny real straights came
  // out overestimated and the pocket paid for it.
  let frac = 0.008;
  while (frac < 0.14) {
    const dh = Math.abs(((heading(frac) - h0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (dh > (25 * Math.PI) / 180) break;
    frac += 0.002;
  }
  const arc = at(frac);
  const straightLen = Math.hypot(arc.x - p0.x, arc.y - p0.y);

  const smooth = (t: number): number => t * t * (3 - 2 * t);

  const build = (useSide: 'in' | 'out', scale: number): PitLane => {
    const sign = useSide === 'in' ? (towardCentroid >= 0 ? 1 : -1) : towardCentroid >= 0 ? -1 : 1;
    const nx = -ty * sign;
    const ny = tx * sign;
    // The offset NEVER scales down: the lane must always clear the
    // road ribbon (half-width ≈ 0.031 world) alongside its own
    // straight. Scale shrinks only the pocket's LENGTH.
    const offset = PIT_OFFSET;
    const rampEnd = PIT_RAMP * scale;
    // Spec 035 (FR-008), amended: the pocket LIVES on the straight
    // and now STRETCHES along it (Rafa: "pon más largo el carril") —
    // 75% of the walked straight, lap cap 0.16 — but its tip never
    // overruns the corner (fit limit 0.82 of the straight). It may
    // still shrink below the comfort floor on crowded straights.
    // Degenerate guard: a pocket shorter than its own ramp + tip-clear
    // folds onto itself, so a tiny straight keeps the smallest sane
    // teardrop (and flags its S/F position for the audit).
    const wanted = Math.min(0.16, straightLen * 0.75) * scale;
    const fitLimit = straightLen * 0.82;
    const total = Math.max(
      Math.min(Math.max(wanted, PIT_POCKET_MIN * scale), fitLimit),
      rampEnd + PIT_TIP_CLEAR * scale + 0.008
    );
    const tip = total - PIT_TIP_CLEAR * scale;
    const at2 = (s: number, lat: number): { x: number; y: number } => ({
      x: p0.x + tx * s + nx * lat,
      y: p0.y + ty * s + ny * lat,
    });

    // Closed pocket polyline (start and end ON the line).
    const pts: { x: number; y: number }[] = [p0];
    const RAMP_STEPS = 6;
    for (let i = 1; i <= RAMP_STEPS; i++) {
      pts.push(at2(rampEnd * (i / RAMP_STEPS), offset * smooth(i / RAMP_STEPS)));
    }
    const RUN_STEPS = 8;
    for (let i = 1; i <= RUN_STEPS; i++) {
      pts.push(at2(rampEnd + ((tip - rampEnd) * i) / RUN_STEPS, offset));
    }
    pts.push(at2(total, offset)); // the tip
    // Exit slip road: a bezier that returns BESIDE the corridor and
    // merges into the line right at the anchor — like a real pit
    // exit blending back onto the track. Amended 035: the old 1.3x
    // lateral bulge poked toward neighbor sections once the lane
    // grew longer (Melbourne grazed at 0.033); a tight 1.05 swoop
    // keeps the long lane clear of the racing ribbon.
    const BACK_STEPS = 9;
    const A = at2(total, offset);
    const C = at2(total * 0.5, offset * 1.05);
    for (let i = 1; i <= BACK_STEPS; i++) {
      const t = i / BACK_STEPS;
      const mt = 1 - t;
      const bx = mt * mt * A.x + 2 * mt * t * C.x + t * t * p0.x;
      const by = mt * mt * A.y + 2 * mt * t * C.y + t * t * p0.y;
      pts.push({ x: bx, y: by });
    }

    // The 10 team boxes along the corridor's middle stretch.
    const boxes = Array.from({ length: 10 }, (_, i) => {
      const t = 0.14 + (i / 9) * 0.72; // keep clear of ramp and tip
      const s = rampEnd + t * (tip - rampEnd);
      return { teamIndex: i, t, point: at2(s, offset) };
    });
    return { path: pts, boxes };
  };

  // Self-fit (spec 035): pitSide is BINDING — candidates are only
  // ever built on the DECLARED side, progressively smaller; the
  // first that clears the racing ribbon wins. If none clears, the
  // roomiest DECLARED-side candidate is kept: better a small pocket
  // on the real side than a perfect one on the wrong side (the old
  // "try the other side" fallback painted four lanes — Melbourne,
  // Yeda, Montreal, Yas Marina — wherever they happened to fit).
  const candidates: { lane: PitLane; clearance: number }[] = [];
  for (const scale of PIT_SCALES) {
    const lane = build(side, scale);
    const clearance = pitClearance(path, lane);
    if (clearance >= PIT_CLEAR_MIN) return lane;
    candidates.push({ lane, clearance });
  }
  candidates.sort((a, b) => b.clearance - a.clearance);
  return candidates[0].lane;
}

export function generateTrack(seed: number): Track {
  const profile = TRACK_PROFILES[seed % TRACK_PROFILES.length];
  const layout = REAL_LAYOUTS[seed % REAL_LAYOUTS.length];
  const reality = TRACK_REALITY[seed % TRACK_REALITY.length];

  const path = buildPublishedPath(layout, reality.sfFrac);
  const pitLane = buildPitLane(path, reality.pitSide);

  // Personality numbers from the profile (real-ish values).
  // overtakeDifficulty is derived from corneriness:
  //   clamp(0.25 + corneriness * 0.65, 0.2, 0.9)
  const clamp = (v: number, lo: number, hi: number): number =>
    Math.min(hi, Math.max(lo, v));
  const round2 = (v: number): number => Math.round(v * 100) / 100;

  return {
    // Stable id by name (spec 010): reordering the calendar no longer
    // changes what a saved id points to.
    id: `gp-${profile.slug}`,
    name: profile.name,
    totalLaps: profile.laps,
    path,
    pitLane,
    overtakeDifficulty: round2(clamp(0.25 + profile.corneriness * 0.65, 0.2, 0.9)),
    tyreDegradationFactor: round2(profile.deg),
    pitLaneTimeLoss: profile.pit,
  };
}

// The 20 season tracks (stable ids: the career calendar survives).
export const ALL_TRACKS: Track[] = Array.from({ length: TRACK_PROFILES.length }, (_, seed) =>
  generateTrack(seed)
);

export function getTrackById(id: string): Track | undefined {
  return ALL_TRACKS.find((t) => t.id === id);
}
