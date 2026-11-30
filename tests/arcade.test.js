import test from 'node:test';
import assert from 'node:assert/strict';
import { BIGCRAB_HP, spawnBigCrab, BOSS_HP, CRAB_HP, SLUG, slugMuzzle, createGame, spawnCrab, spawnRebel, startGame, step, _internal } from '../src/arcade/game.js';
import { ARENA, groundAt, LEVEL_END, PIECES, SCRIPT } from '../src/arcade/level.js';

const run = (g, input, frames) => { const seen = []; for (let i = 0; i < frames; i++) { step(g, typeof input === 'function' ? input(i) : input); seen.push(...g.events.map((e) => e.name)); } return seen; };
const playing = () => { const g = createGame(3); startGame(g); g.scriptIndex = SCRIPT.length; run(g, {}, 130); return g; };

test('the ground is continuous across the three Mission 1 pieces (no wall the player cannot walk over)', () => {
  for (let x = 1; x < LEVEL_END; x++) assert.ok(Math.abs(groundAt(x) - groundAt(x - 1)) <= 3, `step at x=${x}`);
  assert.equal(PIECES.at(-1).x + PIECES.at(-1).w, LEVEL_END);
});

test('title screen waits for START, then the mission begins with the banner', () => {
  const g = createGame(1);
  run(g, {}, 30);
  assert.equal(g.phase, 'title');
  const seen = run(g, (i) => ({ start: i === 0 }), 2);
  assert.equal(g.phase, 'playing');
  assert.ok(seen.includes('missionStart'));
  assert.equal(g.banner.text, 'MISSION 1 START');
});

test('one hit kills Marco (no health bar); he respawns with a life less and 60 on the clock', () => {
  const g = playing();
  g.time = 31;
  _internal.killPlayer(g);
  run(g, {}, 100);
  assert.equal(g.lives, 1);
  assert.equal(g.player.dead, false);
  assert.equal(g.time, 60);
  assert.ok(g.player.invuln > 0, 'respawn is briefly invulnerable');
});

test('the handgun shoots once per press; the heavy machine gun fires while held and runs dry back to the handgun', () => {
  const g = playing();
  run(g, { shoot: true }, 30);
  assert.equal(g.bullets.length, 1);
  g.player.weapon = 'H'; g.player.ammo = 5;
  run(g, { shoot: true }, 40);
  assert.equal(g.player.weapon, 'P');
  assert.equal(g.player.ammo, Infinity);
});

test('a handgun bullet is not piercing: it kills only the first rebel in its path', () => {
  const g = playing();
  // spawned far-to-near so array order differs from distance order
  const row = [72, 66, 60].map((dx) => spawnRebel(g, g.player.x + dx, 'idle'));
  row.forEach((e) => { e.state = 'throw'; e.t = -500; });
  run(g, (i) => ({ shoot: i === 0 }), 30);
  assert.deepEqual(row.map((e) => e.state === 'dead'), [false, false, true]);
  assert.equal(g.player.ammo, Infinity, 'the handgun never runs out');
});

test('the heavy machine gun throws spent casings back that bounce, lie on the ground, then vanish', () => {
  const g = playing();
  g.player.weapon = 'H'; g.player.ammo = 50;
  run(g, { shoot: true }, 20);
  assert.ok(g.casings.length >= 3);
  assert.ok(g.casings.every((c) => c.vx < 0), 'thrown back (Marco faces right)');
  const seen = run(g, {}, 40);
  assert.ok(seen.includes('casing'), 'they bounce');
  assert.ok(g.casings.some((c) => c.restT > 0 && Math.abs(c.y - groundAt(c.x)) < 1), 'and come to rest on the ground');
  run(g, {}, 80);
  assert.equal(g.casings.length, 0);
});

