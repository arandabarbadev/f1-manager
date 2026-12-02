import './race-screen.css';
import { RaceCarState, RaceState, TyreCompound, Weather, WeekendEvent } from './types';
import type { RaceEvent } from './types';
import { eventLabel, eventOrderFor, eventPrizeFactor, standingsForEvent } from './weekend';
import {
  getFinalClassification,
  isRaceFinished,
  queuePitCommand,
  resetPitCommands,
  simulationTick,
} from './simulation';
import { prizeForPosition } from './prize-table';
import { DIFFICULTY_PRESETS } from './difficulty';
import { getOrCreateCareer, saveCareer } from './career';
import { getTrackById } from './tracks-generator';
import { onThemeChange, themeButtonLabel, toggleTheme } from './theme';
import { computeRaceFinance } from './finance';
import { scheduleCloudSync } from './cloud';
import { showGuideOnce } from './guide';
import { buildTrackSampler, Point, TrackSampler } from './track-path';
import { lateralTarget, stepLateral } from './racing-line';
import { createNoticeHub } from './notices';
import { assignDriverCodes } from './driver-codes';
import { setStartCompound } from './race-builder';
import { buildPaceChart, PaceSeries } from './pace-chart';

// ============================================================
// RACE SCREEN (Phase 2)
// Canvas renderer + HUD, fully decoupled from the engine:
// - simulationTick runs on its own setInterval (TICK_MS).
// - requestAnimationFrame only READS RaceState and draws.
// - Player pit stops go through queuePitCommand, so they are
//   applied at the start of the next simulation tick.
// ============================================================

// One simulation tick every TICK_MS real milliseconds. Each tick advances
// simTimeMultiplier simulated seconds, so at 1x the race runs 5x faster
// than real time (a ~4500s race takes ~15 real minutes). Purely a
// game-feel constant: lower = smoother and slower.
const TICK_MS = 200;

// The canvas redraws every frame; the DOM HUD refreshes at this rate.
const HUD_INTERVAL_MS = 200;

// Spec 027: the system's reduced-motion preference, read live (never
// cached at load) so changing it mid-game is honored. Only decorative
// movement is affected — the race itself is game content.
const reducedMotionQuery: MediaQueryList | null =
  typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
const reducedMotion = (): boolean => reducedMotionQuery?.matches ?? false;

const COMPOUND_LABEL: Record<TyreCompound, string> = {
  soft: 'S',
  medium: 'M',
  hard: 'H',
  inter: 'I',
  wet: 'W',
};

// Full names for the pit buttons' tooltips (spec 018: intermedios).
const COMPOUND_TITLE: Record<TyreCompound, string> = {
  soft: 'Blando',
  medium: 'Medio',
  hard: 'Duro',
  inter: 'Intermedios (lluvia ligera)',
  wet: 'Lluvia (diluvio)',
};

const WEATHER_LABEL: Record<Weather, string> = {
  dry: 'Seco',
  lightRain: 'Lluvia ligera',
  heavyRain: 'Lluvia fuerte',
};

interface StandingRow {
  root: HTMLLIElement;
  pos: HTMLElement;
  gap: HTMLElement;
  delta: HTMLElement;
  tyre: HTMLElement;
  wearFill: HTMLElement;
  pitflag: HTMLElement;
}

interface PitBox {
  carDriverId: string;
  status: HTMLElement;
  buttons: HTMLButtonElement[];
  // Spec 015: current-rubber line (compound chip + wear bar + %).
  tyre: HTMLElement;
  wearFill: HTMLElement;
  pct: HTMLElement;
  // Spec 019: the car's race position, left of the rubber.
  pos: HTMLElement;
}

