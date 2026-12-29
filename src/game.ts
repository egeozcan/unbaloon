import { Balloon, SpecialType } from './balloon';
import { Renderer } from './renderer';
import { Scenery } from './scenery';
import { AudioManager } from './audio';
import { SessionManager, Phase } from './session';
import { SurpriseManager, SurpriseEventType } from './surprise';
import { HelicopterManager } from './helicopter';
import { PlaneManager } from './plane';
import { BulldozerManager } from './bulldozer';
import { TractorManager } from './tractor';
import { RainCloudManager } from './raincloud';
import { ExcavatorManager } from './excavator';
import { FiretruckManager } from './firetruck';
import { WheelLoaderManager } from './wheelloader';
import { GraderManager } from './grader';
import { updateButtonInsets } from './buttonLayout';
import { JeepManager } from './jeep';
import { BackhoeManager } from './backhoe';
import { WheeledExcavatorManager } from './wheeledexcavator';
import { PurplePlaneManager } from './purpleplane';
import { QualityGovernor } from './quality';
import { Toy } from './toy';
import {
  NUMBER_WEIGHTS,
  VIBRATE_DURATION,
  SPECIAL_SPAWN_CHANCE,
  SPECIAL_SURPRISE_INCREMENT,
  FINALE_WAIT_TIMEOUT,
  FINALE_TAP_DELAY,
  FINALE_CELEBRATION_DURATION,
  FINALE_FADE_DURATION,
  MISSILE_DAMAGE,
} from './constants';

// One summonable toy as the game sees it. Everything the toys have in common —
// summoning, sizing, dragging, drawing, clearing — runs over the roster of these;
// only `updateToys` addresses them one by one.
interface RosterEntry {
  toy: Toy;
  layer: 'ground' | 'air' | 'weather';
  pops: boolean; // pops balloons itself, so the wheel loader brings it some
  // Takes a view of the toy rather than `toy` itself: the lighting pass paints it
  // fully opaque and fades the result (see Game.draw).
  draw: (view: Toy) => void;
  drawBelow?: () => void; // projectiles in flight, just beneath the toy
  drawButton: () => void;
  playSpawn: () => void;
}

// A finger holding a toy.
interface ToyHold {
  toy: Toy;
  startX: number;
  startY: number;
  // The balloon that was under the finger too. A vehicle can cover half a balloon, so if
  // the finger turns out to be tapping rather than driving, the balloon gets the tap.
  under: Balloon | null;
}

export class Game {
  private canvas: HTMLCanvasElement;
  private readonly onPlayAgain: () => void;
  private ctx: CanvasRenderingContext2D;
  private renderer: Renderer;
  private scenery = new Scenery();
  private audio: AudioManager;
  private balloons: Balloon[] = [];

  private width: number = 0;
  private height: number = 0;
  private dpr: number = 1;
  private quality: QualityGovernor | null = null;

  private lastTime: number = 0;
  private elapsed: number = 0;
  private spawnTimer: number = 0;
  private running: boolean = false;
  private rafId: number = 0;

  // Drag tracking: pointer id → drag state
  private drags: Map<number, { balloon: Balloon; startX: number; startY: number; moved: boolean }> = new Map();
  private holds: Map<number, ToyHold> = new Map();

  // Session and surprise systems
  private session: SessionManager;
  private surprise: SurpriseManager;
  private helicopter: HelicopterManager;
  private plane: PlaneManager;
  private bulldozer: BulldozerManager;
  private tractor: TractorManager;
  private rainCloud: RainCloudManager;
  private excavator: ExcavatorManager;
  private firetruck: FiretruckManager;
  private wheelLoader: WheelLoaderManager;
  private grader: GraderManager;
  private jeep: JeepManager;
  private backhoe: BackhoeManager;
  private wheeledExcavator: WheeledExcavatorManager;
  private purplePlane: PurplePlaneManager;
  private readonly roster: RosterEntry[]; // in drawing order, back to front
  private previousPhase: Phase = 1;

  // Surprise counter
  private lastPopX: number = 0;
  private lastPopY: number = 0;

  // Focus point the plane strafes around: cursor on desktop, last tap on touch.
  private focusX: number = 0;
  private focusY: number = 0;