test('the handgun drops no casings; the cannon of Huge Hermit drops a big one that sinks in the sea', () => {
  const g = playing();
  run(g, (i) => ({ shoot: i % 10 === 0 }), 60);
  assert.equal(g.casings.length, 0);
  _internal.enterArena(g);
  while (g.boss.state === 'enter') step(g, {});
  g.player.invuln = 1e9;
  _internal.hitBoss(g, BOSS_HP / 2 + 1);
  let big = false, sank = false;
  for (let i = 0; i < 600; i++) {
    step(g, {});
    const c = g.casings.find((k) => k.size === 2);
    if (c) big = true;
    if (big && !c) { sank = true; break; }
  }
  assert.ok(big && sank);
});

test('shooting a rebel next to you uses the knife, as in the arcade', () => {
  const g = playing();
  const e = spawnRebel(g, g.player.x + 14, 'idle');
  const seen = run(g, (i) => ({ shoot: i === 0 }), 2);
  assert.ok(seen.includes('knife'));
  assert.equal(e.state, 'dead');
  assert.equal(e.deathAnim, 'rebel.death.cut');
  assert.equal(g.bullets.length, 0);
});

test('an unaware rebel panics when Marco shows up, then attacks with a knife at close range', () => {
  const g = playing();
  const e = spawnRebel(g, g.player.x + 120, 'chat');
  run(g, {}, 2);
  assert.equal(e.state, 'scared');
  g.rand = () => 0.9; // choose the knife rush
  run(g, {}, 45);
  assert.equal(e.state, 'run');
  g.player.invuln = 0;
  const seen = run(g, {}, 160);
  assert.ok(seen.includes('playerDie'), 'the rebel reached Marco and stabbed him');
});

test('rebel stick grenades arc toward Marco and kill him if he stands still', () => {
  const g = playing();
  g.player.invuln = 0;
  const e = spawnRebel(g, g.player.x + 120, 'grenadier');
  e.cool = 1;
  const seen = run(g, {}, 200);
  assert.ok(seen.includes('enemyThrow'));
  assert.ok(seen.includes('playerDie'));
});

test('freed P.O.W.s walk to Marco, hand over their item, salute and run off', () => {
  const g = playing();
  g.prisoners.push({ id: 99, x: g.player.x + 40, y: groundAt(g.player.x + 40), state: 'tied', t: 0, drop: 'H', facing: -1 });
  run(g, (i) => ({ shoot: i === 0 }), 3);
  const pw = g.prisoners[0];
  assert.equal(pw.state, 'walk');
  const seen = run(g, {}, 120);
  assert.ok(seen.includes('thankYou'));
  assert.equal(g.pows, 1);
  run(g, { right: true }, 40);
  assert.equal(g.player.weapon, 'H', 'walking over the dropped crate gives the Heavy Machine Gun');
  assert.equal(g.player.ammo, 200);
});

test('grenades bounce once and blow up nearby rebels', () => {
  const g = playing();
  const e = spawnRebel(g, g.player.x + 120, 'idle');
  e.state = 'throw'; e.t = -500; // keep him standing where the grenade lands (about 120 px out)
  const seen = run(g, (i) => ({ bomb: i === 0 }), 120);
  assert.equal(g.player.bombs, 9);
  assert.ok(seen.includes('explode'));
  assert.equal(e.state, 'dead');
});

test('the TIME counter kills Marco when it runs out', () => {
  const g = playing();
  g.time = 1; g.timeT = 0;
  const seen = run(g, {}, 130);
  assert.ok(seen.includes('playerDie'));
});

test('losing the last life offers a CONTINUE countdown, then GAME OVER', () => {
  const g = playing();
  g.lives = 0;
  _internal.killPlayer(g);
  run(g, {}, 100);
  assert.equal(g.phase, 'continue');
  run(g, {}, 10 * 60 + 2);
  assert.equal(g.phase, 'gameover');
});

