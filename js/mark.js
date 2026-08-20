/* mark.js — the Seismic mark.
 *
 * The mark is painted straight onto a canvas from vector data, so it always
 * shows up, even when the page is opened from the file system and the PNG in
 * /assets can't be fetched. When the page is served over http(s) the PNG is
 * loaded and repainted over the canvas for a pixel-exact mark.
 *
 * Coordinates are in the original 400x400 artboard.
 */
window.SG = window.SG || {};

SG.MARK = {
  size: 400,
  unit: 70,                       // artboard px per world unit
  colors: {
    dark:  '#593D49',
    mid:   '#6D5660',
    light: '#745F68',
    pale:  '#8A767F',
    spike: '#614551',
    seam:  '#E8E3E5'
  },
  outline: [[197,47],[277,88],[289,103],[303,238],[263,357],[168,355],[92,232]],
  facets: [
    { p:[[193,110],[271,205],[168,355],[92,232]], c:'#593D49' },   // front rhombus
    { p:[[197,47],[277,88],[271,205],[193,110]],  c:'#6D5660' },   // upper right
    { p:[[277,88],[289,103],[303,238],[271,205]], c:'#8A767F' },   // right sliver
    { p:[[271,205],[303,238],[263,357],[168,355]],c:'#745F68' },   // lower right
    { p:[[197,47],[193,110],[92,232]],            c:'#614551' }    // left spike
  ],
  seams: [
    [[197,47],[193,110]], [[193,110],[271,205]], [[193,110],[92,232]],
    [[271,205],[168,355]], [[271,205],[303,238]], [[277,88],[271,205]]
  ]
};

/* World-space helpers: the artboard is mapped so the mark is ~4.4 units tall. */
SG.MARK.plane = SG.MARK.size / SG.MARK.unit;          // full artboard, in units
SG.MARK.offsetX = (200 - 197) / SG.MARK.unit;         // artboard centre vs. trace origin

/* Paint the mark on a 2D context of the given square size. */
SG.paintMark = function(ctx, size){
  var M = SG.MARK, k = size / M.size;

  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.scale(k, k);

  function trace(pts){
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for(var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
  }

  trace(M.outline);
  ctx.clip();                                   // keep every stroke inside the mark

  M.facets.forEach(function(f){
    trace(f.p);
    ctx.fillStyle = f.c;
    ctx.fill();
  });

  ctx.strokeStyle = M.colors.seam;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  M.seams.forEach(function(s){
    ctx.beginPath();
    ctx.moveTo(s[0][0], s[0][1]);
    ctx.lineTo(s[1][0], s[1][1]);
    ctx.stroke();
  });

  ctx.restore();
};

/* Fill every <canvas data-mark> in the document. */
SG.paintMarkElements = function(){
  document.querySelectorAll('[data-mark]').forEach(function(cv){
    SG.paintMark(cv.getContext('2d'), cv.width);
  });
};

/* A THREE.CanvasTexture of the mark, upgraded to the PNG when it is reachable. */
SG.createMarkTexture = function(renderer){
  var cv = document.createElement('canvas');
  cv.width = cv.height = 512;
  SG.paintMark(cv.getContext('2d'), 512);

  var tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();

  // file:// can't fetch the PNG, and drawing it would taint the canvas, so only
  // try the upgrade when the page is actually served.
  if(location.protocol === 'http:' || location.protocol === 'https:'){
    var img = new Image();
    img.onload = function(){
      var ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, 512, 512);
      ctx.drawImage(img, 0, 0, 512, 512);
      tex.needsUpdate = true;
      SG.paintMarkElements = function(){};      // HTML marks already painted
    };
    img.onerror = function(){ /* vector mark stays — nothing to do */ };
    img.src = 'assets/seismic-logo.png';
  }

  return tex;
};

/* The mark's silhouette as a THREE.Shape, for extruding a solid block. */
SG.markShape = function(){
  var M = SG.MARK, u = M.unit, s = new THREE.Shape();
  M.outline.forEach(function(p, i){
    var x = (p[0] - 197) / u, y = (200 - p[1]) / u;
    if(i) s.lineTo(x, y); else s.moveTo(x, y);
  });
  s.closePath();
  return s;
};