  // Finale state
  private finaleState: 'none' | 'waiting' | 'balloon' | 'celebrating' | 'fading' | 'done' = 'none';
  private finaleTimer: number = 0;
  private finaleSpawnTime: number = 0;

  constructor(canvas: HTMLCanvasElement, onPlayAgain: () => void = () => {}) {
    this.canvas = canvas;
    this.onPlayAgain = onPlayAgain;
    // Opaque: the painted sky covers every pixel, so the compositor can skip
    // blending the canvas with the page. (First getContext call wins, so this
    // also applies to the title screen's attract loop.)
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.renderer = new Renderer(this.ctx);
    this.audio = new AudioManager();
    this.session = new SessionManager();
    this.surprise = new SurpriseManager();
    this.helicopter = new HelicopterManager();
    this.plane = new PlaneManager();
    this.bulldozer = new BulldozerManager();
    this.tractor = new TractorManager();
    this.rainCloud = new RainCloudManager();
    this.excavator = new ExcavatorManager();
    this.firetruck = new FiretruckManager();
    this.wheelLoader = new WheelLoaderManager();
    this.grader = new GraderManager();
    this.jeep = new JeepManager();
    this.backhoe = new BackhoeManager();
    this.wheeledExcavator = new WheeledExcavatorManager();
    this.purplePlane = new PurplePlaneManager();
    this.roster = this.buildRoster();
  }

  // Ground vehicles ride just above the balloons (so blades, beds and buckets read
  // against the balloon they are working on), then come the aircraft, and the weather
  // in front of it all.
  private buildRoster(): RosterEntry[] {
    const r = this.renderer;
    // `audio` is looked up when the sound plays, not now, so it stays swappable.
    const entry = <T extends Toy>(
      layer: RosterEntry['layer'],
      toy: T,
      draw: (view: T) => void,
      drawButton: (toy: T) => void,
      playSpawn: () => void,
      extra: Partial<RosterEntry> = {},
    ): RosterEntry => ({
      layer,
      toy,
      pops: true,
      draw: draw as RosterEntry['draw'],
      drawButton: () => drawButton(toy),
      playSpawn,
      ...extra,
    });
    return [
      entry('ground', this.bulldozer, v => r.drawBulldozer(v), t => r.drawBulldozerButton(t),
        () => this.audio.playBulldozerSpawn()),
      entry('ground', this.tractor, v => r.drawTractor(v), t => r.drawTractorButton(t),
        () => this.audio.playTractorSpawn()),
      entry('ground', this.excavator, v => r.drawExcavator(v), t => r.drawExcavatorButton(t),
        () => this.audio.playExcavatorSpawn()),
      // The water jet is drawn on its own, after the actor layer (see `draw`).
      entry('ground', this.firetruck, v => r.drawFiretruck(v, false), t => r.drawFiretruckButton(t),
        () => this.audio.playFiretruckSpawn(), { pops: false }),
      entry('ground', this.wheelLoader, v => r.drawWheelLoader(v), t => r.drawWheelLoaderButton(t),
        () => this.audio.playWheelLoaderSpawn(), { pops: false }),
      entry('ground', this.jeep, v => r.drawJeep(v), t => r.drawJeepButton(t),
        () => this.audio.playJeepSpawn()),
      entry('ground', this.backhoe, v => r.drawBackhoe(v), t => r.drawBackhoeButton(t),
        () => this.audio.playBackhoeSpawn(), { pops: false }),
      entry('ground', this.wheeledExcavator, v => r.drawWheeledExcavator(v), t => r.drawWheeledExcavatorButton(t),
        () => this.audio.playWheeledExcavatorSpawn()),
      entry('ground', this.grader, v => r.drawGrader(v), t => r.drawGraderButton(t),
        () => this.audio.playGraderSpawn()),
      entry('air', this.helicopter, v => r.drawHelicopter(v), t => r.drawHelicopterButton(t),
        () => this.audio.playHelicopterSpawn(), { drawBelow: () => r.drawDarts(this.helicopter.darts) }),
      entry('air', this.plane, v => r.drawPlane(v), t => r.drawPlaneButton(t),
        () => this.audio.playPlaneSpawn(), { drawBelow: () => r.drawMissiles(this.plane.missiles) }),
      entry('air', this.purplePlane, v => r.drawPurplePlane(v), t => r.drawPurplePlaneButton(t),
        () => this.audio.playPurplePlaneSpawn()),
      entry('weather', this.rainCloud, v => r.drawRainCloud(v), t => r.drawRainCloudButton(t),
        () => this.audio.playRainSpawn(), { pops: false }),
    ];
  }

