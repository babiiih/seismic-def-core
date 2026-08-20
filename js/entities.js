/* entities.js — everything that gets put into the 3D scene. */
window.SG = window.SG || {};

SG.COLORS = {
  void:   0x120E12,
  stone:  0x593D49,
  mid:    0x6D5660,
  light:  0x745F68,
  seam:   0xE8E3E5,
  breach: 0xD9873F,
  ground: 0x1E171B,
  grid:   0x3A2B32
};

SG.ARENA = 32;      // arena radius
SG.CORE_R = 4.6;    // probes breach the core here
SG.SAFE_R = 5.4;    // the golem can't walk inside this

/* Shared geometry + materials. Call once, after the renderer exists. */
SG.initAssets = function(renderer){
  var C = SG.COLORS;
  SG.tex = { mark: SG.createMarkTexture(renderer) };
  SG.geo = {
    plane:  new THREE.PlaneGeometry(SG.MARK.plane, SG.MARK.plane),
    probe:  new THREE.OctahedronGeometry(0.7),
    cage:   new THREE.OctahedronGeometry(1.02),
    ring:   new THREE.RingGeometry(0.88, 1, 64)
  };
  SG.mat = {
    mark:   new THREE.MeshBasicMaterial({ map:SG.tex.mark, transparent:true, alphaTest:0.4 }),
    floorMark: new THREE.MeshBasicMaterial({ map:SG.tex.mark, transparent:true, opacity:0.13, depthWrite:false }),
    body:   new THREE.MeshLambertMaterial({ color:C.stone }),
    probe:  new THREE.MeshLambertMaterial({ color:C.breach }),
    cage:   new THREE.MeshBasicMaterial({ color:0xF3C79B, wireframe:true, transparent:true, opacity:0.55 })
  };
};

/* A solid block of Seismic: extruded silhouette wearing the mark on both faces. */
SG.makeGem = function(depth){
  depth = depth || 0.8;
  var g = new THREE.Group();

  var body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(SG.markShape(), {
      depth: depth, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 1
    }),
    SG.mat.body
  );
  body.position.z = -depth / 2;
  body.castShadow = true;
  g.add(body);

  var front = new THREE.Mesh(SG.geo.plane, SG.mat.mark);
  front.position.set(SG.MARK.offsetX, 0, depth / 2 + 0.04);
  g.add(front);

  var back = new THREE.Mesh(SG.geo.plane, SG.mat.mark);
  back.position.set(SG.MARK.offsetX, 0, -(depth / 2 + 0.04));
  back.rotation.y = Math.PI;
  g.add(back);

  return g;
};

/* Lights. */
SG.addLights = function(scene, isTouch){
  scene.add(new THREE.HemisphereLight(0xC9B7BF, 0x1A1216, 0.9));

  var key = new THREE.DirectionalLight(0xFFF2F6, 1.0);
  key.position.set(20, 34, 16);
  key.castShadow = true;
  key.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048);
  var sc = key.shadow.camera;
  sc.left = -40; sc.right = 40; sc.top = 40; sc.bottom = -40; sc.near = 1; sc.far = 96;
  scene.add(key);

  var rim = new THREE.DirectionalLight(SG.COLORS.breach, 0.35);
  rim.position.set(-16, 10, -18);
  scene.add(rim);
};

/* Floor, grid, boundary, the mark burned into the ground, ambient shards. */
SG.buildArena = function(scene){
  var C = SG.COLORS, R = SG.ARENA, out = { shards: [] };

  var floor = new THREE.Mesh(
    new THREE.CircleGeometry(R + 2, 72),
    new THREE.MeshLambertMaterial({ color: C.ground })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  var emblem = new THREE.Mesh(SG.geo.plane, SG.mat.floorMark);
  emblem.scale.setScalar(4.6);
  emblem.rotation.x = -Math.PI / 2;
  emblem.position.y = 0.04;
  scene.add(emblem);

  var pts = [], i, a, a1, a2, r;
  for(r = 8; r <= R; r += 8){
    for(i = 0; i < 72; i++){
      a1 = i / 72 * Math.PI * 2; a2 = (i + 1) / 72 * Math.PI * 2;
      pts.push(Math.cos(a1) * r, 0.02, Math.sin(a1) * r, Math.cos(a2) * r, 0.02, Math.sin(a2) * r);
    }
  }
  for(i = 0; i < 24; i++){
    a = i / 24 * Math.PI * 2;
    pts.push(Math.cos(a) * 5, 0.02, Math.sin(a) * 5, Math.cos(a) * R, 0.02, Math.sin(a) * R);
  }
  var gg = new THREE.BufferGeometry();
  gg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  scene.add(new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: C.grid, transparent: true, opacity: 0.55 })));

  var edge = new THREE.Mesh(
    new THREE.RingGeometry(R, R + 0.4, 96),
    new THREE.MeshBasicMaterial({ color: C.light, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
  );
  edge.rotation.x = -Math.PI / 2;
  edge.position.y = 0.03;
  scene.add(edge);

  var pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(2.8, 3.6, 1.3, 8),
    new THREE.MeshLambertMaterial({ color: C.stone })
  );
  pedestal.position.y = 0.65;
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  scene.add(pedestal);

  for(i = 0; i < 34; i++){
    var m = new THREE.Mesh(
      new THREE.TetrahedronGeometry(0.3 + Math.random() * 0.45),
      new THREE.MeshLambertMaterial({ color: i % 3 ? C.mid : C.light, transparent: true, opacity: 0.5 })
    );
    a = Math.random() * Math.PI * 2; r = 12 + Math.random() * 24;
    m.position.set(Math.cos(a) * r, 4 + Math.random() * 12, Math.sin(a) * r);
    m.userData = { sp: 0.2 + Math.random() * 0.5, ph: Math.random() * 6 };
    scene.add(m);
    out.shards.push(m);
  }

  return out;
};