test('a Chowmein Conga crab takes several handgun bullets, then melts with its own death animation', () => {
  const g = playing();
  g.player.invuln = 1e9;
  const c = spawnCrab(g, g.player.x + 110);
  run(g, (i) => ({ shoot: i % 8 === 0 && i < 8 * (CRAB_HP - 1) }), 8 * (CRAB_HP - 1));
  run(g, {}, 20);
  assert.equal(c.state !== 'dead', true, 'still alive one bullet short');
  const seen = run(g, (i) => ({ shoot: i === 0 }), 20);
  assert.ok(seen.includes('enemyDie'));
  assert.equal(c.deathAnim, 'crab.death');
});

test('a crab crawls up to Marco and its claw swipe kills him', () => {
  const g = playing();
  g.player.invuln = 0;
  spawnCrab(g, g.player.x + 120);
  const seen = run(g, {}, 400);
  assert.ok(seen.includes('crabSwipe'));
  assert.ok(seen.includes('playerDie'));
});

const bigCrabReady = (dx) => {
  const g = playing();
  const e = spawnBigCrab(g, g.player.x + dx);
  e.state = 'idle'; e.cool = 999;
  return { g, e };
};

test('Ohumein Conga has a big hit box and soaks 40 hits before it sinks into the sand', () => {
  const { g, e } = bigCrabReady(140);
  g.player.invuln = 1e9;
  g.player.y -= 0; // standing: bullets fly at chest height, well inside its 74 px tall body
  let shots = 0;
  for (let i = 0; i < 2000 && e.state !== 'dead'; i++) { step(g, { shoot: i % 2 === 0 }); if (g.events.some((v) => v.name === 'shoot')) shots++; }
  assert.equal(e.state, 'dead');
  assert.equal(e.deathAnim, 'bigcrab.death');
  assert.ok(shots >= BIGCRAB_HP, `took ${shots} shots`);
});

test('Ohumein Conga spits bubbles that burst on Marco, and slams its claw at close range', () => {
  const far = bigCrabReady(150);
  far.g.player.invuln = 0;
  far.e.cool = 1; far.g.rand = () => 0.1; // choose the spit
  const seen = run(far.g, {}, 200);
  assert.ok(seen.includes('bubble'));
  assert.ok(seen.includes('playerDie'), 'a bubble got him');

  const near = bigCrabReady(70);
  near.g.player.invuln = 0;
  near.e.cool = 1;
  const seen2 = run(near.g, {}, 80);
  assert.ok(seen2.includes('bigcrabSlam'));
  assert.ok(seen2.includes('playerDie'), 'the claw reaches 70 px');
});

test('the knife takes half a crab in one cut', () => {
  const g = playing();
  const c = spawnCrab(g, g.player.x + 16);
  run(g, (i) => ({ shoot: i === 0 }), 2);
  assert.equal(c.hp, CRAB_HP - 3);
});

const inSlug = () => {
  const g = playing();
  g.vehicle = { x: g.player.x + 30, y: groundAt(g.player.x + 30), hp: SLUG.hp, cool: 0 };
  const seen = run(g, { right: true }, 40);
  assert.ok(seen.includes('slugEnter'));
  run(g, {}, 30); // climb-in animation
  return g;
};

test('walking into the parked Metal Slug climbs in; the vulcan fires where it points', () => {
  const g = inSlug();
  assert.equal(g.player.riding, true);
  run(g, { shoot: true }, 12);
  assert.ok(g.bullets.length >= 2);
  assert.ok(g.bullets.every((b) => b.vx > 0 && b.vy === 0), 'level to the right');
  g.bullets = [];
  run(g, { up: true }, 40);
  run(g, { up: true, shoot: true }, 6);
  assert.ok(g.bullets.at(-1).vy < -8, 'after turning, straight up');
});

