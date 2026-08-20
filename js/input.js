/* input.js — keyboard, mouse, and touch, reduced to a movement vector. */
window.SG = window.SG || {};

SG.Input = {
  keys: {},
  joy: { id: null, ox: 0, oy: 0, dx: 0, dy: 0 },
  camTouch: null,
  drag: null,
  yawDelta: 0,          // read and cleared by the game each frame

  init: function(canvas, actions){
    var self = this;

    addEventListener('keydown', function(e){
      var k = e.key.toLowerCase();
      self.keys[k] = true;
      if(k === ' '){ e.preventDefault(); actions.slam(); }
      if(k === 'shift') actions.dash();
    });
    addEventListener('keyup', function(e){ self.keys[e.key.toLowerCase()] = false; });

    canvas.addEventListener('mousedown', function(e){ self.drag = { x: e.clientX }; });
    addEventListener('mousemove', function(e){
      if(self.drag){ self.yawDelta += (e.clientX - self.drag.x) * 0.006; self.drag.x = e.clientX; }
    });
    addEventListener('mouseup', function(){ self.drag = null; });

    var stick = document.getElementById('stick'), nub = document.getElementById('stickNub');

    canvas.addEventListener('touchstart', function(e){
      for(var i = 0; i < e.changedTouches.length; i++){
        var t = e.changedTouches[i];
        if(t.clientX < innerWidth * 0.55 && self.joy.id === null){
          self.joy.id = t.identifier; self.joy.ox = t.clientX; self.joy.oy = t.clientY;
          self.joy.dx = self.joy.dy = 0;
          stick.style.display = 'block';
          stick.style.left = (t.clientX - 60) + 'px';
          stick.style.top  = (t.clientY - 60) + 'px';
          nub.style.transform = 'translate(0,0)';
        } else if(self.camTouch === null){
          self.camTouch = { id: t.identifier, x: t.clientX };
        }
      }
    }, { passive: true });

    canvas.addEventListener('touchmove', function(e){
      for(var i = 0; i < e.changedTouches.length; i++){
        var t = e.changedTouches[i];
        if(t.identifier === self.joy.id){
          var dx = t.clientX - self.joy.ox, dy = t.clientY - self.joy.oy;
          var len = Math.hypot(dx, dy), max = 52;
          if(len > max){ dx = dx / len * max; dy = dy / len * max; }
          self.joy.dx = dx / max; self.joy.dy = dy / max;
          nub.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        } else if(self.camTouch && t.identifier === self.camTouch.id){
          self.yawDelta += (t.clientX - self.camTouch.x) * 0.008;
          self.camTouch.x = t.clientX;
        }
      }
    }, { passive: true });

    function end(e){
      for(var i = 0; i < e.changedTouches.length; i++){
        var t = e.changedTouches[i];
        if(t.identifier === self.joy.id){
          self.joy.id = null; self.joy.dx = self.joy.dy = 0;
          stick.style.display = 'none';
        }
        if(self.camTouch && t.identifier === self.camTouch.id) self.camTouch = null;
      }
    }
    canvas.addEventListener('touchend', end, { passive: true });
    canvas.addEventListener('touchcancel', end, { passive: true });

    var slamBtn = document.getElementById('slamBtn'), dashBtn = document.getElementById('dashBtn');
    if(matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window){
      slamBtn.style.display = 'flex';
      dashBtn.style.display = 'flex';
    }
    slamBtn.addEventListener('touchstart', function(e){ e.preventDefault(); actions.slam(); });
    slamBtn.addEventListener('click', actions.slam);
    dashBtn.addEventListener('touchstart', function(e){ e.preventDefault(); actions.dash(); });
    dashBtn.addEventListener('click', actions.dash);
  },

  /* Screen-space movement vector, length <= 1. */
  move: function(){
    var k = this.keys, x = 0, z = 0;
    if(k['w'] || k['arrowup'])    z += 1;
    if(k['s'] || k['arrowdown'])  z -= 1;
    if(k['d'] || k['arrowright']) x += 1;
    if(k['a'] || k['arrowleft'])  x -= 1;
    if(this.joy.id !== null){ x += this.joy.dx; z += -this.joy.dy; }
    var m = Math.hypot(x, z);
    if(m > 1){ x /= m; z /= m; }
    return { x: x, z: z };
  },

  /* Camera yaw accumulated since the last call. */
  takeYaw: function(){
    var y = this.yawDelta;
    this.yawDelta = 0;
    return y;
  }
};
