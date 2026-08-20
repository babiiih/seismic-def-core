/* game.js — scene wiring, state, and the loop. */
(function(){
'use strict';

var C = SG.COLORS, ARENA = SG.ARENA;

SG.paintMarkElements();

var isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;

var scene = new THREE.Scene();
scene.background = new THREE.Color(C.void);
scene.fog = new THREE.Fog(C.void, 40, 110);

var camera = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.1, 320);

var renderer = new THREE.WebGLRenderer({ antialias: !isTouch, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

SG.initAssets(renderer);
SG.addLights(scene, isTouch);

var arena  = SG.buildArena(scene);
var core   = SG.buildCore(scene);
var golemO = SG.buildGolem(scene);
var golem  = golemO.group, rig = golemO.rig;

var probes = [], waves = [], debris = [];

var state = {
  running: false,
  score: 0, wave: 1, integrity: 100,
  waveTimer: 0, spawnTimer: 1.2,
  slamCd: 0, dashCd: 0, dashTime: 0,
  slamAnim: 0, walk: 0, shake: 0,
  camYaw: 0, camDist: 19, camHeight: 12,
  pos: new THREE.Vector3(0, 0, 14), face: 0
};

/* ---------- actions ---------- */
function slam(){
  if(!state.running || state.slamCd > 0) return;
  state.slamCd = 1.15;
  state.slamAnim = 0.5;
  state.shake = Math.max(state.shake, 0.6);
  waves.push(SG.makeShockwave(scene, state.pos.x, state.pos.z, 11));
}
function dash(){
  if(!state.running || state.dashCd > 0) return;
  state.dashCd = 1.6;
  state.dashTime = 0.18;
}

SG.Input.init(renderer.domElement, { slam: slam, dash: dash });

/* ---------- flow ---------- */
function startGame(){
  probes.forEach(function(p){ scene.remove(p); });  probes.length = 0;
  waves.forEach(function(w){ scene.remove(w.mesh); }); waves.length = 0;
  debris.forEach(function(d){ scene.remove(d); }); debris.length = 0;

  state.running = true;
  state.score = 0; state.wave = 1; state.integrity = 100;
  state.waveTimer = 0; state.spawnTimer = 1.0;
  state.slamCd = state.dashCd = state.dashTime = state.slamAnim = state.shake = 0;
  state.walk = 0;
  state.pos.set(0, 0, 14);

  SG.HUD.score(0);
  SG.HUD.wave(1);
  SG.HUD.integrity(100);
  SG.HUD.showGame();
}
function gameOver(){
  state.running = false;
  SG.HUD.showGameOver(state.score, state.wave);
}
SG.HUD.init(startGame);

/* ---------- loop ---------- */
var clock = new THREE.Clock(), tmp = new THREE.Vector3();

function frame(){
  requestAnimationFrame(frame);
  var dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;

  arena.shards.forEach(function(s){
    s.rotation.x += dt * s.userData.sp;
    s.rotation.y += dt * s.userData.sp * 0.7;
    s.position.y += Math.sin(t * 0.6 + s.userData.ph) * dt * 0.5;
  });
  core.group.rotation.y += dt * 0.3;
  core.group.position.y = 4.6 + Math.sin(t * 0.9) * 0.25;
  core.shell.rotation.x -= dt * 0.2;
  core.shell.rotation.z += dt * 0.14;
  core.shell.material.opacity = 0.18 + Math.sin(t * 2) * 0.06;

  state.camYaw += SG.Input.takeYaw();
  if(state.running) update(dt, t);

  var sh = state.shake;
  camera.position.set(
    state.pos.x + Math.sin(state.camYaw) * state.camDist + (Math.random() - 0.5) * sh,
    state.camHeight + (Math.random() - 0.5) * sh,
    state.pos.z + Math.cos(state.camYaw) * state.camDist + (Math.random() - 0.5) * sh
  );
  camera.lookAt(state.pos.x, 2.8, state.pos.z);
  state.shake *= Math.pow(0.02, dt);

  renderer.render(scene, camera);
}

function update(dt, t){
  /* --- movement, camera-relative --- */
  var mv = SG.Input.move();
  var fx = -Math.sin(state.camYaw), fz = -Math.cos(state.camYaw);
  var dx = fx * mv.z + (-fz) * mv.x;
  var dz = fz * mv.z +   fx  * mv.x;
  var moving = Math.hypot(dx, dz) > 0.05;

  var speed = 11;
  if(state.dashTime > 0){ speed = 30; state.dashTime -= dt; }
  state.pos.x += dx * speed * dt;
  state.pos.z += dz * speed * dt;

  var d = Math.hypot(state.pos.x, state.pos.z) || 0.001;
  if(d > ARENA - 1.5){ state.pos.x *= (ARENA - 1.5) / d; state.pos.z *= (ARENA - 1.5) / d; }
  else if(d < SG.SAFE_R){ state.pos.x *= SG.SAFE_R / d; state.pos.z *= SG.SAFE_R / d; }

  if(moving) state.face = Math.atan2(dx, dz);
  golem.position.set(state.pos.x, 0, state.pos.z);
  var diff = state.face - golem.rotation.y;
  while(diff >  Math.PI) diff -= Math.PI * 2;
  while(diff < -Math.PI) diff += Math.PI * 2;
  golem.rotation.y += diff * Math.min(1, dt * 12);

  /* --- rig animation --- */
  state.walk += dt * (moving ? 8.5 : 2.2);
  var sw = Math.sin(state.walk) * (moving ? 0.55 : 0.07);
  rig.legL.rotation.x =  sw;      rig.legR.rotation.x = -sw;
  rig.armL.rotation.x = -sw * 0.7; rig.armR.rotation.x = sw * 0.7;

  if(state.slamAnim > 0){
    state.slamAnim -= dt;
    var p = 1 - state.slamAnim / 0.5;
    var crouch = p < 0.35 ? p / 0.35 : Math.max(0, 1 - (p - 0.35) / 0.3);
    rig.torso.position.y = 2.7 - crouch * 0.7;
    rig.head.position.y  = 5.0 - crouch * 0.8;
    rig.armL.rotation.x = rig.armR.rotation.x = -2.3 + crouch * 2.7;
    golem.scale.y = 1 - crouch * 0.08;
  } else {
    rig.torso.position.y = 2.7 + Math.sin(state.walk * 0.5) * 0.06;
    rig.head.position.y  = 5.0 + Math.sin(state.walk * 0.5) * 0.06;
    golem.scale.y = 1;
  }
  rig.torso.rotation.y = Math.sin(state.walk * 0.5) * 0.05;

  /* --- cooldowns --- */
  state.slamCd = Math.max(0, state.slamCd - dt);
  state.dashCd = Math.max(0, state.dashCd - dt);
  SG.HUD.cooldown(state.slamCd);
  SG.HUD.dashCooldown(state.dashCd);

  /* --- waves --- */
  state.waveTimer += dt;
  if(state.waveTimer > 18){
    state.waveTimer = 0;
    state.wave++;
    SG.HUD.wave(state.wave);
  }
  state.spawnTimer -= dt;
  if(state.spawnTimer <= 0 && probes.length < 46){
    state.spawnTimer = Math.max(0.35, 1.7 - state.wave * 0.13);
    probes.push(SG.makeProbe(scene, state.wave));
    if(state.wave > 3 && Math.random() < 0.35) probes.push(SG.makeProbe(scene, state.wave));
  }

  /* --- probes --- */
  for(var i = probes.length - 1; i >= 0; i--){
    var e = probes[i];
    tmp.set(-e.position.x, 0, -e.position.z);
    var dist = tmp.length();
    tmp.normalize();
    e.position.x += tmp.x * e.userData.sp * dt;
    e.position.z += tmp.z * e.userData.sp * dt;
    e.position.y = 1.3 + Math.sin(t * 3 + e.userData.ph) * 0.2;
    e.lookAt(0, e.position.y, 0);
    e.children[1].rotation.y += dt * e.userData.spin;
    e.children[1].rotation.x += dt * e.userData.spin * 0.6;

    if(dist < SG.CORE_R){
      debris = debris.concat(SG.makeBurst(scene, e.position, C.breach));
      scene.remove(e); probes.splice(i, 1);
      state.integrity = Math.max(0, state.integrity - 9);
      SG.HUD.integrity(state.integrity);
      SG.HUD.breach();
      state.shake = Math.max(state.shake, 0.55);
      if(state.integrity <= 0){ gameOver(); return; }
    }
  }

  /* --- shockwaves --- */
  for(i = waves.length - 1; i >= 0; i--){
    var w = waves[i];
    w.r += dt * 26;
    w.mesh.scale.setScalar(w.r);
    w.mesh.material.opacity = Math.max(0, 0.9 * (1 - w.r / w.max));

    var hits = 0;
    for(var j = probes.length - 1; j >= 0; j--){
      var q = probes[j];
      if(Math.hypot(q.position.x - w.mesh.position.x, q.position.z - w.mesh.position.z) <= w.r){
        debris = debris.concat(SG.makeBurst(scene, q.position, C.breach));
        scene.remove(q); probes.splice(j, 1);
        hits++;
      }
    }
    if(hits){
      var pts = 10 * hits + (hits > 1 ? hits * hits * 3 : 0);
      state.score += pts;
      SG.HUD.score(state.score);
      SG.HUD.combo(hits, pts);
    }
    if(w.r >= w.max){ scene.remove(w.mesh); waves.splice(i, 1); }
  }

  /* --- debris --- */
  for(i = debris.length - 1; i >= 0; i--){
    var f = debris[i], u = f.userData;
    u.v.y -= 22 * dt;
    f.position.addScaledVector(u.v, dt);
    f.rotation.x += u.rv.x * dt;
    f.rotation.y += u.rv.y * dt;
    u.life -= dt * 1.3;
    f.material.opacity = Math.max(0, u.life);
    if(u.life <= 0){ scene.remove(f); debris.splice(i, 1); }
  }

  SG.HUD.tick(dt, state.integrity);
}

addEventListener('resize', function(){
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

golem.position.copy(state.pos);
frame();
})();