test('the Metal Slug tilts its hull nose-up climbing the wreck and nose-down coming off it', () => {
  const g = inSlug();
  const seenSlopes = new Set();
  // drive over the wrecked ship (it starts at x = 1610): the bow ramp rises, the stern slopes back down
  g.player.x = 1700; g.vehicle.x = 1700; g.player.y = groundAt(1700); g.camX = 1600; g.scriptIndex = 999; g.enemies = [];
  for (let i = 0; i < 900; i++) { g.player.invuln = 99; step(g, { right: true }); if (g.player.grounded) seenSlopes.add(g.player.slope); g.camX = Math.max(g.camX, g.player.x - 150); }
  assert.ok([...seenSlopes].some((k) => k > 0), 'nose up somewhere');
  assert.ok([...seenSlopes].some((k) => k < 0), 'nose down somewhere');
});

test('down squats the Metal Slug, lowering the vulcan; a hit plays the recoil and the wreck throws the gun mount', () => {
  const g = inSlug();
  const high = slugMuzzle(g.player).y;
  run(g, { down: true }, 30);
  assert.ok(g.player.crouch);
  assert.ok(slugMuzzle(g.player).y > high + 10, 'muzzle lower when squatting');
  run(g, {}, 20);
  assert.equal(g.player.crouchT, 0, 'stands back up');
  g.player.invuln = 0; _internal.killPlayer(g);
  assert.equal(g.player.hitT, SLUG.hitFrames);
  g.player.invuln = 0; _internal.killPlayer(g);
  g.player.invuln = 0; _internal.killPlayer(g);
  assert.ok(g.casings.some((c) => c.anim === 'slug.debris'));
});

test('hits wear down the Metal Slug armour instead of killing Marco; the third destroys it and he bails out alive', () => {
  const g = inSlug();
  for (let i = 0; i < 3; i++) { g.player.invuln = 0; _internal.killPlayer(g); }
  assert.equal(g.player.dead, false);
  assert.equal(g.player.riding, false);
  assert.equal(g.vehicle, null);
  assert.ok(g.player.invuln > 0);
});

test('down + jump bails out of the Metal Slug, which stays parked for later', () => {
  const g = inSlug();
  const seen = run(g, (i) => ({ down: true, jump: i === 0 }), 2);
  assert.ok(seen.includes('slugExit'));
  assert.equal(g.player.riding, false);
  assert.ok(g.vehicle && g.vehicle.hp === SLUG.hp);
  run(g, {}, 80); // lands back on (and in) the tank once the cool-down is over
  assert.equal(g.player.riding, true);
});

test('the Metal Slug cannon uses the bomb count and blows up rebels ahead', () => {
  const g = inSlug();
  const e = spawnRebel(g, g.player.x + 90, 'idle');
  e.state = 'throw'; e.t = -500;
  const seen = run(g, (i) => ({ bomb: i === 0 }), 60);
  assert.ok(seen.includes('cannon'));
  assert.equal(g.player.bombs, 9);
  assert.equal(e.state, 'dead');
});

const onFerry = () => { const g = playing(); _internal.enterArena(g); return g; };
const bossReady = (g) => { while (g.boss.state === 'enter') step(g, {}); };

test('clearing the last jungle wave fades to the ferry, where Huge Hermit wades in from the left', () => {
  const g = playing();
  g.lock = { x: g.camX, final: true, engaged: true };
  const seen = run(g, {}, 100);
  assert.ok(seen.includes('bossAppear'));
  assert.equal(g.arena, true);
  assert.equal(g.camX, ARENA.x);
  assert.equal(g.player.y, groundAt(g.player.x), 'Marco stands on the ferry deck');
  assert.ok(g.boss.x < g.player.x, 'the boss is behind (left of) the ferry');
  run(g, { right: true }, 300);
  assert.ok(g.player.x <= ARENA.x + ARENA.maxX, 'Marco cannot walk off the ferry');
});

test('Huge Hermit lobs fireballs onto the deck that kill Marco if he stands still', () => {
  const g = onFerry();
  bossReady(g);
  const seen = run(g, {}, 400);
  assert.ok(seen.includes('bossShoot'));
  assert.ok(seen.includes('playerDie'));
});

