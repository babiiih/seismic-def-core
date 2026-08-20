/* hud.js — every DOM readout the game touches. */
window.SG = window.SG || {};

SG.HUD = {
  scramble: 0,
  HEX: '0123456789ABCDEF',

  init: function(onStart){
    this.el = {
      wave:       document.getElementById('wave'),
      score:      document.getElementById('score'),
      intVal:     document.getElementById('intVal'),
      bar:        document.getElementById('barFill'),
      combo:      document.getElementById('combo'),
      flash:      document.getElementById('flash'),
      cd:         document.getElementById('cdRing'),
      start:      document.getElementById('start'),
      over:       document.getElementById('over'),
      finalScore: document.getElementById('finalScore'),
      finalWave:  document.getElementById('finalWave')
    };
    document.getElementById('startBtn').addEventListener('click', onStart);
    document.getElementById('againBtn').addEventListener('click', onStart);
  },

  wave:  function(n){ this.el.wave.textContent = n; },
  score: function(n){ this.el.score.textContent = n; },

  integrity: function(v){
    this.el.bar.style.width = v + '%';
    this.el.bar.classList.toggle('low', v <= 35);
  },

  cooldown: function(s){
    this.el.cd.textContent = s > 0 ? 'SLAM ' + s.toFixed(1) + 's' : 'SLAM READY';
    document.getElementById('slamBtn').classList.toggle('cool', s > 0);
  },

  dashCooldown: function(s){
    document.getElementById('dashBtn').classList.toggle('cool', s > 0);
  },

  combo: function(n, pts){
    var e = this.el.combo;
    e.textContent = n > 1 ? n + '× SHATTER  +' + pts : '+' + pts;
    e.style.transition = 'none';
    e.style.opacity = 1;
    e.style.transform = 'translateX(-50%) translateY(0)';
    requestAnimationFrame(function(){
      e.style.transition = 'opacity .7s ease, transform .7s ease';
      e.style.opacity = 0;
      e.style.transform = 'translateX(-50%) translateY(-26px)';
    });
  },

  /* Core hit: flash the screen and briefly scramble the readout into ciphertext. */
  breach: function(){
    var f = this.el.flash;
    f.style.transition = 'none';
    f.style.opacity = 0.32;
    requestAnimationFrame(function(){
      f.style.transition = 'opacity .5s ease';
      f.style.opacity = 0;
    });
    this.scramble = 0.45;
  },

  tick: function(dt, integrity){
    if(this.scramble > 0){
      this.scramble -= dt;
      var s = '';
      for(var i = 0; i < 3; i++) s += this.HEX[(Math.random() * 16) | 0];
      this.el.intVal.textContent = s;
    } else {
      this.el.intVal.textContent = Math.round(integrity) + '%';
    }
  },

  showGame:     function(){ this.el.start.classList.add('hidden'); this.el.over.classList.add('hidden'); },
  showGameOver: function(score, wave){
    this.el.finalScore.textContent = score;
    this.el.finalWave.textContent = 'Bertahan sampai wave ' + wave;
    this.el.over.classList.remove('hidden');
  }
};