/* The encrypted core: an oversized Seismic block inside a shield. */
SG.buildCore = function(scene){
  var group = new THREE.Group();
  group.position.y = 4.6;

  var gem = SG.makeGem(1.4);
  gem.scale.setScalar(1.15);
  group.add(gem);

  var shell = new THREE.Mesh(
    new THREE.IcosahedronGeometry(4.0, 1),
    new THREE.MeshBasicMaterial({ color: SG.COLORS.seam, wireframe: true, transparent: true, opacity: 0.22 })
  );
  group.add(shell);

  scene.add(group);
  return { group: group, shell: shell, gem: gem };
};

/* The golem: six Seismic blocks on a simple rig. */
SG.buildGolem = function(scene){
  var golem = new THREE.Group(), rig = {};
  scene.add(golem);

  rig.torso = SG.makeGem(1.0); rig.torso.scale.setScalar(0.75); rig.torso.position.y = 2.7; golem.add(rig.torso);
  rig.head  = SG.makeGem(0.7); rig.head.scale.setScalar(0.32);  rig.head.position.y  = 5.0; golem.add(rig.head);

  rig.armL = new THREE.Group(); rig.armL.position.set(-1.65, 3.5, 0); golem.add(rig.armL);
  rig.armR = new THREE.Group(); rig.armR.position.set( 1.65, 3.5, 0); golem.add(rig.armR);
  [[rig.armL, -1], [rig.armR, 1]].forEach(function(pair){
    var a = SG.makeGem(0.5);
    a.scale.setScalar(0.26); a.position.y = -0.8; a.rotation.z = pair[1] * 0.2;
    pair[0].add(a);
  });

  rig.legL = new THREE.Group(); rig.legL.position.set(-0.72, 1.5, 0); golem.add(rig.legL);
  rig.legR = new THREE.Group(); rig.legR.position.set( 0.72, 1.5, 0); golem.add(rig.legR);
  [rig.legL, rig.legR].forEach(function(leg){
    var l = SG.makeGem(0.55);
    l.scale.setScalar(0.3); l.position.y = -0.68;
    leg.add(l);
  });

  return { group: golem, rig: rig };
};

/* A probe heading for the core. */
SG.makeProbe = function(scene, wave){
  var g = new THREE.Group();

  var m = new THREE.Mesh(SG.geo.probe, SG.mat.probe);
  m.scale.set(0.9, 1.35, 0.9);
  m.castShadow = true;
  g.add(m);

  var cage = new THREE.Mesh(SG.geo.cage, SG.mat.cage);
  cage.scale.set(0.9, 1.35, 0.9);
  g.add(cage);

  var a = Math.random() * Math.PI * 2, r = SG.ARENA + 4;
  g.position.set(Math.cos(a) * r, 1.3, Math.sin(a) * r);
  g.userData = {
    sp: 3.2 + wave * 0.38 + Math.random() * 1.3,
    ph: Math.random() * 6,
    spin: (Math.random() < 0.5 ? -1 : 1) * (0.7 + Math.random())
  };

  scene.add(g);
  return g;
};

/* Expanding seismic ring. */
SG.makeShockwave = function(scene, x, z, max){
  var mesh = new THREE.Mesh(
    SG.geo.ring,
    new THREE.MeshBasicMaterial({ color: SG.COLORS.seam, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, 0.09, z);
  scene.add(mesh);
  return { mesh: mesh, r: 0.8, max: max };
};

/* Shattered probe fragments. */
SG.makeBurst = function(scene, pos, color){
  var out = [];
  for(var i = 0; i < 7; i++){
    var m = new THREE.Mesh(
      new THREE.TetrahedronGeometry(0.22 + Math.random() * 0.24),
      new THREE.MeshLambertMaterial({ color: color, transparent: true, opacity: 1 })
    );
    m.position.copy(pos);
    m.userData = {
      v:  new THREE.Vector3((Math.random() - 0.5) * 10, 3.5 + Math.random() * 6, (Math.random() - 0.5) * 10),
      rv: new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8),
      life: 1
    };
    scene.add(m);
    out.push(m);
  }
  return out;
};