test('at half health Huge Hermit deploys its cannon and fires heavy shells', () => {
  const g = onFerry();
  bossReady(g);
  g.player.invuln = 1e9;
  _internal.hitBoss(g, BOSS_HP / 2);
  const seen = run(g, {}, 600);
  assert.ok(seen.includes('bossDeploy'));
  assert.ok(g.boss.phase2);
  assert.ok(seen.includes('bossCannon'));
});

test('a shell that falls short drops into the sea with a splash and hurts nobody', () => {
  const g = onFerry();
  bossReady(g);
  g.player.invuln = 0;
  g.grenades.push({ id: 1, from: 'e', kind: 'shell', x: ARENA.x + 60, y: 120, vx: 0, vy: 2, a: 0.1, bounces: 1, t: 0, radius: 26, anim: 'fx.boom.grenade' });
  const seen = run(g, {}, 60);
  assert.ok(seen.includes('splash'));
  assert.ok(!seen.includes('explode'));
  assert.ok(g.effects.some((e) => e.anim === 'fx.splash.large'));
  assert.equal(g.player.dead, false);
});

test('Huge Hermit wades with spray at its feet, smokes once badly hurt, and attacks faster as it weakens', () => {
  const gap = (hp) => {
    const g = onFerry();
    bossReady(g);
    g.player.invuln = 1e9;
    g.boss.hp = hp; g.boss.phase2 = hp <= BOSS_HP / 2;
    let first = null, wet = false, smoke = false;
    for (let i = 0; i < 400; i++) {
      step(g, {});
      if (g.effects.some((e) => e.anim === 'fx.splash.small')) wet = true;
      if (g.effects.some((e) => e.anim === 'fx.smoke')) smoke = true;
      if (first === null && g.boss.state !== 'walk') first = i;
    }
    return { first, wet, smoke };
  };
  const full = gap(BOSS_HP), low = gap(10);
  assert.ok(full.wet);
  assert.equal(full.smoke, false);
  assert.equal(low.smoke, true);
  assert.ok(low.first < full.first, `attacks after ${low.first} frames when weak vs ${full.first} at full health`);
});

test('handgun shots aimed left damage the boss; each bullet counts once', () => {
  const g = onFerry();
  bossReady(g);
  g.player.invuln = 1e9;
  run(g, (i) => ({ left: true, shoot: i % 2 === 0 }), 120);
  assert.ok(g.boss.hp < BOSS_HP && g.boss.hp >= BOSS_HP - 60, `boss hp ${g.boss.hp}`);
});

test('a bot that cannot die clears every screen lock and completes Mission 1', () => {
  const g = createGame(11);
  startGame(g);
  // the bot turns to the nearest live rebel on screen, otherwise walks right; stops once the mission is over
  const seen = [];
  for (let i = 0; i < 60 * 60 * 6 && g.phase !== 'complete'; i++) {
    g.player.invuln = 99; g.time = 60;
    const p = g.player;
    const foe = g.enemies.filter((e) => e.state !== 'dead' && e.x > g.camX && e.x < g.camX + 304).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
    const left = g.boss ? true : foe ? foe.x < p.x - 4 : false;
    step(g, { left, right: !left, shoot: i % 6 === 0, jump: i % 90 === 0, bomb: i % 400 === 0 });
    seen.push(...g.events.map((e) => e.name));
  }
  assert.equal(g.phase, 'complete');
  assert.ok(seen.includes('go'), 'a GO! sign appeared after a cleared lock');
  assert.ok(seen.includes('slugEnter'), 'the bot drove the Metal Slug through the jungle');
  assert.ok(seen.includes('bossDie'), 'Huge Hermit was destroyed');
  assert.ok(seen.includes('missionComplete'));
  assert.ok(g.pows >= 5, `rescued ${g.pows} P.O.W.s`);
});