  start(): void {
    this.handleResize();
    this.surprise.setScreenSize(this.width, this.height);
    this.focusX = this.width / 2;
    this.focusY = this.height / 2;
    this.bindEvents();
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private loop = (now: number): void => {
    if (!this.running) return;

    let dt = (now - this.lastTime) / 1000;
    this.lastTime = now;

    // Drop the render resolution if this device can't keep up.
    if (this.quality?.sample(dt)) this.handleResize();

    // Cap dt to avoid spiral of death after tab switch
    if (dt > 0.1) dt = 0.1;

    this.elapsed += dt;
    this.update(dt);
    this.draw();

    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    const phase = this.session.getPhase(this.elapsed);

    // Detect phase transition to finale
    if (phase === 4 && this.previousPhase !== 4) {
      this.enterFinale();
    }
    this.previousPhase = phase;

    // Handle finale states
    if (this.finaleState !== 'none') {
      this.updateFinale(dt);
    }

    // Spawn logic (only if not in finale)
    if (this.finaleState === 'none') {
      this.spawnTimer += dt;
      const spawnInterval = this.session.getSpawnInterval(this.elapsed);
      if (spawnInterval !== Infinity && this.spawnTimer >= spawnInterval) {
        this.spawnTimer -= spawnInterval;
        this.spawnBalloon();
      }
    }

    // Update balloons
    for (const b of this.balloons) {
      b.update(dt);
    }

    // Remove off-screen and dead balloons
    this.balloons = this.balloons.filter(b => !b.isOffScreen() && !b.isDead());

    this.updateToys(dt);

    // Update surprise events
    this.surprise.update(dt);

    // Try to fire pending surprise event
    if (this.surprise.hasPendingEvent() && this.finaleState === 'none') {
      const windDown = phase === 3;
      const eventType = this.surprise.consumePendingEvent(this.lastPopX, this.lastPopY, windDown);
      if (eventType) {
        this.playSurpriseSound(eventType);
      }
    }
  }

  // Each toy wants something different from the game, so they are updated one by one.
  // The order matters where toys compete for a balloon: whoever claims it first has it.
  private updateToys(dt: number): void {
    // Balloons riding the tractor's trailer are committed to it — exclude them
    // from every other vehicle's targeting so nothing fights over a balloon.
    const freeBalloons = this.balloons.filter(b => !b.loaded);

    // Update helicopter: darts auto-target balloons and tap them (decrement, pop at 1)
    this.helicopter.update(
      dt,
      freeBalloons,
      (b) => this.tapBalloon(b),
      () => this.audio.playDartShoot(),
    );

    // Update plane: strafes around the focus point firing homing missiles that
    // destroy two balloon layers per hit.
    this.plane.update(
      dt,
      this.focusX,
      this.focusY,
      freeBalloons,
      (b) => this.missileHit(b),
      () => this.audio.playMissileLaunch(),
    );

    // Update bulldozer: drives behind the nearest balloon, shoves it to the
    // nearer side wall and crushes (taps) it in bites once it is pinned.
    this.bulldozer.update(
      dt,
      freeBalloons,
      (b) => this.crushBalloon(b),
    );

    // Update tractor: shuttles along the bottom towing a trailer, scooping up any
    // balloon that touches the bed and shedding a layer from each on a timer.
    this.tractor.update(
      dt,
      this.balloons,
      (b) => this.tapBalloon(b),
      () => this.audio.playTractorLoad(),
    );

    // Update rain cloud: wanders near the top and soaks any balloon caught in its
    // downpour so heavy it sinks toward the ground vehicles (it claims no balloon —
    // soaked ones dry off and recover once they drift clear).
    this.rainCloud.update(dt, this.balloons);

    // Update excavator: an autonomous digger that trundles along the floor, drives
    // in under the nearest reachable balloon, hauls it aloft and devours it in one
    // big chomp (a full pop, whatever the balloon's number). It claims the balloon
    // it holds (via `loaded`), so it draws from the free pool.
    this.excavator.update(
      dt,
      freeBalloons,
      (b) => this.chompBalloon(b),
      () => this.audio.playExcavatorGrab(),
    );

    // Update fire truck: an autonomous truck that trundles along the floor, gets under
    // the nearest balloon and hoses an upward jet that boosts every balloon caught in
    // the spray up toward the flying vehicles (it claims nothing — the boost fades
    // once a balloon drifts clear).
    this.firetruck.update(dt, this.balloons);

    // Jeep: a player-draggable floor toy that also putters on its own. Its bumper
    // applies one tap per fresh contact, never machine-gunning a stationary balloon.
    this.jeep.update(dt, this.balloons, (b) => this.jeepBonk(b));

    // Backhoe: scoops the lowest free balloon, relays it through the rear arm, and
    // gently drops it near the player's latest focus without damaging it.
    this.backhoe.update(
      dt,
      this.focusX,
      this.focusY,
      this.balloons,
      () => this.audio.playBackhoeScoop(),
      () => this.audio.playBackhoeDrop(),
    );

    // Wheeled excavator: a separate road-going digger that swings one held balloon
    // through a bounded arc, bonking a few neighbours before a final bucket pat.
    this.wheeledExcavator.update(
      dt,
      this.balloons,
      (b) => this.wheeledExcavatorBonk(b),
      () => this.audio.playExcavatorGrab(),
    );

    // Purple skywriter: marks ordinary balloons crossed by its ribbon, then taps the
    // small deduplicated group together when it turns for the next pass.
    this.purplePlane.update(
      dt,
      this.focusX,
      this.focusY,
      this.balloons,
      (b) => this.tapBalloon(b),
      () => this.audio.playSkywriterSparkle(),
    );

    // Update wheel loader: a support vehicle that pops nothing — it trundles along the
    // floor and shoves low balloons horizontally under the nearest active popping
    // vehicle so those vehicles can finish them. Feed it the positions of whichever
    // poppers are currently out; with none out it simply idles.
    const poppers = this.roster
      .filter(({ toy, pops }) => pops && toy.isActive)
      .map(({ toy }) => ({ x: toy.x, y: toy.y }));
    this.wheelLoader.update(dt, this.balloons.filter(b => !b.loaded), poppers);

    // Grade after the other toys have claimed their balloons. A loader release
    // can clear the shared dragged flag while a finger is still down.
    let targets = this.balloons;
    if (this.drags.size && !this.grader.isAvailable) {
      const held = new Set([...this.drags.values()].map(drag => drag.balloon));
      targets = targets.filter(b => !held.has(b));
    }
    this.grader.update(dt, targets, b => this.tapBalloon(b));
  }

  private draw(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Painted environment (sky, sun, clouds, terrain) — falls back to the plain
    // gradient where offscreen canvases are unavailable (tests).
    const t = this.elapsed;
    if (Scenery.supported) {
      this.scenery.drawEnvironment(ctx, t);
    } else {
      this.renderer.drawBackground(this.width, this.height);
    }

    // Surprise events below balloons (rainbow, confetti, starburst)
    const event = this.surprise.getActiveEvent();
    if (event) {
      this.renderer.drawSurpriseEventBelow(event, this.width, this.height);
    }

    // Actors (balloons, vehicles, effects) render into their own layer so they
    // share one soft drop shadow and one sun-lit colour grade.
    const actorCtx = this.scenery.beginActors();
    if (actorCtx) this.renderer.setContext(actorCtx);
    // Vehicles get the toy lighting pass (volume, rim, outline). All of them are
    // painted and lit up front in one batch (see Scenery.prepareLitActors), then
    // stamped below in z-order.
    const vehicles = this.roster.filter(({ layer }) => layer !== 'weather');
    let batched = false;
    if (actorCtx) {
      batched = this.scenery.prepareLitActors(
        vehicles
          .filter(({ toy }) => toy.alpha > 0)
          .map(({ toy, draw, layer }) => ({
            key: toy, x: toy.x, y: toy.y, size: toy.size, alpha: toy.alpha, ground: layer === 'ground',
            paint: (scratch: CanvasRenderingContext2D) => {
              // Draw fully opaque (a view of the toy with alpha pinned to 1); the
              // fade is applied once when stamping, so parts never ghost.
              this.renderer.setContext(scratch);
              draw(Object.create(toy, { alpha: { value: 1 } }) as Toy);
            },
          })),
      );
      this.renderer.setContext(actorCtx);
    }

    // The skywriter ribbon sits behind balloons so its delayed marks stay readable
    // without obscuring the toys in the playfield.
    this.renderer.drawPurplePlaneTrail(this.purplePlane);

    // Bursting balloons render after the composite (crisp, no cast shadow).
    for (const b of this.balloons) {
      if (actorCtx && b.state === 'popping') continue;
      this.renderer.drawBalloon(b);
    }

    for (const { toy, draw, drawBelow } of vehicles) {
      drawBelow?.();
      if (batched && toy.alpha > 0 && this.scenery.stampLitActor(actorCtx!, toy)) continue;
      draw(toy);
    }

    // Surprise events above balloons (bubbles)
    if (event) {
      this.renderer.drawSurpriseEventAbove(event);
    }

    // Finale celebration events (multiple simultaneous)
    for (const fe of this.surprise.getFinaleEvents()) {
      this.renderer.drawSurpriseEventBelow(fe, this.width, this.height);
    }

    if (actorCtx) {
      this.renderer.setContext(ctx);
      this.scenery.compositeActors(ctx);
    }

    // Rain cloud weather sits in front of the play area — the downpour streaks
    // read clearly over the balloons it is slowing. Drawn after the actor
    // composite so the rain column never casts a shadow.
    if (actorCtx) {
      for (const b of this.balloons) {
        if (b.state === 'popping') this.renderer.drawBalloon(b);
      }
      this.renderer.drawPopFx();
    }
    this.renderer.drawFiretruckWater(this.firetruck);
    for (const { toy, layer, draw } of this.roster) {
      if (layer === 'weather') draw(toy);
    }

    if (actorCtx) this.scenery.drawPost(ctx, t);

    // Spawn buttons (UI) — each hides itself while its toy is out, and all of them
    // are gone during the finale (when spawning is disabled).
    if (this.finaleState === 'none') {
      for (const { drawButton } of this.roster) drawButton();
    }

    // Finale fade overlay
    if (this.finaleState === 'fading') {
      const fadeAlpha = Math.min(1, this.finaleTimer / FINALE_FADE_DURATION);
      ctx.fillStyle = `rgba(135, 206, 235, ${fadeAlpha})`;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    ctx.restore();
  }

  private spawnBalloon(): void {
    const speedMul = this.session.getSpeedMultiplier(this.elapsed);
    const sizeMul = this.session.getSizeMultiplier(this.elapsed);

    // Check for special balloon
    const hasSpecialOnScreen = this.balloons.some(b => b.specialType !== undefined);
    if (!hasSpecialOnScreen && Math.random() < SPECIAL_SPAWN_CHANCE) {
      const types: SpecialType[] = ['star', 'animal-cat', 'animal-frog', 'animal-bird', 'rainbow'];
      const type = types[Math.floor(Math.random() * types.length)];
      const b = Balloon.createSpecial(this.width, this.height, type);
      this.balloons.push(b);
      return;
    }

    const b = new Balloon(this.width, this.height, speedMul, sizeMul);
    b.number = this.weightedRandomNumber();
    this.balloons.push(b);
  }

  private weightedRandomNumber(): number {
    const totalWeight = NUMBER_WEIGHTS.reduce((sum, w) => sum + w, 0);
    let r = Math.random() * totalWeight;
    for (let i = 1; i < NUMBER_WEIGHTS.length; i++) {
      r -= NUMBER_WEIGHTS[i];
      if (r <= 0) return i;
    }
    return 1;
  }

  private static DRAG_THRESHOLD = 10; // px before a touch counts as drag vs tap

  private tapBalloon(b: Balloon): void {
    const isSpecial = b.specialType !== undefined;
    const result = b.tap();

    // Balloon was already popping/dead (e.g. dart-popped mid-drag) — do nothing.
    if (result === 'ignored') return;

    this.lastPopX = b.x;
    this.lastPopY = b.y;

    // Increment surprise counter
    const increment = isSpecial ? SPECIAL_SURPRISE_INCREMENT : 1;
    this.surprise.incrementCounter(increment);

    if (result === 'decremented') {
      this.audio.playTap();
    } else {
      this.audio.playPop();
      if (isSpecial) {
        this.playSpecialPopSound(b);
      }
      if (navigator.vibrate) {
        navigator.vibrate(VIBRATE_DURATION);
      }
    }
  }

  // A homing missile destroys MISSILE_DAMAGE layers at once (e.g. a 4 → 2).
  // Reuses tapBalloon so surprise counting, sounds and vibration stay consistent;
  // once the balloon is popping the extra taps are harmlessly ignored.
  private missileHit(b: Balloon): void {
    for (let i = 0; i < MISSILE_DAMAGE; i++) {
      this.tapBalloon(b);
    }
  }

  // Each bulldozer crush "bite" taps the pinned balloon once (decrement, or pop
  // at 1). Reuses tapBalloon so surprise counting and pop sounds stay consistent,
  // layering a crunchy squish on top.
  private crushBalloon(b: Balloon): void {
    this.audio.playBulldozerCrush();
    this.tapBalloon(b);
  }

  // The excavator devours its catch in ONE big chomp: the bite pops the balloon
  // outright whatever its number — the only full-pop-in-one in the game.
  // Collapsing the count before the tap keeps all pop bookkeeping (surprise
  // counting, pop sound, vibration) flowing through tapBalloon, and counts the
  // whole balloon as a single pop, layering a metallic bite on top.
  private chompBalloon(b: Balloon): void {
    this.audio.playExcavatorChomp();
    b.number = 1;
    this.tapBalloon(b);
  }

  private jeepBonk(b: Balloon): void {
    this.audio.playJeepBonk();
    this.tapBalloon(b);
  }

  private wheeledExcavatorBonk(b: Balloon): void {
    this.audio.playWheeledExcavatorBonk();
    this.tapBalloon(b);
  }

  private findBalloon(x: number, y: number): Balloon | null {
    for (let i = this.balloons.length - 1; i >= 0; i--) {
      // Loaded balloons belong to the tractor — not grabbable or tappable.
      if (this.balloons[i].loaded) continue;
      if (this.balloons[i].hitTest(x, y)) return this.balloons[i];
    }
    return null;
  }

  // The toy a finger at (x, y) gets hold of, if any: the topmost one, as drawn.
  private grabToy(id: number, x: number, y: number): Toy | null {
    for (let i = this.roster.length - 1; i >= 0; i--) {
      const { toy } = this.roster[i];
      if (toy.tryGrab(id, x, y)) return toy;
    }
    return null;
  }

  private handlePointerDown(id: number, x: number, y: number): void {
    // A mouse button let go of outside the window never told us.
    this.letGoOfToy(id);

    // Spawn buttons take priority (never during the finale)
    if (this.finaleState === 'none') {
      for (const { toy, playSpawn } of this.roster) {
        if (toy.trySpawn(x, y)) {
          playSpawn();
          return;
        }
      }
    }

    // Bubbles pop whatever else the finger lands on
    if (this.surprise.bubbleHitTest(x, y)) this.audio.playBubbleBloop();

    const toy = this.grabToy(id, x, y);
    if (toy) {
      this.holds.set(id, { toy, startX: x, startY: y, under: this.findBalloon(x, y) });
      return;
    }

    // A tap in the play area becomes the plane's focus point.
    this.focusX = x;
    this.focusY = y;

    const b = this.findBalloon(x, y);
    if (b) {
      // Finale balloon: check tap delay
      if (b.isFinale && this.elapsed - this.finaleSpawnTime < FINALE_TAP_DELAY) {
        return;
      }

      if (b.isDraggable) {
        this.grader.cancelLift(b);
        b.dragged = true;
        this.drags.set(id, { balloon: b, startX: x, startY: y, moved: false });
      } else {
        // Special/finale balloons: tap immediately
        this.tapBalloon(b);

        // Handle finale balloon pop
        if (b.isFinale) {
          this.startFinaleCelebration(b);
        }
      }
    }
  }

  private handlePointerMove(id: number, x: number, y: number): void {
    // Desktop: the plane's focus follows the cursor continuously (mouse uses id
    // -1). Touch keeps the focus at the last tap (set in handlePointerDown), so
    // dragging a balloon or the helicopter doesn't drag the focus with it.
    if (id === -1) {
      this.focusX = x;
      this.focusY = y;
    }

    const hold = this.holds.get(id);
    if (hold) {
      if (Math.hypot(x - hold.startX, y - hold.startY) >= Game.DRAG_THRESHOLD) hold.under = null;
      // If the toy has had its time and left, the finger just carries on with nothing.
      hold.toy.drag(id, x, y);
      return;
    }

    const drag = this.drags.get(id);
    if (!drag) return;
    const dx = x - drag.startX;
    const dy = y - drag.startY;
    if (!drag.moved && dx * dx + dy * dy >= Game.DRAG_THRESHOLD * Game.DRAG_THRESHOLD) {
      drag.moved = true;
    }
    if (drag.moved) {
      drag.balloon.x = x;
      drag.balloon.y = y;
      drag.balloon.baseX = x;
    }
  }

  private handlePointerUp(id: number): void {
    const hold = this.letGoOfToy(id);
    if (hold) {
      const { under, startX, startY } = hold;
      if (under && !under.loaded && this.balloons.includes(under) && under.hitTest(under.x, under.y)) {
        this.focusX = startX;
        this.focusY = startY;
        this.tapBalloon(under);
      }
      return;
    }

    const drag = this.drags.get(id);
    if (!drag) return;
    drag.balloon.dragged = false;
    if (!drag.moved) {
      this.tapBalloon(drag.balloon);
    } else if (this.tractor.tryDrop(drag.balloon)) {
      // Dropped onto the trailer — the tractor now carries it.
      this.audio.playTractorLoad();
    }
    this.drags.delete(id);
  }

  private letGoOfToy(id: number): ToyHold | undefined {
    const hold = this.holds.get(id);
    this.holds.delete(id);
    hold?.toy.release(id);
    return hold;
  }

  // Take everything out of every finger's grip.
  private dropDrags(): void {
    for (const { balloon } of this.drags.values()) balloon.dragged = false;
    this.drags.clear();
    for (const { toy } of this.holds.values()) toy.letGo();
    this.holds.clear();
  }

  // ── Sound helpers ─────────────────────────────────────────────────────────

  private playSurpriseSound(type: SurpriseEventType): void {
    const event = this.surprise.getActiveEvent();
    switch (type) {
      case 'rainbow': this.audio.playRainbowWhoosh(); break;
      case 'confetti': this.audio.playConfettiPatter(); break;
      case 'starburst': this.audio.playStarSparkle(); break;
      case 'silly':
        if (event?.sillySound) {
          switch (event.sillySound) {
            case 'quack': this.audio.playQuack(); break;
            case 'boing': this.audio.playBoing(); break;
            case 'slideWhistle': this.audio.playSlideWhistle(); break;
            case 'giggle': this.audio.playGiggle(); break;
          }
        }
        break;
    }
  }

  private playSpecialPopSound(b: Balloon): void {
    switch (b.specialType) {
      case 'star': this.audio.playStarChime(); break;
      case 'animal-cat': this.audio.playMeow(); break;
      case 'animal-frog': this.audio.playRibbit(); break;
      case 'animal-bird': this.audio.playTweet(); break;
      case 'rainbow': this.audio.playRainbowHarp(); break;
    }
  }

  // ── Finale logic ──────────────────────────────────────────────────────────

  private enterFinale(): void {
    this.finaleState = 'waiting';
    this.finaleTimer = 0;
    this.dropDrags();
    // Put every toy away (projectiles included), which also lets go of any balloon
    // they were holding.
    for (const { toy } of this.roster) toy.clear();
  }

  private updateFinale(dt: number): void {
    this.finaleTimer += dt;

    switch (this.finaleState) {
      case 'waiting':
        if (this.balloons.length === 0 || this.finaleTimer >= FINALE_WAIT_TIMEOUT) {
          this.balloons = [];
          this.spawnFinaleBalloon();
          this.finaleState = 'balloon';
        }
        break;
      case 'balloon':
        // Waiting for player to pop — handled in handlePointerDown
        break;
      case 'celebrating':
        if (this.finaleTimer >= FINALE_CELEBRATION_DURATION) {
          this.finaleState = 'fading';
          this.finaleTimer = 0;
        }
        break;
      case 'fading':
        if (this.finaleTimer >= FINALE_FADE_DURATION) {
          this.finaleState = 'done';
          this.showPlayAgain();
        }
        break;
    }
  }

  private spawnFinaleBalloon(): void {
    const b = Balloon.createFinale(this.width, this.height);
    this.balloons.push(b);
    this.finaleSpawnTime = this.elapsed;
  }

  private startFinaleCelebration(b: Balloon): void {
    this.lastPopX = b.x;
    this.lastPopY = b.y;
    this.audio.playFinaleCelebration();
    this.surprise.forceFinaleEvents(b.x, b.y);
    this.finaleState = 'celebrating';
    this.finaleTimer = 0;
  }

  // ── Play again / reset ────────────────────────────────────────────────────

  private showPlayAgain(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
    this.onPlayAgain();
  }

  reset(): void {
    this.balloons = [];
    this.elapsed = 0;
    this.spawnTimer = 0;
    this.previousPhase = 1;
    this.finaleState = 'none';
    this.finaleTimer = 0;
    this.finaleSpawnTime = 0;
    this.lastPopX = 0;
    this.lastPopY = 0;
    this.surprise.reset();
    this.surprise.setScreenSize(this.width, this.height);
    for (const { toy } of this.roster) toy.reset();
    this.focusX = this.width / 2;
    this.focusY = this.height / 2;
    this.session.reset();
    this.dropDrags();

    this.running = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  // ── Event binding ─────────────────────────────────────────────────────────

  private bindEvents(): void {
    // Touch events
    this.canvas.addEventListener('touchstart', (e: TouchEvent) => {
      e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        this.handlePointerDown(t.identifier, t.clientX, t.clientY);
      }
    }, { passive: false });

    this.canvas.addEventListener('touchmove', (e: TouchEvent) => {
      e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        this.handlePointerMove(t.identifier, t.clientX, t.clientY);
      }
    }, { passive: false });

    this.canvas.addEventListener('touchend', (e: TouchEvent) => {
      e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        this.handlePointerUp(e.changedTouches[i].identifier);
      }
    }, { passive: false });

    this.canvas.addEventListener('touchcancel', (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        this.handlePointerUp(e.changedTouches[i].identifier);
      }
    });

    // Mouse fallback for desktop (use id -1)
    this.canvas.addEventListener('mousedown', (e: MouseEvent) => {
      this.handlePointerDown(-1, e.clientX, e.clientY);
    });

    window.addEventListener('mousemove', (e: MouseEvent) => {
      this.handlePointerMove(-1, e.clientX, e.clientY);
    });

    window.addEventListener('mouseup', () => {
      this.handlePointerUp(-1);
    });

    // Resize
    window.addEventListener('resize', () => this.handleResize());

    // Visibility change (pause/resume)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.running = false;
        cancelAnimationFrame(this.rafId);
        this.dropDrags();
      } else {
        this.running = true;
        this.lastTime = performance.now();
        this.rafId = requestAnimationFrame(this.loop);
      }
    });
  }

  private handleResize(): void {
    const native = window.devicePixelRatio || 1;
    if (!this.quality || this.quality.nativeDpr !== native) this.quality = new QualityGovernor(native);
    this.dpr = this.quality.dpr;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    updateButtonInsets(this.canvas);
    this.surprise.setScreenSize(this.width, this.height);
    for (const { toy } of this.roster) toy.setScreenSize(this.width, this.height);
    this.scenery.resize(this.width, this.height, this.dpr);
  }
}