export function createRaceScreen(
  container: HTMLElement,
  buildInitialState: () => RaceState,
  onExit?: () => void,
  onSeasonEnd?: () => void,
  event: WeekendEvent = 'race',
  onContinueToNext?: () => void
): void {
  container.innerHTML = '';

  const root = document.createElement('div');
  root.className = 'race-screen';
  root.innerHTML = `
    <header class="race-header">
      <div class="race-info">
        <span class="race-name"></span>
        <span class="race-lap"></span>
        <span class="race-weather"></span>
        <span class="race-clock"></span>
      </div>
      <div class="race-controls">
        <button type="button" class="btn exit-btn">Mi Equipo</button>
        <button type="button" class="btn restart-btn">Nueva carrera</button>
        <div class="speed-group">
          <button type="button" class="btn pause-btn"></button>
          <button type="button" class="btn speed-btn" data-speed="1">1x</button>
          <button type="button" class="btn speed-btn" data-speed="5">5x</button>
          <button type="button" class="btn speed-btn" data-speed="10">10x</button>
          <button type="button" class="btn speed-btn" data-speed="20">20x</button>
        </div>
        <button type="button" class="btn theme-btn"></button>
      </div>
    </header>
    <div class="race-body">
      <div class="track-wrap">
        <canvas class="track-canvas"></canvas>
        <div class="zoom-group" role="group" aria-label="Zoom de la carrera">
          <button type="button" class="btn zoom-btn zoom-in" aria-label="Acercar">+</button>
          <button type="button" class="btn zoom-btn zoom-out" aria-label="Alejar">−</button>
          <button type="button" class="btn zoom-btn zoom-fit" aria-label="Ver el circuito entero">⤢</button>
        </div>
        <div class="start-lights hidden">
          <div class="lights-row">
            <span class="light"></span><span class="light"></span><span class="light"></span><span class="light"></span><span class="light"></span>
          </div>
          <div class="lights-label">Formación</div>
        </div>
        <div class="flag-indicator hidden"></div>
      </div>
      <aside class="hud">
        <div class="pit-panel"></div>
        <h2 class="hud-title">Clasificación</h2>
        <div class="fastest-lap hidden"></div>
        <ol class="standings"></ol>
        <h2 class="hud-title">Dirección de carrera</h2>
        <ul class="feed-list"></ul>
      </aside>
    </div>
    <!-- Spec 024: the overlays hang from the screen root, NOT from
         .track-wrap (38vh tall on phones) — the results panel must
         cover and center on the WHOLE screen so its actions stay
         tappable in portrait. -->
    <div class="gp-intro hidden">
      <div class="gp-intro-card">
        <h3 class="gp-intro-name"></h3>
        <div class="gp-intro-laps"></div>
        <canvas class="gp-intro-map" width="240" height="150"></canvas>
        <div class="gp-intro-hint">Toca para empezar</div>
      </div>
    </div>
    <!-- Spec 025: the start-tyre choice sits between the GP
         presentation and the lights (race/sprint only) — one row per
         player car, S/M/H rings, preselected by the builder's draw. -->
    <div class="tyre-pick hidden">
      <div class="tyre-pick-card">
        <h3 class="tp-title">Goma de salida</h3>
        <div class="tp-rows"></div>
        <button type="button" class="btn primary tp-go">Salida</button>
      </div>
    </div>
    <div class="results-overlay hidden">
      <div class="results-panel">
        <h2 class="results-title">Carrera terminada</h2>
        <div class="podium"></div>
        <div class="my-results"></div>
        <div class="results-fl hidden"></div>
        <button type="button" class="btn chart-toggle hidden">Ver ritmo por vuelta</button>
        <div class="pace-chart hidden"></div>
        <div class="results-list"></div>
        <div class="finance-list"></div>
        <div class="results-total"></div>
        <div class="results-actions">
          <button type="button" class="btn primary overlay-continue-btn hidden">Continuar</button>
          <button type="button" class="btn primary overlay-season-btn hidden">Ver resumen de temporada</button>
          <button type="button" class="btn overlay-exit-btn">Mi Equipo</button>
        </div>
      </div>
    </div>
  `;
  container.appendChild(root);

  const canvas = root.querySelector<HTMLCanvasElement>('.track-canvas')!;
  const ctx = canvas.getContext('2d')!;
  // Spec 034: the track is vector geometry (Path2D in world coords)
  // stroked every frame — a bitmap would blur under the zoom camera
  // while the cars stayed crisp.
  const overlayEl = root.querySelector<HTMLElement>('.results-overlay')!;
  const resultsListEl = root.querySelector<HTMLElement>('.results-list')!;
  const financeListEl = root.querySelector<HTMLElement>('.finance-list')!;
  const resultsTotalEl = root.querySelector<HTMLElement>('.results-total')!;
  const flagEl = root.querySelector<HTMLElement>('.flag-indicator')!;
  const nameEl = root.querySelector<HTMLElement>('.race-name')!;
  const lapEl = root.querySelector<HTMLElement>('.race-lap')!;
  const weatherEl = root.querySelector<HTMLElement>('.race-weather')!;
  const clockEl = root.querySelector<HTMLElement>('.race-clock')!;
  const pauseBtn = root.querySelector<HTMLButtonElement>('.pause-btn')!;
  const speedBtns = [...root.querySelectorAll<HTMLButtonElement>('.speed-btn')];
  const restartBtn = root.querySelector<HTMLButtonElement>('.restart-btn')!;
  const pitPanel = root.querySelector<HTMLElement>('.pit-panel')!;
  const standingsEl = root.querySelector<HTMLOListElement>('.standings')!;
  // Spec 012: start-light gantry and the race-control feed.
  const lightsEl = root.querySelector<HTMLElement>('.start-lights')!;
  const lightEls = [...root.querySelectorAll<HTMLElement>('.start-lights .light')];
  const lightsLabelEl = root.querySelector<HTMLElement>('.lights-label')!;
  // Spec 022: GP presentation card + broadcast podium blocks.
  const introEl = root.querySelector<HTMLElement>('.gp-intro')!;
  const introNameEl = introEl.querySelector<HTMLElement>('.gp-intro-name')!;
  const introLapsEl = introEl.querySelector<HTMLElement>('.gp-intro-laps')!;
  const introMapEl = introEl.querySelector<HTMLCanvasElement>('.gp-intro-map')!;
  // Spec 025: start-tyre choice card (one row per player car).
  const pickEl = root.querySelector<HTMLElement>('.tyre-pick')!;
  const pickRowsEl = pickEl.querySelector<HTMLElement>('.tp-rows')!;
  const pickGoBtn = pickEl.querySelector<HTMLButtonElement>('.tp-go')!;
  const podiumEl = root.querySelector<HTMLElement>('.podium')!;
  const myResultsEl = root.querySelector<HTMLElement>('.my-results')!;
  const resultsFlEl = root.querySelector<HTMLElement>('.results-fl')!;
  // Spec 028: on-demand pace chart (race/sprint only).
  const chartToggleBtn = root.querySelector<HTMLButtonElement>('.chart-toggle')!;
  const paceChartEl = root.querySelector<HTMLElement>('.pace-chart')!;
  chartToggleBtn.addEventListener('click', () => {
    if (paceChartEl.classList.contains('hidden')) {
      const series = seriesForPaceChart();
      const legend = series
        .map(
          (s, i) =>
            `<span class="pc-legend-item"><span class="sample${i === 1 ? ' dashed' : ''}"></span>` +
            `${s.code}${s.dnf ? ' (abandona)' : ''}</span>`
        )
        .join('');
      paceChartEl.innerHTML = `<div class="pc-legend">${legend}</div>` + buildPaceChart(series);
      paceChartEl.classList.remove('hidden');
      chartToggleBtn.textContent = 'Ocultar ritmo';
    } else {
      paceChartEl.classList.add('hidden');
      paceChartEl.innerHTML = '';
      chartToggleBtn.textContent = 'Ver ritmo por vuelta';
    }
  });
  const fastestLapEl = root.querySelector<HTMLElement>('.fastest-lap')!;
  introEl.addEventListener('click', endIntro);
  pickGoBtn.addEventListener('click', endPick);
  const feedListEl = root.querySelector<HTMLUListElement>('.feed-list')!;
  const exitBtn = root.querySelector<HTMLButtonElement>('.exit-btn')!;
  if (onExit) exitBtn.addEventListener('click', onExit);
  else exitBtn.remove();
  const overlayExitBtn = root.querySelector<HTMLButtonElement>('.overlay-exit-btn')!;
  if (onExit) overlayExitBtn.addEventListener('click', onExit);
  else overlayExitBtn.remove();
  const overlaySeasonBtn = root.querySelector<HTMLButtonElement>('.overlay-season-btn')!;
  if (onSeasonEnd) overlaySeasonBtn.addEventListener('click', onSeasonEnd);
  else overlaySeasonBtn.remove();
  // Spec 011: after quali/sprints the overlay offers the next act.
  const overlayContinueBtn = root.querySelector<HTMLButtonElement>('.overlay-continue-btn')!;
  if (onContinueToNext) overlayContinueBtn.addEventListener('click', onContinueToNext);
  else overlayContinueBtn.remove();
  const resultsTitleEl = root.querySelector<HTMLElement>('.results-title')!;
  const themeBtn = root.querySelector<HTMLButtonElement>('.theme-btn')!;
  themeBtn.textContent = themeButtonLabel();
  themeBtn.addEventListener('click', () => {
    toggleTheme();
  });
  // The vector track reads theme colors at stroke time (per frame,
  // from the cached palette): a theme flip just drops the cache.
  onThemeChange(() => {
    themeBtn.textContent = themeButtonLabel();
    trackPalette = null; // fix 6: rebuilt lazily on the next paint
  });

  // ---- Spec 034: zoom gestures + controls (FR-007..010) ----
  // Pinch (two pointers, mobile-first), drag (one pointer) and wheel
  // (desktop), all ABOUT the fingers/cursor; +/−/«ver todo» buttons
  // for everyone. The canvas owns its gestures (touch-action: none in
  // the CSS) — the tower and the controls outside it keep theirs.
  const zoomInBtn = root.querySelector<HTMLButtonElement>('.zoom-in')!;
  const zoomOutBtn = root.querySelector<HTMLButtonElement>('.zoom-out')!;
  const zoomFitBtn = root.querySelector<HTMLButtonElement>('.zoom-fit')!;
  const canvasPoint = (e: PointerEvent | WheelEvent): { x: number; y: number } => {
    const rect = canvas.getBoundingClientRect();
    const dpr = canvas.width / Math.max(1e-6, rect.width);
    return { x: (e.clientX - rect.left) * dpr, y: (e.clientY - rect.top) * dpr };
  };
  zoomInBtn.addEventListener('click', () => zoomAt(canvas.width / 2, canvas.height / 2, 1.5));
  zoomOutBtn.addEventListener('click', () => zoomAt(canvas.width / 2, canvas.height / 2, 1 / 1.5));
  zoomFitBtn.addEventListener('click', () => {
    // Direct jump, no transition: calm by default (reduced motion too).
    cam = { scale: 1, cx: 0.5, cy: 0.5 };
  });

  const activePointers = new Map<number, { x: number; y: number }>();
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      canvas.setPointerCapture(e.pointerId);
      activePointers.set(e.pointerId, canvasPoint(e));
    }
  );
  canvas.addEventListener('pointermove', (e) => {
    if (!activePointers.has(e.pointerId)) return;
    const cur = canvasPoint(e);
    if (activePointers.size === 1) {
      // Drag to pan (FR-008).
      const prev = activePointers.get(e.pointerId)!;
      activePointers.set(e.pointerId, cur);
      const k = cam.scale * view.s;
      cam.cx -= (cur.x - prev.x) / k;
      cam.cy -= (cur.y - prev.y) / k;
      clampCam();
      return;
    }
    if (activePointers.size === 2) {
      // Pinch: zoom about the fingers' midpoint, then follow its drag.
      const ids = [...activePointers.keys()];
      const otherId = e.pointerId === ids[0] ? ids[1] : ids[0];
      const prevSelf = activePointers.get(e.pointerId)!;
      const prevOther = activePointers.get(otherId)!;
      activePointers.set(e.pointerId, cur);
      const prevMid = { x: (prevSelf.x + prevOther.x) / 2, y: (prevSelf.y + prevOther.y) / 2 };
      const prevDist = Math.max(1e-6, Math.hypot(prevSelf.x - prevOther.x, prevSelf.y - prevOther.y));
      const mid = { x: (cur.x + prevOther.x) / 2, y: (cur.y + prevOther.y) / 2 };
      const dist = Math.max(1e-6, Math.hypot(cur.x - prevOther.x, cur.y - prevOther.y));
      zoomAt(mid.x, mid.y, dist / prevDist);
      const k = cam.scale * view.s;
      cam.cx -= (mid.x - prevMid.x) / k;
      cam.cy -= (mid.y - prevMid.y) / k;
      clampCam();
    }
  });
  const endPointer = (e: PointerEvent): void => {
    activePointers.delete(e.pointerId);
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault(); // the page never scrolls from the canvas
      const p = canvasPoint(e);
      zoomAt(p.x, p.y, Math.pow(1.0015, -e.deltaY));
    },
    { passive: false }
  );

  // Spec 017: generic notice hub, floating over the track. The race
  // uses it for mechanical retirements; the component itself is
  // screen-agnostic (see notices.ts).
  const notices = createNoticeHub(root.querySelector<HTMLElement>('.track-wrap')!);

  // Mutable screen state (rebuilt on restart). setup() builds the pit
  // geometry and paths for the first render (and on every restart);
  // calling buildPitGeom here would hit its own TDZ (declared below).
  let state = buildInitialState();
  let sampler: TrackSampler = buildTrackSampler(state.track.path);
  // Phase 7 smooth motion: prevLapProgress/prevLap of each car from the
  // PREVIOUS tick, kept here in the render layer only — the engine's
  // RaceCarState stays untouched. The rendered position interpolates
  // between prev and current with alpha = timeSinceLastTick / tickMs.
  const shadow = new Map<string, { lap: number; progress: number; pitTimer: number }>();
  let lastTickAt = performance.now();
  let clockSec = 0;
  let finished = false;
  let prizeAwarded = false; // prize money is added exactly once per race
  // Spec 018: last weather seen by the tick loop — a change triggers
  // the rain notice (the rain must announce itself).
  let lastWeather: Weather = 'dry';

  // Race event feedback (Phase 7): brief highlights + floating texts,
  // driven ONLY by the engine's per-tick raceEvents list.
  const highlightUntil = new Map<string, number>();
  // Spec 012: incident flashes last longer and draw in red.
  const incidentUntil = new Map<string, number>();
  interface FloatingText {
    text: string;
    driverId: string;
    bornAt: number;
    color?: string;
  }
  let floatingTexts: FloatingText[] = [];

  // Spec 012: lateral position across the road (render-only state,
  // see racing-line.ts). gridPos is captured per race so the start
  // alternates sides stably; DNF ghosts freeze their last lateral.
  const lateralByCar = new Map<string, number>();
  const gridByCar = new Map<string, number>();
  let lastLateralStepAt = 0;

  // Spec 012: start-light phase. While active the simulation does
  // not tick and the clock does not advance (the formation is not
  // race time).
  interface LightsPhase {
    active: boolean;
    lit: number;
    nextAt: number;
    outAt: number;
    hideTimer: number;
  }
  let lights: LightsPhase = { active: false, lit: 0, nextAt: 0, outAt: 0, hideTimer: 0 };

  // Spec 022: Grand Prix presentation card, BEFORE the lights. While
  // active the race has not started: no ticks, no clock, no lights
  // (same freeze the formation lights already use).
  interface IntroPhase {
    active: boolean;
    until: number;
    guided: boolean;
  }
  let intro: IntroPhase = { active: false, until: 0, guided: false };

  // Spec 025: while the start-tyre card is open the race has not
  // started either — same freeze as intro/lights (clock stays at 0).
  let pickActive = false;

  // Spec 026: screen wake lock — while the race runs the phone must
  // not sleep; released on pause/finish/hide/teardown. Silent when the
  // browser does not support it (the game plays exactly the same).
  let wakeLockSentinel: WakeLockSentinel | null = null;
  // Spec 026: paused by hiding the app (not by the player) — only that
  // case explains itself with a notice when the player comes back.
  let autoPaused = false;

  async function acquireWakeLock(): Promise<void> {
    try {
      if (!('wakeLock' in navigator)) return;
      if (document.visibilityState !== 'visible') return;
      if (state.isPaused || finished || wakeLockSentinel) return;
      const sentinel = await navigator.wakeLock.request('screen');
      wakeLockSentinel = sentinel;
      sentinel.addEventListener('release', () => {
        if (wakeLockSentinel === sentinel) wakeLockSentinel = null;
      });
    } catch {
      // Denied or unavailable: nothing breaks, nothing is announced.
    }
  }

  function releaseWakeLock(): void {
    const sentinel = wakeLockSentinel;
    wakeLockSentinel = null;
    try {
      void sentinel?.release();
    } catch {
      // already released by the system: fine
    }
  }

  // Spec 012: race-control feed — last events, newest first, capped.
  function addFeed(text: string, kind: 'incident' | 'overtake' | 'pit'): void {
    const li = document.createElement('li');
    li.className = 'feed-item ' + kind;
    li.textContent = text;
    feedListEl.prepend(li);
    while (feedListEl.children.length > 8) feedListEl.lastChild!.remove();
  }

  const lapLabel = (): string =>
    `V${Math.min(
      Math.max(...state.cars.map((c) => c.currentLap)) + 1,
      state.track.totalLaps
    )}`;

  const INCIDENT_TEXT: Record<string, string> = {
    spin: '¡Trompo!',
    crash: '¡Accidente!',
    mechanical: '¡Avería!',
  };
  const INCIDENT_COLOR: Record<string, string> = {
    spin: '#ffb020',
    crash: '#ff5a3c',
    mechanical: '#aab4c0',
  };

  function consumeRaceEvents(events: RaceEvent[]): void {
    const now = performance.now();
    for (const ev of events) {
      if (ev.type === 'overtake') {
        highlightUntil.set(ev.carDriverId, now + 900);
        const car = state.cars.find((c) => c.driverId === ev.carDriverId);
        if (car?.isPlayerControlled && ev.newPosition !== undefined) {
          floatingTexts.push({
            text: `¡Adelantamiento! P${ev.newPosition}`,
            driverId: ev.carDriverId,
            bornAt: now,
          });
          addFeed(
            `${driverById(ev.carDriverId).name} adelanta → P${ev.newPosition}`,
            'overtake'
          );
        }
      } else if (ev.type === 'pitEntry') {
        highlightUntil.set(ev.carDriverId, now + 900);
        const car = state.cars.find((c) => c.driverId === ev.carDriverId);
        if (car?.isPlayerControlled) {
          floatingTexts.push({ text: '¡A boxes!', driverId: ev.carDriverId, bornAt: now });
        }
        addFeed(`${driverById(ev.carDriverId).name} entra a boxes`, 'pit');
      } else if (ev.type === 'fastestLap') {
        // Spec 023: a new fastest lap announces itself, like the
        // weather does — code + time, broadcast style.
        const fl = state.fastestLap;
        if (fl) {
          const name = driverById(ev.carDriverId).name;
          notices.notify({
            kind: 'info',
            title: 'Vuelta rápida',
            body: `${name} · ${formatLapTime(fl.lapTimeSec)}`,
          });
          addFeed(
            `Vuelta rápida: ${towerCodes.get(ev.carDriverId) ?? name} ${formatLapTime(fl.lapTimeSec)}`,
            'overtake'
          );
        }
      } else if (ev.type === 'incident' && ev.incidentKind) {
        // Spec 012: visible for EVERY car, not just the player's.
        const car = state.cars.find((c) => c.driverId === ev.carDriverId);
        incidentUntil.set(ev.carDriverId, now + 1400);
        const label = INCIDENT_TEXT[ev.incidentKind];
        floatingTexts.push({
          text: `${label} P${car?.position ?? '?'}`,
          driverId: ev.carDriverId,
          bornAt: now,
          color: INCIDENT_COLOR[ev.incidentKind],
        });
        addFeed(
          `${lapLabel()} · ${label} ${driverById(ev.carDriverId).name} (P${car?.position ?? '?'})`,
          'incident'
        );
        // Spec 017: a retirement by FAILURE gets the notice card —
        // spins and crashes already read loud enough on their own.
        if (ev.incidentKind === 'mechanical') {
          notices.notify({
            kind: 'alert',
            title: 'Retirada por avería',
            body: `${driverById(ev.carDriverId).name} · P${car?.position ?? '?'}`,
          });
        }
      }
    }
    if (floatingTexts.length > 6) floatingTexts = floatingTexts.slice(-6);
  }
  let pendingPit = new Set<string>();
  const rows = new Map<string, StandingRow>();
  const pitBoxes: PitBox[] = [];
  // Spec 022: where each driver STARTED — the live tower's gained/lost
  // places are measured against this grid order.
  const gridStartPos = new Map<string, number>();
  // Spec 020/023: the grid's broadcast codes, shared by the tower, the
  // podium and the fastest-lap line (recomputed per race).
  let towerCodes = new Map<string, string>();

  const teamById = (id: string) => state.teams.find((t) => t.id === id)!;
  const driverById = (id: string) => state.drivers.find((d) => d.id === id)!;

  function snapshotShadow(): void {
    for (const car of state.cars) {
      shadow.set(car.driverId, {
        lap: car.currentLap,
        progress: car.lapProgress,
        pitTimer: car.pitTimerSec,
      });
    }
  }

  // Full (re)build: used on first load and on "Nueva carrera".
  function setup(): void {
    resetPitCommands(); // no pit orders survive between races
    state = buildInitialState();
    state.simTimeMultiplier = 1; // start slow, the player speeds up at will
    sampler = buildTrackSampler(state.track.path);
    buildPitGeom();
    shadow.clear();
    snapshotShadow();
    pendingPit = new Set<string>();
    clockSec = 0;
    finished = false;
    lastWeather = state.weather;
    lastTickAt = performance.now();
    overlayEl.classList.add('hidden');
    overlaySeasonBtn.classList.add('hidden');
    overlayContinueBtn.classList.add('hidden');
    prizeAwarded = false;
    // Spec 025: the tyre card starts closed on every (re)build.
    pickActive = false;
    pickEl.classList.add('hidden');
    // Spec 026: a rebuild starts with the phone back to normal.
    autoPaused = false;
    releaseWakeLock();
    // Spec 028: the chart belongs to the race that just ended.
    chartToggleBtn.classList.add('hidden');
    paceChartEl.classList.add('hidden');
    paceChartEl.innerHTML = '';
    // Spec 012: fresh lateral state and grid sides for this race.
    lateralByCar.clear();
    gridByCar.clear();
    state.cars.forEach((car, i) => {
      lateralByCar.set(car.driverId, 0);
      gridByCar.set(car.driverId, i + 1); // cars array is grid order
    });
    lastLateralStepAt = 0;
    // Spec 022: the GP presentation opens the show; the lights (and
    // the race behind them) start when it ends.
    // Spec 027: with reduced motion the timed card is skipped —
    // straight to the tyre card (or the lights in quali); the GP name
    // and lap count still live in the header.
    if (reducedMotion()) afterIntro();
    else startIntro();
    buildStandings();
    buildPitPanel();
    updateControls();
    updateHeader();
    updateHud();
    resize();
  }

  // ---- Track drawing (vector, stroked under the camera) ----
  // (Finish-review fix 5: the offscreen bitmap layer and the fit
  // offsets ox/oy are gone — the track is Path2D geometry.)

  let view = { s: 1 };
  // The circuit's world bounds, recomputed in computeView: the
  // camera's pan leash (fix 2) clamps against the real content.
  let worldBounds = { minX: 0, maxX: 1, minY: 0, maxY: 1 };
  // Road width in px at fit scale, set while building the paths: the
  // lateral offset is a fraction of it.
  let roadWidthPx = 40;

  // Spec 012: unit tangent of the track at lap fraction t.
  function tangentAt(t: number): Point {
    const a = sampler.pointAt(t - 0.002);
    const b = sampler.pointAt(t + 0.002);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: dx / len, y: dy / len };
  }

  // Spec 012: normalized signed curvature ahead of t, in [-1, 1].
  // Positive = the inside of the corner is on the positive-normal
  // side (cross of the two tangents > 0, sin ~20° counts as "full").
  function curvatureAt(t: number): number {
    const t1 = tangentAt(t);
    const t2 = tangentAt(t + 0.01);
    const cross = t1.x * t2.y - t1.y * t2.x;
    return Math.max(-1, Math.min(1, cross / 0.35));
  }

  // Spec 012: eased lateral targets, stepped once per frame.
  function updateLaterals(now: number): void {
    const dt = lastLateralStepAt > 0 ? Math.min(0.1, (now - lastLateralStepAt) / 1000) : 0;
    lastLateralStepAt = now;
    const input = {
      cars: state.cars.map((car) => ({
        driverId: car.driverId,
        gridPos: gridByCar.get(car.driverId) ?? 1,
        totalProgress: car.currentLap + car.lapProgress,
        lateral: lateralByCar.get(car.driverId) ?? 0,
      })),
      curvatureAt,
      clockSec,
      yellow: state.flag === 'yellow',
    };
    for (const entry of input.cars) {
      const car = state.cars.find((c) => c.driverId === entry.driverId)!;
      if (car.status === 'dnf') continue; // ghost: frozen where it died
      const target = lateralTarget(entry, input);
      lateralByCar.set(entry.driverId, stepLateral(entry.lateral, target, dt));
    }
  }

  // Spec 012/014: screen point of a car, offset laterally from the
  // centerline by its lateral (up to ±42% of the road width).
  function carScreenPoint(car: RaceCarState, alpha: number): Point {
    // Spec 034: a pitting car rides the pit pocket (FR-004) — the
    // engine froze its lapProgress at the line, the render walks the
    // lane instead (research R4, mapping in data-model §4).
    if (car.status === 'inPit') return pitScreenPoint(car, alpha);
    const sh = shadow.get(car.driverId) ?? { lap: car.currentLap, progress: car.lapProgress, pitTimer: 0 };
    const prevTotal = sh.lap + sh.progress;
    const currTotal = car.currentLap + car.lapProgress;
    const total = prevTotal + (currTotal - prevTotal) * alpha;
    const base = camPx(sampler.pointAt(total));
    const tan = tangentAt(total);
    const off = (lateralByCar.get(car.driverId) ?? 0) * roadWidthPx * cam.scale * 0.42;
    return { x: base.x + -tan.y * off, y: base.y + tan.x * off };
  }

  // ---- Spec 034: the pit pocket as a drivable lane ----
  // The pocket is geometry DERIVED from the track (tracks-generator,
  // both ends on the S/F line). We precompute its arc lengths and
  // each team's box position ON that arc; a pitting car then walks
  // the arc: entry leg (0..20%), parked at its box (20..80% — the
  // engine's pitTimerSec standing still), exit leg (80..100%).
  // Pure render: lapProgress, laps and timings stay the engine's.

  let pitArc: { cum: number[]; total: number } = { cum: [0], total: 0 };
  let pitBoxByTeam = new Map<string, { frac: number; angle: number; point: Point }>();

  function buildPitGeom(): void {
    const lane = state.track.pitLane.path;
    const cum = [0];
    for (let i = 1; i <= lane.length; i++) {
      const a = lane[(i - 1) % lane.length];
      const b = lane[i % lane.length];
      cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
    }
    pitArc = { cum, total: cum[lane.length] };
    pitBoxByTeam = new Map();
    state.teams.forEach((team, teamIndex) => {
      const slot = state.track.pitLane.boxes[teamIndex % state.track.pitLane.boxes.length];
      // Exact projection of the slot point onto the lane polyline
      // (finish-review fix 3): the old nearest-VERTEX lookup snapped
      // to the closest sample, up to ~0.003 world off — a ~20px jump
      // at 4x exactly when the car parks. Project onto every segment
      // and take the true minimum.
      let bestFrac = 0;
      let bestD2 = Infinity;
      for (let i = 0; i < lane.length; i++) {
        const a = lane[i];
        const b = lane[(i + 1) % lane.length];
        const abx = b.x - a.x;
        const aby = b.y - a.y;
        const len2 = abx * abx + aby * aby || 1e-12;
        let u = ((slot.point.x - a.x) * abx + (slot.point.y - a.y) * aby) / len2;
        u = Math.max(0, Math.min(1, u));
        const qx = a.x + abx * u;
        const qy = a.y + aby * u;
        const d2 = (slot.point.x - qx) ** 2 + (slot.point.y - qy) ** 2;
        if (d2 < bestD2) {
          bestD2 = d2;
          bestFrac = (cum[i] + Math.sqrt(len2) * u) / Math.max(1e-9, pitArc.total);
        }
      }
      const at = pitLanePoint(bestFrac);
      const ahead = pitLanePoint(Math.min(1, bestFrac + 0.02));
      pitBoxByTeam.set(team.id, {
        frac: bestFrac,
        angle: Math.atan2(ahead.y - at.y, ahead.x - at.x),
        point: slot.point,
      });
    });
  }

  // World point at an arc fraction of the lane (0 = the S/F anchor).
  function pitLanePoint(frac: number): Point {
    const lane = state.track.pitLane.path;
    const target = ((frac % 1) + 1) % 1 * pitArc.total;
    const n = lane.length;
    for (let i = 1; i <= n; i++) {
      if (pitArc.cum[i] >= target || i === n) {
        const segLen = pitArc.cum[i] - pitArc.cum[i - 1] || 1;
        const u = (target - pitArc.cum[i - 1]) / segLen;
        const a = lane[(i - 1) % n];
        const b = lane[i % n];
        return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
      }
    }
    return lane[0];
  }

  function pitScreenPoint(car: RaceCarState, alpha: number): Point {
    const initial = car.pitLaneTimeOverrideSec ?? state.track.pitLaneTimeLoss;
    const sh = shadow.get(car.driverId) ?? { lap: 0, progress: 0, pitTimer: car.pitTimerSec };
    const prev = 1 - Math.min(initial, sh.pitTimer) / initial;
    const curr = 1 - Math.min(initial, car.pitTimerSec) / initial;
    const prog = Math.max(0, Math.min(1, prev + (curr - prev) * alpha));
    const box = pitBoxByTeam.get(car.teamId) ?? { frac: 0.5, angle: 0, point: state.track.pitLane.path[0] };
    const ease = (t: number): number => t * t * (3 - 2 * t);

    let world: Point;
    if (prog < 0.2) {
      // Entry: anchor -> box along the lane's arc.
      const f = ease(prog / 0.2) * box.frac;
      world = pitLanePoint(f);
    } else if (prog <= 0.8) {
      // Parked at the team box; two cars of the same team stop in
      // tandem rather than stacking on one point.
      world = box.point;
      const mates = state.cars.filter((c) => c.teamId === car.teamId && c.status === 'inPit');
      const k = mates.indexOf(car);
      if (k > 0) {
        world = {
          x: world.x + Math.cos(box.angle) * k * 0.012,
          y: world.y + Math.sin(box.angle) * k * 0.012,
        };
      }
    } else {
      // Exit: box -> end of the lane (which returns to the line).
      const u = ease((prog - 0.8) / 0.2);
      world = pitLanePoint(box.frac + (1 - box.frac) * u);
    }
    return camPx(world);
  }

  // Heading (radians) of a car on the pit lane at the same progress —
  // the direction it travels the arc (for the zoomed car body).
  function pitHeading(car: RaceCarState, alpha: number): number {
    const initial = car.pitLaneTimeOverrideSec ?? state.track.pitLaneTimeLoss;
    const sh = shadow.get(car.driverId) ?? { lap: 0, progress: 0, pitTimer: car.pitTimerSec };
    const prev = 1 - Math.min(initial, sh.pitTimer) / initial;
    const curr = 1 - Math.min(initial, car.pitTimerSec) / initial;
    const prog = Math.max(0, Math.min(1, prev + (curr - prev) * alpha));
    const box = pitBoxByTeam.get(car.teamId);
    const frac = prog < 0.2 ? (prog / 0.2) * (box?.frac ?? 0.5) : box && prog <= 0.8 ? box.frac : 1;
    const a = pitLanePoint(Math.max(0, frac - 0.01));
    const b = pitLanePoint(Math.min(1, frac + 0.01));
    return Math.atan2(b.y - a.y, b.x - a.x);
  }

  // Spec 012: F1 start lights — 5 red lights, one by one, then all
  // out after a random hold. While the phase is active the sim
  // interval does not tick (formation, not race time).
  function startLights(): void {
    if (lights.hideTimer) window.clearTimeout(lights.hideTimer);
    lights = { active: true, lit: 0, nextAt: performance.now() + 600, outAt: 0, hideTimer: 0 };
    lightsEl.classList.remove('hidden', 'out');
    lightsLabelEl.textContent = 'Formación';
    lightEls.forEach((el) => el.classList.remove('on'));
  }

  // ---- Spec 022: Grand Prix presentation ----
  // A card with the circuit name, lap count and silhouette right
  // before the lights — short and skippable; the race itself (clock,
  // ticks, lights) only starts when it is done.
  const INTRO_MS = 2600;

  function drawIntroMap(): void {
    const c = introMapEl.getContext('2d')!;
    c.clearRect(0, 0, introMapEl.width, introMapEl.height);
    const margin = 14;
    const sx = introMapEl.width - margin * 2;
    const sy = introMapEl.height - margin * 2;
    c.beginPath();
    state.track.path.forEach((p, i) => {
      const x = margin + p.x * sx;
      const y = margin + p.y * sy;
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    });
    c.closePath();
    c.lineWidth = 5;
    c.strokeStyle = 'rgba(0, 0, 0, 0.5)';
    c.stroke(); // halo, same language as the big track
    c.lineWidth = 2.5;
    c.strokeStyle = '#ffffff';
    c.stroke();
  }

  function startIntro(): void {
    intro = { active: true, until: performance.now() + INTRO_MS, guided: false };
    introNameEl.textContent = state.track.name;
    introLapsEl.textContent = `${state.track.totalLaps} vueltas`;
    drawIntroMap();
    introEl.classList.remove('hidden');
  }

  function endIntro(): void {
    if (!intro.active) return;
    intro.active = false;
    introEl.classList.add('hidden');
    afterIntro();
  }

  // Spec 025: race and sprint stop at the start-tyre card; quali goes
  // straight to the formation lights. Spec 027: also the entry point
  // when the GP presentation is skipped (reduced motion).
  function afterIntro(): void {
    if (event !== 'quali') {
      showPick();
      return;
    }
    startRacePhases();
  }

  // Lights + the first-time guide, always AFTER any overlay of the
  // opening sequence (presentation, tyre card) is closed.
  function startRacePhases(): void {
    startLights();
    if (!intro.guided) {
      intro.guided = true;
      showGuideOnce(
        'race',
        'Carrera y boxes en 4 ideas',
        [
          'La carrera corre sola: pausa y velocidades (1x-20x) arriba.',
          'Tus paradas se ordenan en "Mis boxes": la goma que llevas está al lado de los botones.',
          'La tabla muestra el hueco de los 20; la goma y su desgaste, solo de tus pilotos.',
          'Cada círculo lleva su dorsal pintado dentro: identifícalos sin depender de los colores.',
          'Si cambia el tiempo salta un aviso: I (intermedios) para lluvia ligera, W para la fuerte.',
        ]
      );
    }
  }

  // ---- Spec 025: start-tyre choice (race/sprint) ----

  function showPick(): void {
    pickActive = true;
    const codes = assignDriverCodes(state.drivers);
    pickRowsEl.innerHTML = '';
    for (const car of state.cars.filter((c) => c.isPlayerControlled)) {
      const driver = state.drivers.find((d) => d.id === car.driverId);
      if (!driver) continue;
      const row = document.createElement('div');
      row.className = 'tp-row';
      row.dataset.driverId = car.driverId;
      row.innerHTML = `
        <span class="tp-pos"></span>
        <span class="tp-driver"><strong></strong><em></em></span>
        <div class="tp-group"></div>`;
      row.querySelector<HTMLElement>('.tp-pos')!.textContent = `P${car.position}`;
      row.querySelector<HTMLElement>('.tp-driver strong')!.textContent =
        codes.get(driver.id) ?? '';
      row.querySelector<HTMLElement>('.tp-driver em')!.textContent = driver.name;
      const group = row.querySelector<HTMLElement>('.tp-group')!;
      for (const compound of ['soft', 'medium', 'hard'] as TyreCompound[]) {
        const btn = document.createElement('button');
        btn.type = 'button';
        // The builder's draw arrives preselected: untouched = one step.
        btn.className = 'tp-btn' + (car.tyre.compound === compound ? ' active' : '');
        btn.dataset.compound = compound;
        btn.innerHTML = `<span class="tyre-ico ${compound}">${COMPOUND_LABEL[compound]}</span>`;
        btn.addEventListener('click', () => {
          group.querySelectorAll('.tp-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
        });
        group.appendChild(btn);
      }
      pickRowsEl.appendChild(row);
    }
    pickEl.classList.remove('hidden');
  }

  function endPick(): void {
    if (!pickActive) return;
    pickActive = false;
    pickEl.classList.add('hidden');
    // The marked ring is the tyre that car starts on (fresh rubber).
    for (const btn of pickRowsEl.querySelectorAll<HTMLButtonElement>('.tp-btn.active')) {
      const row = btn.closest<HTMLElement>('.tp-row')!;
      setStartCompound(state, row.dataset.driverId!, btn.dataset.compound as TyreCompound);
    }
    updateHud(); // the tower shows the chosen tyres from second one
    startRacePhases();
  }

  function advanceLights(now: number): void {
    if (!lights.active) return;
    if (lights.lit < lightEls.length) {
      if (now >= lights.nextAt) {
        lightEls[lights.lit].classList.add('on');
        lights.lit++;
        lights.nextAt = now + 650;
        if (lights.lit === lightEls.length) {
          lights.outAt = now + 650 + 400 + Math.random() * 800;
        }
      }
    } else if (lights.outAt > 0 && now >= lights.outAt) {
      lights.active = false;
      lightsEl.classList.add('out');
      lightsLabelEl.textContent = '¡Luces fuera!';
      lights.hideTimer = window.setTimeout(() => lightsEl.classList.add('hidden'), 900);
      void acquireWakeLock(); // Spec 026: the race is on — keep the screen awake
    }
  }

  // (The old fit-only toPx transform is gone: camPx IS the fit
  // transform at the default camera — same mapping, one function.)

  // ---- Spec 034: the race camera (FR-007..010) ----
  // scale 1 + the circuit's center IS today's fit view, so the
  // default look does not change by one pixel. Zoom/pinch move scale
  // and the center; pan is leashed so the circuit never leaves the
  // view: the window's edge may only reach the circuit's edge
  // (finish-review fix 2 — per-axis content-edge clamp computed from
  // the real track bounds, not a fixed world constant).
  let cam = { scale: 1, cx: 0.5, cy: 0.5 };
  const CAM_MAX = 8;
  const camPx = (p: Point): Point => ({
    x: canvas.width / 2 + (p.x - cam.cx) * cam.scale * view.s,
    y: canvas.height / 2 + (p.y - cam.cy) * cam.scale * view.s,
  });
  const camToWorld = (px: number, py: number): Point => ({
    x: cam.cx + (px - canvas.width / 2) / (cam.scale * view.s),
    y: cam.cy + (py - canvas.height / 2) / (cam.scale * view.s),
  });
  function clampCam(): void {
    cam.scale = Math.max(1, Math.min(CAM_MAX, cam.scale));
    // Per-axis slack = |circuitHalf − windowHalfWorld|: at fit the
    // pan only reaches into the empty margin; zoomed in, the window
    // can roam until its edge touches the circuit's edge — never
    // past it, so the circuit can't walk off screen.
    const k = cam.scale * view.s;
    const winX = canvas.width / 2 / k;
    const winY = canvas.height / 2 / k;
    const cX = (worldBounds.minX + worldBounds.maxX) / 2;
    const cY = (worldBounds.minY + worldBounds.maxY) / 2;
    const slackX = Math.abs((worldBounds.maxX - worldBounds.minX) / 2 - winX);
    const slackY = Math.abs((worldBounds.maxY - worldBounds.minY) / 2 - winY);
    cam.cx = Math.max(cX - slackX, Math.min(cX + slackX, cam.cx));
    cam.cy = Math.max(cY - slackY, Math.min(cY + slackY, cam.cy));
  }
  // Zoom by `factor` keeping the world point under the given canvas
  // pixel (in DEVICE px) stationary.
  function zoomAt(px: number, py: number, factor: number): void {
    const before = camToWorld(px, py);
    cam.scale *= factor;
    clampCam();
    const after = camToWorld(px, py);
    cam.cx += before.x - after.x;
    cam.cy += before.y - after.y;
    clampCam();
  }

  function computeView(): void {
    const pts = sampler.polyline();
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of pts) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    worldBounds = { minX, maxX, minY, maxY }; // camera leash (fix 2)
    const w = canvas.width;
    const h = canvas.height;
    const margin = 0.07 * Math.min(w, h);
    const sx = (w - 2 * margin) / Math.max(1e-6, maxX - minX);
    const sy = (h - 2 * margin) / Math.max(1e-6, maxY - minY);
    view.s = Math.min(sx, sy);
    // (Finish-review fix 5: the old fit offsets ox/oy died with the
    // bitmap toPx era — camPx centers on the camera, not on ox/oy.)
  }

  // ---- Spec 034: vector track, stroked per frame under the camera ----
  // Widths are FIT-SCALE pixels (road = 6% of the canvas' short side,
  // spec 018: parallel sections read as separate ribbons; white edge
  // + dark halo say where the track ends in both themes), held in
  // world units and magnified by the camera transform — the paint is
  // world-true (finish-review fix 1): asphalt, lane, S/F line, box
  // ticks, cars and lateral roam all scale together, and being
  // vector geometry the stroke stays crisp at any zoom.
  let trackLoop = new Path2D();
  let lanePath = new Path2D();
  let sfPath = new Path2D();
  let boxTicks: { x: number; y: number; angle: number; color: string }[] = [];
  let trackWidths = { road: 40, edge: 3, halo: 2, lane: 12, sf: 4 };

  // Finish-review fix 6: one palette read per THEME, not per car per
  // frame (the old per-car getComputedStyle could hit ~40+ layout
  // reads every frame with 20 cars under zoom). Invalidated on theme
  // change; every painter shares the same cache.
  interface TrackPalette {
    asphalt: string;
    halo: string;
    start: string;
    outline: string;
    dim: string;
  }
  let trackPalette: TrackPalette | null = null;
  function readPalette(): TrackPalette {
    if (!trackPalette) {
      const styles = getComputedStyle(document.documentElement);
      const v = (name: string): string => styles.getPropertyValue(name).trim();
      trackPalette = {
        asphalt: v('--track-asphalt'),
        halo: v('--track-halo'),
        start: v('--track-start'),
        outline: v('--car-outline'),
        dim: v('--dim'),
      };
    }
    return trackPalette;
  }

  function buildTrackPaths(): void {
    const w = canvas.width;
    const h = canvas.height;
    const roadWidth = Math.max(10, 0.06 * Math.min(w, h));
    const edgeWidth = Math.max(2, roadWidth * 0.09);
    const haloWidth = Math.max(2, roadWidth * 0.06);
    roadWidthPx = roadWidth; // lateral offsets are a fraction of it
    trackWidths = {
      road: roadWidth,
      edge: edgeWidth,
      halo: haloWidth,
      lane: Math.max(3, roadWidth * 0.34),
      sf: 4,
    };

    trackLoop = new Path2D();
    sampler.polyline().forEach((p, i) => (i === 0 ? trackLoop.moveTo(p.x, p.y) : trackLoop.lineTo(p.x, p.y)));
    trackLoop.closePath();
    // Spec 014: no center guide line — the cars roam the full width.

    // Spec 034 (FR-003): the pit pocket — a service ribbon with its
    // own thin white edges, clearly narrower than the track, plus
    // the 10 team boxes as colored ticks (team color = data, like
    // the liveries — never interface chrome).
    lanePath = new Path2D();
    state.track.pitLane.path.forEach((p, i) =>
      i === 0 ? lanePath.moveTo(p.x, p.y) : lanePath.lineTo(p.x, p.y)
    );
    lanePath.closePath();

    boxTicks = state.track.pitLane.boxes.map((slot) => {
      const team = state.teams[slot.teamIndex % state.teams.length];
      const geom = pitBoxByTeam.get(team.id);
      return { x: slot.point.x, y: slot.point.y, angle: geom ? geom.angle : 0, color: team.color };
    });

    // Start/finish line across the track at t = 0 (world units).
    const a = sampler.pointAt(0.998);
    const b = sampler.pointAt(0.002);
    const mid = sampler.pointAt(0);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const half = (0.55 * roadWidth) / view.s;
    sfPath = new Path2D();
    sfPath.moveTo(mid.x + (-dy / len) * half, mid.y + (dx / len) * half);
    sfPath.lineTo(mid.x - (-dy / len) * half, mid.y - (dx / len) * half);
  }

  function strokeTrackVector(): void {
    const p = readPalette();
    // Finish-review fix 1: paint is WORLD-TRUE — the widths live in
    // world units and the camera transform magnifies them, exactly
    // like the cars and the lateral roam. At scale 1 this is
    // pixel-identical to the old fit view (k = view.s there).
    const px = (v: number): number => v / view.s;
    const { road, edge, halo, lane, sf } = trackWidths;
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(cam.scale * view.s, cam.scale * view.s);
    ctx.translate(-cam.cx, -cam.cy);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.lineWidth = px(road + edge * 2 + halo);
    ctx.strokeStyle = p.halo;
    ctx.stroke(trackLoop);
    ctx.lineWidth = px(road + edge * 2);
    ctx.strokeStyle = '#ffffff'; // the white edge itself
    ctx.stroke(trackLoop);
    ctx.lineWidth = px(road);
    ctx.strokeStyle = p.asphalt;
    ctx.stroke(trackLoop);

    ctx.lineWidth = px(lane + Math.max(1.5, lane * 0.22)); // service-road edges
    ctx.strokeStyle = '#ffffff';
    ctx.stroke(lanePath);
    ctx.lineWidth = px(lane);
    ctx.strokeStyle = p.asphalt;
    ctx.stroke(lanePath);

    const bl = lane / view.s; // box tick size, world units (magnifies too)
    for (const t of boxTicks) {
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(t.angle);
      ctx.fillStyle = t.color;
      ctx.fillRect(-bl * 0.5, -bl * 0.75, bl, bl * 1.5);
      ctx.restore();
    }

    ctx.lineWidth = px(sf);
    ctx.strokeStyle = p.start;
    ctx.stroke(sfPath);
    ctx.restore();
  }

  function resize(): void {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(120, Math.round(rect.width * dpr));
    canvas.height = Math.max(120, Math.round(rect.height * dpr));
    computeView();
    clampCam();
    // Debug hook for headless evidence (calibrate-sf): position the
    // camera without gestures. Dev tooling only — the game never sets
    // this; nothing else reads it.
    const hook = (window as unknown as { __calibCam?: { scale: number; cx: number; cy: number } })
      .__calibCam;
    if (hook) {
      cam = { scale: hook.scale, cx: hook.cx, cy: hook.cy };
      clampCam();
    }
    buildTrackPaths();
  }

  // ---- Simulation loop (own interval, decoupled from rendering) ----

  const tickTimer = window.setInterval(() => {
    // Spec 026: a screen swapped away (exit to "Mi Equipo" mid-race)
    // kills this loop for good — nothing may run, earn or record
    // unseen. The visibility listener below cleans up the rest.
    if (!root.isConnected) {
      window.clearInterval(tickTimer);
      return;
    }
    // Spec 022: during the GP presentation the race has not started
    // (auto-end after the timeout; a tap ends it too).
    if (intro.active) {
      if (performance.now() >= intro.until) endIntro();
      snapshotShadow();
      lastTickAt = performance.now();
      return;
    }
    // Spec 025: the start-tyre choice also freezes the race.
    if (pickActive) {
      snapshotShadow();
      lastTickAt = performance.now();
      return;
    }
    // Spec 012: while the start lights are on there is no race yet —
    // anchor the render like the pause does (clock stays at 0).
    if (lights.active) {
      snapshotShadow();
      lastTickAt = performance.now();
      return;
    }
    if (state.isPaused || finished) {
      snapshotShadow(); // keep the render lerp anchored while paused
      lastTickAt = performance.now();
      return;
    }
    snapshotShadow();
    simulationTick(state);
    // Spec 018: a weather change gets its own notice card, with the
    // rubber the conditions call for — no more guessing from the
    // rivals' pit stops.
    if (state.weather !== lastWeather) {
      lastWeather = state.weather;
      if (state.weather === 'lightRain') {
        notices.notify({ kind: 'info', title: 'Lluvia ligera', body: 'Goma intermedia (I) recomendada' });
      } else if (state.weather === 'heavyRain') {
        notices.notify({ kind: 'alert', title: 'Lluvia fuerte', body: 'Goma de lluvia (W) recomendada' });
      } else {
        notices.notify({ kind: 'success', title: 'Escampa', body: 'La pista se seca: gomas de seco' });
      }
    }
    consumeRaceEvents(state.raceEvents);
    clockSec += state.simTimeMultiplier;
    lastTickAt = performance.now();

    // Chequered flag (engine condition) -> prizes + results overlay.
    if (isRaceFinished(state)) {
      finished = true;
      state.isPaused = true;
      releaseWakeLock(); // Spec 026: the phone goes back to normal
      awardPrizesAndShowResults();
      updateControls();
      updateHud();
    }
  }, TICK_MS);

  // Spec 026: leaving the app (screen lock, app switch, hidden tab)
  // pauses the race — it never runs unseen and never resumes alone.
  const onVisibility = (): void => {
    if (!root.isConnected) {
      // The screen was swapped away: full teardown of this race.
      window.clearInterval(tickTimer);
      document.removeEventListener('visibilitychange', onVisibility);
      releaseWakeLock();
      return;
    }
    if (document.hidden) {
      releaseWakeLock(); // the system releases it on hide anyway
      if (!finished && !lights.active && !intro.active && !pickActive && !state.isPaused) {
        state.isPaused = true;
        autoPaused = true;
        updateControls();
      }
      return;
    }
    // Back in view: still paused (the player resumes). One quiet
    // notice when the pause was ours — none when it was the player's.
    if (autoPaused) {
      autoPaused = false;
      notices.notify({
        kind: 'info',
        title: 'Carrera en pausa',
        body: 'Se pausó al salir del juego',
      });
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  // ---- Render loop (requestAnimationFrame, only reads state) ----

  function render(now: number): void {
    // Spec 026: a swapped-away screen stops painting for good.
    if (!root.isConnected) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    if (
      Math.round(rect.width * dpr) !== canvas.width ||
      Math.round(rect.height * dpr) !== canvas.height
    ) {
      resize();
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    strokeTrackVector();
    if (!intro.active) advanceLights(now);
    updateLaterals(now);
    const alpha = Math.min(1, (now - lastTickAt) / TICK_MS);
    drawCars(alpha);
    drawEffects(now, alpha);
    if (now - lastHudAt >= HUD_INTERVAL_MS) {
      updateHud();
      updateHeader();
      lastHudAt = now;
    }
    requestAnimationFrame(render);
  }

  let lastHudAt = 0;

  // Spec 014: slightly slimmer cars (1.3% of the canvas' short side)
  // so the widened road reads wide and the roam stays on the asphalt.
  // Spec 015: minimum 7px so the race number fits INSIDE the dot on
  // small canvases too (phones render the track at ~38vh).
  const carRadius = (): number => Math.max(7, 0.013 * Math.min(canvas.width, canvas.height));

  // Event feedback layer: highlight rings + rising floating texts.
  function drawEffects(now: number, alpha: number): void {
    // Spec 027: rings, incident flashes and floating texts are
    // decorative movement — off with reduced motion.
    if (reducedMotion()) return;
    const r = carRadius();
    for (const car of state.cars) {
      const until = highlightUntil.get(car.driverId) ?? 0;
      if (now < until) {
        const p = carScreenPoint(car, alpha);
        const life = (until - now) / 900; // 1 -> 0
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 5 + (1 - life) * 3, 0, Math.PI * 2);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.8 * life})`;
        ctx.stroke();
      }
      // Spec 012: incident flash — bigger red ring, 1400 ms.
      const incident = incidentUntil.get(car.driverId) ?? 0;
      if (now < incident) {
        const p = carScreenPoint(car, alpha);
        const life = (incident - now) / 1400; // 1 -> 0
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 6 + (1 - life) * 10, 0, Math.PI * 2);
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = `rgba(255, 90, 60, ${0.9 * life})`;
        ctx.stroke();
      } else if (incident > 0) {
        incidentUntil.delete(car.driverId);
      }
    }
    floatingTexts = floatingTexts.filter((f) => now - f.bornAt < 1200);
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const f of floatingTexts) {
      const car = state.cars.find((c) => c.driverId === f.driverId);
      if (!car) continue;
      const p = carScreenPoint(car, alpha);
      const progress = (now - f.bornAt) / 1200;
      const y = p.y - r - 8 - progress * 26;
      ctx.globalAlpha = 1 - progress;
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.strokeText(f.text, p.x, y);
      ctx.fillStyle = f.color ?? '#ffd700';
      ctx.fillText(f.text, p.x, y);
      ctx.globalAlpha = 1;
    }
    ctx.textAlign = 'start';
  }

  // Spec 034: heading of a car in radians — along the racing line or
  // along the pit lane's direction of travel.
  function carHeading(car: RaceCarState, alpha: number): number {
    if (car.status === 'inPit') return pitHeading(car, alpha);
    const sh = shadow.get(car.driverId) ?? { lap: car.currentLap, progress: car.lapProgress, pitTimer: 0 };
    const prevTotal = sh.lap + sh.progress;
    const currTotal = car.currentLap + car.lapProgress;
    const total = prevTotal + (currTotal - prevTotal) * alpha;
    const tan = tangentAt(total);
    return Math.atan2(tan.y, tan.x);
  }

  // Spec 034 (FR-008): the close-up car — oriented body in the team's
  // livery color with dark wheels, a front wing bar and the dorsal.
  // The livery is DATA (chips, cars, boxes): it never tints chrome.
  function drawCarBody(
    p: Point,
    ang: number,
    r: number,
    color: string,
    player: boolean,
    dorsal: string
  ): void {
    const outline = readPalette().outline; // cached (fix 6)
    const rr = r * cam.scale; // screen-true radius
    const L = rr * 2.6;
    const W = rr * 1.35;
    const ink = '#101114';
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(ang);
    // Wheels first (they peek from under the body).
    ctx.fillStyle = ink;
    for (const [wx, wy] of [
      [-L * 0.3, -W * 0.62],
      [-L * 0.3, W * 0.62],
      [L * 0.28, -W * 0.62],
      [L * 0.28, W * 0.62],
    ] as const) {
      ctx.beginPath();
      ctx.arc(wx, wy, rr * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Front wing bar.
    ctx.fillRect(L * 0.5 - rr * 0.2, -W * 0.78, rr * 0.24, W * 1.56);
    // Body. (roundRect's lib.dom typing is missing on this TS
    // version; the runtime guard already covers older browsers.)
    ctx.beginPath();
    if (typeof (ctx as unknown as { roundRect?: unknown }).roundRect === 'function') {
      (ctx as unknown as { roundRect: (x: number, y: number, w: number, h: number, r: number) => void }).roundRect(
        -L / 2,
        -W / 2,
        L,
        W,
        rr * 0.34
      );
    } else {
      ctx.rect(-L / 2, -W / 2, L, W);
    }
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, rr * 0.12);
    ctx.strokeStyle = player ? '#ffd700' : outline;
    ctx.stroke();
    // The dorsal rides along the body (spec 015: number INSIDE).
    if (dorsal) {
      ctx.font = `bold ${Math.max(9, Math.round(rr))}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = Math.max(1.2, rr * 0.12);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.8)';
      ctx.fillStyle = '#ffffff';
      ctx.strokeText(dorsal, -rr * 0.25, 0);
      ctx.fillText(dorsal, -rr * 0.25, 0);
      ctx.textAlign = 'start';
      ctx.textBaseline = 'alphabetic';
    }
    ctx.restore();
  }

  function drawCars(alpha: number): void {    // Positions interpolate between the last two ticks (alpha) and
    // carry the lateral offset from racing-line (spec 012).
    const r = carRadius();
    const sorted = [...state.cars].sort((a, b) => b.position - a.position);
    const pal = readPalette(); // once per frame (fix 6)
    for (const car of sorted) {
      const p = carScreenPoint(car, alpha);

      if (car.status === 'dnf') {
        // Crashed/broken car: faded grey ghost on the track.
        // Spec 015: skip THIS car, never the rest of the field (the
        // old `return` left the canvas empty once a DNF sank to last).
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 0.8, 0, Math.PI * 2);
        ctx.globalAlpha = 0.3;
        ctx.fillStyle = pal.dim;
        ctx.fill();
        ctx.globalAlpha = 1;
        continue;
      }

      ctx.beginPath();
      // Spec 034 (FR-008): up close the dot becomes an oriented car —
      // body in the team's livery color (data, never chrome), dark
      // wheels, front wing and the dorsal along the side. The dot
      // stays for the whole-circuit view (spec 015).
      if (r * cam.scale >= 14) {
        drawCarBody(
          p,
          carHeading(car, alpha),
          r,
          teamById(car.teamId).color,
          car.isPlayerControlled,
          String(driverById(car.driverId).number ?? '')
        );
        continue;
      }
      // Spec 034: a pitting car rides the visible lane (FR-004) —
      // full size and opacity, it is ON track business, not hiding.
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = teamById(car.teamId).color;
      ctx.fill();
      ctx.lineWidth = Math.max(1.2, r * 0.3);
      ctx.strokeStyle = car.isPlayerControlled ? '#ffd700' : pal.outline;
      ctx.stroke();

      // Spec 015: the race number lives INSIDE the car dot (spec 008
      // drew it floating above). The dark outline is THIN so it rings
      // the digits without drowning the team color, and the white
      // fill stays readable over any color in both themes.
      const rr = r;
      const dorsal = String(driverById(car.driverId).number ?? '');
      if (dorsal) {
        ctx.font = `bold ${Math.max(9, Math.round(rr * 1.05))}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = Math.max(1.5, rr * 0.14);
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.strokeText(dorsal, p.x, p.y);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(dorsal, p.x, p.y);
        ctx.textAlign = 'start';
        ctx.textBaseline = 'alphabetic';
      }
    }
  }

  // ---- HUD ----

  function buildStandings(): void {
    standingsEl.innerHTML = '';
    rows.clear();
    // Spec 020/023: broadcast codes for the tower (and everything that
    // reads like broadcast: podium, fastest lap), unique per grid.
    const codes = assignDriverCodes(state.drivers);
    towerCodes = codes;
    for (const car of state.cars) {
      const li = document.createElement('li');
      // Spec 015: tyre compound + wear are the player's own strategy
      // info — rival rows keep the cells (grid alignment) but stay
      // empty.
      li.className =
        'standing-row' + (car.isPlayerControlled ? ' player' : ' no-tyre');
      // Spec 020/022 timing-tower row: position, team stripe, code,
      // gained/lost places, gap, tyre ring. Name + number on the
      // tooltip.
      li.innerHTML = `
        <span class="pos"></span>
        <span class="stripe"></span>
        <span class="code"></span>
        <span class="delta"></span>
        <span class="gap"></span>
        <span class="tyre-ico"></span>
        <span class="wear"><span class="wear-fill"></span></span>
        <span class="pitflag">BOX</span>`;
      // Where this driver started (the cars array IS the grid order).
      gridStartPos.set(car.driverId, car.position);
      const team = teamById(car.teamId);
      const driver = driverById(car.driverId);
      (li.querySelector<HTMLElement>('.stripe')!).style.background = team.color;
      (li.querySelector<HTMLElement>('.code')!).textContent =
        codes.get(driver.id) ?? '';
      li.title =
        `${driver.name} · #${driver.number ?? ''}` +
        (car.isPlayerControlled ? ' (tú)' : '');
      rows.set(car.driverId, {
        root: li,
        pos: li.querySelector<HTMLElement>('.pos')!,
        gap: li.querySelector<HTMLElement>('.gap')!,
        delta: li.querySelector<HTMLElement>('.delta')!,
        tyre: li.querySelector<HTMLElement>('.tyre-ico')!,
        wearFill: li.querySelector<HTMLElement>('.wear-fill')!,
        pitflag: li.querySelector<HTMLElement>('.pitflag')!,
      });
      standingsEl.appendChild(li);
    }
  }

  function updateHud(): void {
    const order = [...state.cars].sort((a, b) => a.position - b.position);
    const leaderLap = order[0].currentLap;
    for (const car of order) {
      const row = rows.get(car.driverId);
      if (!row) continue;
      // Re-append in position order (appendChild moves existing nodes).
      standingsEl.appendChild(row.root);
      row.pos.textContent = String(car.position);
      // Spec 022: gained/lost places vs the starting grid — arrow AND
      // sign, readable without color. Where you started, nothing.
      const gained = (gridStartPos.get(car.driverId) ?? car.position) - car.position;
      row.delta.textContent =
        car.status === 'dnf' ? '' : gained > 0 ? `▲${gained}` : gained < 0 ? `▼${-gained}` : '';
      row.delta.className = 'delta' + (gained > 0 ? ' up' : gained < 0 ? ' down' : '');
      row.gap.textContent = car.status === 'dnf' ? 'DNF' : formatGap(car, leaderLap);
      if (car.isPlayerControlled) {
        // Spec 015/020: only the player's cars show rubber strategy;
        // the rivals' ring stays empty (class no-tyre hides it).
        row.tyre.textContent = COMPOUND_LABEL[car.tyre.compound];
        row.tyre.className = 'tyre-ico ' + car.tyre.compound;
        const wear = Math.round(car.tyre.wear);
        row.wearFill.style.width = wear + '%';
        row.wearFill.className =
          'wear-fill' + (wear >= 80 ? ' danger' : wear >= 50 ? ' warn' : '');
      }
      row.root.classList.toggle('pitting', car.status === 'inPit');
      row.root.classList.toggle('dnf', car.status === 'dnf');
      // Spec 023: the fastest-lap holder is marked in the tower.
      row.root.classList.toggle('vl', state.fastestLap?.driverId === car.driverId);
      row.pitflag.textContent =
        car.status === 'inPit' ? `BOX ${Math.ceil(car.pitTimerSec)}s` : 'BOX';
    }
    // Spec 023: the live fastest lap rides right above the tower.
    if (state.fastestLap) {
      fastestLapEl.classList.remove('hidden');
      const code = towerCodes.get(state.fastestLap.driverId) ?? '';
      fastestLapEl.textContent = `VL ${code} · ${formatLapTime(state.fastestLap.lapTimeSec)}`;
    } else {
      fastestLapEl.classList.add('hidden');
    }
    for (const box of pitBoxes) {
      const car = state.cars.find((c) => c.driverId === box.carDriverId)!;
      // Spec 019: your race place, left of the rubber — strategy
      // info exactly where the strategy is decided.
      box.pos.textContent = car.status === 'dnf' ? 'DNF' : `P${car.position}`;
      // Spec 015/020: current rubber as a ring, next to the buttons.
      box.tyre.textContent = COMPOUND_LABEL[car.tyre.compound];
      box.tyre.className = 'tyre-ico ' + car.tyre.compound;
      const wear = Math.round(car.tyre.wear);
      box.wearFill.style.width = wear + '%';
      box.wearFill.className =
        'wear-fill' + (wear >= 80 ? ' danger' : wear >= 50 ? ' warn' : '');
      box.pct.textContent = `${wear}%`;
      if (car.status === 'inPit') {
        pendingPit.delete(box.carDriverId);
        box.status.textContent = `En boxes: ${Math.ceil(car.pitTimerSec)}s`;
      } else if (pendingPit.has(box.carDriverId)) {
        box.status.textContent = 'Entra en boxes al cruzar meta…';
      } else {
        box.status.textContent = `${car.pitStopsCompleted} parada(s)`;
      }
      for (const btn of box.buttons) {
        btn.disabled = finished || car.status !== 'racing';
      }
    }
  }

  // m:ss.mmm — broadcast lap-time format (spec 023).
  function formatLapTime(sec: number): string {
    const m = Math.floor(sec / 60);
    const s = sec - m * 60;
    return `${m}:${s.toFixed(3).padStart(6, '0')}`;
  }

  function formatGap(car: RaceCarState, leaderLap: number): string {
    if (car.position === 1) return 'líder';
    const lapsDown = leaderLap - car.currentLap;
    if (lapsDown > 0) return `+${lapsDown}L`;
    return `+${car.gapToLeaderSec.toFixed(1)}s`;
  }

  function updateHeader(): void {
    nameEl.textContent = `${eventLabel(event)} · ${state.track.name}`;
    const leaderLap = Math.max(...state.cars.map((c) => c.currentLap));
    lapEl.textContent = `Vuelta ${Math.min(leaderLap + 1, state.track.totalLaps)}/${state.track.totalLaps}`;
    clockEl.textContent = formatClock(clockSec);
    weatherEl.textContent =
      WEATHER_LABEL[state.weather] +
      // Strategy hint while it is still dry in a race with rain risk.
      (state.weatherCanChange && state.weather === 'dry' ? ' · riesgo de lluvia' : '');
    // Race control flags, top-left over the track.
    if (finished) {
      flagEl.textContent = '¡BANDERA A CUADROS!';
      flagEl.className = 'flag-indicator checkered';
    } else if (state.flag === 'red') {
      flagEl.textContent = `BANDERA ROJA (${Math.ceil(state.flagTimerSec)}s)`;
      flagEl.className = 'flag-indicator red';
    } else if (state.flag === 'yellow') {
      flagEl.textContent = `BANDERA AMARILLA (${Math.ceil(state.flagTimerSec)}s)`;
      flagEl.className = 'flag-indicator yellow';
    } else {
      flagEl.className = 'flag-indicator hidden';
    }
  }

  function formatClock(totalSec: number): string {
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = Math.floor(totalSec % 60);
    const mm = String(m).padStart(2, '0');
    const ss = String(s).padStart(2, '0');
    return h > 0 ? `${h}:${mm}:${ss}` : `${m}:${ss}`;
  }

  // ---- Player pit commands ----

  function buildPitPanel(): void {
    pitPanel.innerHTML = '<h2 class="hud-title">Mis boxes</h2>';
    pitBoxes.length = 0;
    const compounds: TyreCompound[] = ['soft', 'medium', 'hard', 'inter', 'wet'];
    for (const car of state.cars.filter((c) => c.isPlayerControlled)) {
      const box = document.createElement('div');
      box.className = 'pit-box';
      const title = document.createElement('div');
      title.className = 'pit-name';
      title.textContent = `${driverById(car.driverId).name} — cambiar a:`;
      // Spec 015: the rubber the car is ON, right where you pick the
      // next one — compound chip, wear bar and percentage.
      const tyreLine = document.createElement('div');
      tyreLine.className = 'pit-tyre';
      tyreLine.innerHTML = `
        <span class="pit-pos"></span>
        <span class="tyre-ico"></span>
        <span class="wear"><span class="wear-fill"></span></span>
        <span class="pit-tyre-pct"></span>`;
      const btns = document.createElement('div');
      btns.className = 'pit-btns';
      const buttons = compounds.map((compound) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn pit-btn';
        // Spec 020: the compound is a RING with its letter — shape and
        // letter identify it even without color.
        btn.innerHTML =
          `<span class="tyre-ico ${compound}">${COMPOUND_LABEL[compound]}</span>`;
        btn.title = COMPOUND_TITLE[compound];
        btn.addEventListener('click', () => {
          // Player command: queued NOW, executed when the car crosses
          // the start/finish line (never mid-lap).
          if (finished || state.isPaused || car.status !== 'racing') return;
          queuePitCommand({
            carDriverId: car.driverId,
            newCompound: compound,
            requestedAtTick: state.currentTick,
          });
          pendingPit.add(car.driverId);
          floatingTexts.push({
            text: 'Boxes al cruzar meta',
            driverId: car.driverId,
            bornAt: performance.now(),
          });
        });
        btns.appendChild(btn);
        return btn;
      });
      const status = document.createElement('div');
      status.className = 'pit-status';
      status.textContent = '0 parada(s)';
      box.append(title, tyreLine, btns, status);
      pitPanel.appendChild(box);
      pitBoxes.push({
        carDriverId: car.driverId,
        status,
        buttons,
        tyre: tyreLine.querySelector<HTMLElement>('.tyre-ico')!,
        wearFill: tyreLine.querySelector<HTMLElement>('.wear-fill')!,
        pct: tyreLine.querySelector<HTMLElement>('.pit-tyre-pct')!,
        pos: tyreLine.querySelector<HTMLElement>('.pit-pos')!,
      });
    }
  }

  // ---- Controls ----

  function updateControls(): void {
    pauseBtn.textContent = state.isPaused ? 'Seguir' : 'Pausa';
    pauseBtn.disabled = finished;
    // After the chequered flag the calendar moves on: no restart of
    // the same GP (the next one is entered from "Mi Equipo").
    restartBtn.disabled = finished;
    for (const btn of speedBtns) {
      btn.classList.toggle(
        'active',
        Number(btn.dataset.speed) === state.simTimeMultiplier
      );
      btn.disabled = finished;
    }
  }

  pauseBtn.addEventListener('click', () => {
    if (lights.active) return; // nothing to pause before lights out
    state.isPaused = !state.isPaused;
    // Spec 026: the wake lock lives only while the race runs, and a
    // manual resume also closes the auto-pause explanation.
    if (state.isPaused) {
      releaseWakeLock();
    } else {
      autoPaused = false;
      void acquireWakeLock();
    }
    updateControls();
  });

  for (const btn of speedBtns) {
    btn.addEventListener('click', () => {
      state.simTimeMultiplier = Number(btn.dataset.speed) as 1 | 5 | 10 | 20;
      updateControls();
    });
  }

  // Spec 011: the restart button names the weekend act being re-run.
  restartBtn.textContent =
    event === 'race' ? 'Nueva carrera' : `Repetir ${eventLabel(event).toLowerCase()}`;
  restartBtn.addEventListener('click', () => setup());

  // Spec 028: the player's two cars as chart series (memory only).
  function seriesForPaceChart(): PaceSeries[] {
    const codes = assignDriverCodes(state.drivers);
    return state.cars
      .filter((c) => c.isPlayerControlled)
      .map((c) => ({
        code: codes.get(c.driverId) ?? '',
        entries: state.playerLaps?.[c.driverId] ?? [],
        dnf: c.status === 'dnf',
      }));
  }

  // Phase 4: add the prize money of both player cars to the persistent
  // career budget (exactly once per event) and show the results overlay.
  // Spec 011: quali pays no prize, sprints pay a quarter of the table,
  // and only the RACE settles sponsors, salaries and rent.
  function awardPrizesAndShowResults(): void {
    const career = getOrCreateCareer(0);
    const playerResults = getFinalClassification(state)
      .filter((c) => c.isPlayerControlled)
      .map((c) => ({
        position: c.position,
        name: driverById(c.driverId).name,
        // Spec 016: the prize table scaled by this save's difficulty.
        prize: Math.round(
          prizeForPosition(c.position, DIFFICULTY_PRESETS[career.difficulty].prizeScale) *
            eventPrizeFactor(event)
        ),
      }));
    const totalPrize = playerResults.reduce((sum, r) => sum + r.prize, 0);
    let nextLabel = '';
    // Replay guard: an event already recorded this season pays nothing
    // and is not recorded twice — but season progress NEVER freezes.
    const alreadyRecorded = career.seasonResults.some(
      (r) => r.trackId === state.track.id && r.event === event
    );
    if (!prizeAwarded) {
      prizeAwarded = true;
      if (!alreadyRecorded) {
        if (event === 'race') {
          // Full race finance: prizes + sponsor income - salaries - rent.
          const finance = computeRaceFinance(totalPrize, career);
          career.budget += finance.net;
          // Breakdown rows for the results overlay.
          financeListEl.innerHTML = '';
          const addFinanceRow = (label: string, value: string): void => {
            const row = document.createElement('div');
            row.className = 'finance-row';
            const labelEl = document.createElement('span');
            labelEl.textContent = label;
            const valueEl = document.createElement('strong');
            valueEl.textContent = value;
            row.append(labelEl, valueEl);
            financeListEl.appendChild(row);
          };
          addFinanceRow('Patrocinador', `+${String(finance.sponsor).replace('.', ',')} M€`);
          addFinanceRow('Sueldos de pilotos', `−${finance.driversCost} M€`);
          addFinanceRow('Sueldos del personal', `−${finance.staffCost} M€`);
          addFinanceRow('Alquiler de instalaciones', `−${finance.rentCost} M€`);
          addFinanceRow(
            'Balance de la carrera',
            `${finance.net >= 0 ? '+' : '−'}${String(Math.abs(finance.net)).replace('.', ',')} M€`
          );
        } else {
          // Short events pay the prize only: the weekend's bills are
          // settled together in the race.
          career.budget += totalPrize;
          financeListEl.innerHTML = '';
          const note = document.createElement('div');
          note.className = 'finance-row';
          const noteLabel = document.createElement('span');
          noteLabel.textContent = 'Patrocinadores y gastos';
          const noteValue = document.createElement('strong');
          noteValue.textContent = 'se liquidan en la carrera';
          note.append(noteLabel, noteValue);
          financeListEl.appendChild(note);
        }
        // Phase 6: record the season result (best of the two player cars).
        const bestPosition = Math.min(...playerResults.map((r) => r.position));
        career.seasonResults.push({
          trackId: state.track.id,
          event,
          position: bestPosition,
          prize: totalPrize,
          // Spec 011: championship points of THIS event (sprints pay the
          // top-8 table), in final order — it seeds the next act's grid.
          standings: standingsForEvent(getFinalClassification(state), event),
        });
      }
      if (event === 'race') {
        const wasLastRace = career.currentRaceIndex >= career.calendar.length - 1;
        if (!wasLastRace) {
          // Phase 5: advance the calendar after the finished race.
          career.currentRaceIndex += 1;
          const next = getTrackById(career.calendar[career.currentRaceIndex]);
          nextLabel = next ? `Siguiente GP: ${next.name}` : '';
        } else {
          // Phase 6: last race of the season -> do NOT advance.
          nextLabel = 'Temporada completada';
          overlaySeasonBtn.classList.remove('hidden');
        }
      } else {
        // Spec 011/021: chain to the next weekend act OF THIS ROUND's
        // order (non-sprint rounds jump quali -> race).
        const order = eventOrderFor(career.calendar[career.currentRaceIndex]);
        const next = order[order.indexOf(event) + 1] ?? 'race';
        nextLabel = `Siguiente: ${eventLabel(next)}`;
        overlayContinueBtn.textContent = `Continuar a ${eventLabel(next)}`;
        overlayContinueBtn.classList.remove('hidden');
      }
      saveCareer(career);
      scheduleCloudSync();
    }

    resultsTitleEl.textContent = `${eventLabel(event)}: resultado`;
    // Spec 022: the broadcast finish — a podium with the classified
    // top 3 (1-3 slots, no weird gaps when many cars are out) and the
    // player's cars ALWAYS in big, on the podium or not.
    const codes = assignDriverCodes(state.drivers);
    const finalOrder = getFinalClassification(state);
    const podiumCars = finalOrder.filter((c) => c.status === 'racing').slice(0, 3);
    podiumEl.innerHTML = '';
    // Broadcast order: P2 — P1 — P3 (the winner stands tallest).
    for (const car of [podiumCars[1], podiumCars[0], podiumCars[2]]) {
      if (!car) continue;
      const driver = driverById(car.driverId);
      const slot = document.createElement('div');
      slot.className =
        'podium-slot p' + car.position + (car.isPlayerControlled ? ' mine' : '');
      slot.innerHTML = `
        <span class="podium-pos">${car.position}</span>
        <span class="podium-code"></span>
        <span class="podium-name"></span>
        <span class="podium-team"></span>`;
      slot.querySelector<HTMLElement>('.podium-code')!.textContent =
        (codes.get(driver.id) ?? '') + (car.isPlayerControlled ? ' ★' : '');
      slot.querySelector<HTMLElement>('.podium-name')!.textContent = driver.name;
      const teamEl = slot.querySelector<HTMLElement>('.podium-team')!;
      teamEl.textContent = teamById(car.teamId).name;
      teamEl.style.borderTopColor = teamById(car.teamId).color;
      podiumEl.appendChild(slot);
    }
    myResultsEl.innerHTML = '';
    for (const car of finalOrder.filter((c) => c.isPlayerControlled)) {
      const mine = document.createElement('div');
      mine.className = 'my-result';
      mine.innerHTML = `
        <span class="my-pos"></span>
        <span class="my-name"></span>`;
      mine.querySelector<HTMLElement>('.my-pos')!.textContent =
        car.status === 'dnf' ? 'DNF' : `P${car.position}`;
      mine.querySelector<HTMLElement>('.my-name')!.textContent =
        driverById(car.driverId).name;
      myResultsEl.appendChild(mine);
    }
    // Spec 023: the fastest lap closes the story in the final panel.
    if (state.fastestLap) {
      resultsFlEl.textContent =
        `Vuelta rápida: ${towerCodes.get(state.fastestLap.driverId) ?? ''} · ` +
        `${formatLapTime(state.fastestLap.lapTimeSec)}`;
      resultsFlEl.classList.remove('hidden');
    } else {
      resultsFlEl.classList.add('hidden');
    }
    // Spec 028: the pace chart is offered for race/sprint only, built
    // ON DEMAND (never delays the results), and lives in memory alone.
    const anyLaps = seriesForPaceChart().some((s) => s.entries.length > 0);
    if (event !== 'quali' && anyLaps) {
      chartToggleBtn.textContent = 'Ver ritmo por vuelta';
      chartToggleBtn.classList.remove('hidden');
    } else {
      chartToggleBtn.classList.add('hidden');
    }
    paceChartEl.classList.add('hidden');
    paceChartEl.innerHTML = '';

    resultsListEl.innerHTML = '';
    for (const r of playerResults) {      const row = document.createElement('div');
      row.className = 'result-row';
      row.innerHTML = `
        <span class="result-pos">P${r.position}</span>
        <span class="result-name"></span>
        <span class="result-prize">+${r.prize} M€</span>`;
      (row.querySelector<HTMLElement>('.result-name')!).textContent = r.name;
      resultsListEl.appendChild(row);
    }
    resultsTotalEl.textContent = `Premio: +${totalPrize} M€ · Presupuesto: ${career.budget} M€ · ${nextLabel}`;
    // Spec 024: the finish is the moment that matters — first-time
    // guides (fixed, z-60, on document.body) must never cover it.
    // showGuideOnce already marked them as seen, so removing the card
    // does not bring it back later.
    document.querySelectorAll('.guide-card').forEach((g) => g.remove());
    overlayEl.classList.remove('hidden');
  }

  // ---- Start ----
  window.addEventListener('resize', resize);
  setup();
  requestAnimationFrame(render);
}
