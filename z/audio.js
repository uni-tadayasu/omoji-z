// Original 32-bar arrangements. Pitches are scale degrees, '-' ties a note.
// Bass and arpeggios follow each chord root. Melody follows the tonic.
const minor = [0,2,3,5,7,8,10], dorian = [0,2,3,5,7,9,10];
const scores = [
  {
    name:'Afterglow Run', bpm:132, key:42, mode:minor, roots:'05260534',
    beat:'K...B...K...B...', hats:'x.X.x.X.x.X.x.O.',
    bass:'0.7.0..40.7.0.74', chords:'..x---....x---..', arp:'0.2.4.7.9.7.4.2.',
    voice:'glass', theme:[
      '4--26.7--.4-2.1.', '2---4.5--.4-2...', '274.6-7--.9-7.6.', '4---3--.1---....',
      '4--26.7--.9-8.7.', '9--.7.4---2-4...', '3.5.7--.5.4-3.2.', '1---.0.1.2--1...'
    ]
  },
  {
    name:'Cobalt Rain', bpm:114, key:37, mode:dorian, roots:'03140356', swing:.17,
    beat:'K...S..K..K.S...', hats:'..Xx..O..xX...Ox',
    bass:'0---..40..7-.4..', chords:'x---...x--...x-.', arp:'..2..4.7..6.4...',
    voice:'keys', theme:[
      '....2.4--.7----.', '6-.5..4---..2...', '.1--3.5--..8-6..', '4-----...3.4.1..',
      '2--.4.6..7..9-8.', '7----.5-..4---..', '2...0.2--.4-5-..', '..3.2--1..0-----'
    ]
  },
  {
    name:'Apex Signal', bpm:155, key:40, mode:[0,2,3,5,7,8,11], roots:'05340534',
    beat:'K...B...K...B..K', hats:'x.O.x.O.x.O.x.O.',
    bass:'0.774.770.774.97', chords:'..x...x...x...x.', arp:'0274249702742497',
    voice:'brass', theme:[
      '7-..4.7.9--.8.7.', '5.7.9-a.9--.7.5.', '3-3-5.7--.5.4.3.', '4-..1.4.6---.4.6',
      '7-..4.7.9--.b.9.', 'a.9.7.9--.7.5.2.', '3.5.7.a-9-7.5-3.', '4-6-8--.6---.4.6'
    ]
  },
  {
    name:'Static Bloom', bpm:144, key:38, mode:minor, roots:'00150036',
    beat:'K.....K.S....K..', hats:'X.x.X.x.X.xxX.x.',
    bass:'0----.7...4--0..', chords:'x----------...x.', arp:'4...2...0...7.6.',
    voice:'chime', theme:[
      '7---....4...2-..', '......6.7-------', '3--.1..3.6--..8.', '7-----..5---4...',
      '9---....7.4.2-..', '.1.2..6.7---....', '5--.3..2.0--..3.', '1-----..6...4...'
    ]
  },
  {
    name:'Skyline Zero', bpm:110, key:41, mode:dorian, roots:'03560213', swing:.22,
    beat:'K..KS..K..K.S..K', hats:'xxX.xxO.xxX.xxO.',
    bass:'0..74.20..4.7..6', chords:'..x..x...x-...x.', arp:'..4..6.7..9.6.4.',
    voice:'reed', theme:[
      '.2-.4.6.7--.9-..', 'a--.9.7--..6-5..', '4.2..4.5--....7.', '6-..4.3.1--.3.1.',
      '0---.2.4.7.9.7..', '.4-.6..2--.4.2..', '1-..3.5.6--.5.3.', '5.4...2.0---..1.'
    ]
  },
  {
    name:'Red Shift', bpm:140, key:39, mode:[0,1,3,5,7,8,10], roots:'00100015',
    beat:'K...B...K...B...', hats:'..Ox..Ox.xOx..Ox',
    bass:'.000.070.020.04.', chords:'...x......x...x.', arp:'7.47.9.424.70.9.',
    voice:'pulse', theme:[
      '..4.7--..8..7...', '..4.7--..9..8...', '.5..3.5..8..5-..', '..4.7--..2..1...',
      '..4.7--..8..7...', '..4.7--..b..9...', '.5..3.5..8..a-..', '9-..7-..5-..2...'
    ]
  },
  {
    name:'Paper Lanterns', bpm:96, key:45, mode:minor, roots:'06350536', swing:.12,
    beat:'K...S.....K.S.K.', hats:'x.x.X.x.x.x.X.x.',
    bass:'0-----4.7---..4.', chords:'x-----..x---....', arp:'0...4.7.9..74...',
    voice:'pluck', theme:[
      '0.2.4--.7.6-4.2.', '3---.2.0.6--4...', '3.4.7--.a.9.7-..', '4-2..0--..2-0...',
      '2.4.6--.7.9-7.4.', '2---.4.7.9--7...', 'a.9.7--.4.3.2-..', '3.2..0-----.....'
    ]
  },
  {
    name:'Gravity Well', bpm:172, key:41, mode:minor, roots:'52465306',
    beat:'K...S.....K.S...', hats:'X.xxX.x.X.xxX.x.',
    bass:'0---..7---4-.0..', chords:'x--------------.', arp:'0.24.7.94.72.4.7',
    voice:'air', theme:[
      '9-----7.4---..2.', '4--..6.9-----..7', '8---..4.6--.4.2.', '3--.1---..3-6...',
      '7-----9.a---..9.', '7--..6.4-----..2', '0---..2.4--.7.9.', '8-----6.3---1...'
    ]
  }
];
export const tracks = scores.map(s=>s.name);

const harmonics = {
  glass:[1,.32,.18,.02,.126,0,.045], keys:[1,.27,.06,.09,.04,0,.02,0,.02],
  brass:[1,.55,.36,.17,.16,.12,.08,.08,.04,.04], chime:[1,0,.08,.1,0,.25,0,0,.025,0,.06],
  reed:[1,.22,.45,.06,.14,0,.07,.03], pulse:[1,0,.46,0,.23,0,.15,0,.09,0,.06],
  pluck:[1,.36,.2,.32,.02,.13,.09,.08,0,.03,.02], air:[1,.05,.11,.02,.046],
  bass:[1,.37,.24,.06,.09,.08,.031,.03,.02,.02], pad:[1,.45,.16,.05,.02],
  six:[.13,.02,.28,.03,.06,1,.1,.04,.15,.02,.04,.51,.02,.04,.2,.03,.04,.31,.04,.02,.07,.04,.02,.18,.03,.02,.02,.01,.04,.095],
  eight:[.06,.38,.52,.12,.49,.25,.33,1,.04,.26,.14,.07,.18,.19,.08,.41,.1,.09,.16,.18,.13,.1,.14,.24]
};
const unit = n => Math.min(1,Math.max(0,+n||0));
const tone = note => 440*2**((note-69)/12);
const after = (param,value,time,fade=.04) => param.setTargetAtTime(value,time,fade);

function amp(c,output,volume=1) {
  const node = c.createGain();
  node.gain.value = volume;
  node.connect(output);
  return node;
}

// Render the short drum hits once, including the pitch drop of the kick.
function samples(c) {
  return ['kick','snare','hat','crash','noise'].map((name,i)=>{
    const sr=c.sampleRate, data=c.createBuffer(1,Math.floor(sr*[.41,.28,.32,.65,1.45][i]),sr);
    const a=data.getChannelData(0);
    let phase=0,prev=0,lo=0;
    for(let j=0;j<a.length;j++) {
      const t=j/sr, x=Math.random()*2-1, hi=(x-prev)*.5;
      prev=x; lo+=.16*(x-lo);
      phase+=2*Math.PI*(51+146*Math.exp(-t*33))/sr;
      if(name==='kick') a[j]=.88*Math.sin(phase)*Math.exp(-12*t)+hi*.28*Math.exp(-190*t);
      if(name==='snare') a[j]=(.6*x+.42*hi)*Math.exp(-21*t)+.36*Math.sin(1150*t)*Math.exp(-30*t);
      if(name==='hat') a[j]=hi*Math.exp(-17*t);
      if(name==='crash') a[j]=(1.55*lo+.42*x)*Math.exp(-8*t)+Math.sin(phase)*.62*Math.exp(-14*t);
      if(name==='noise') a[j]=x;
    }
    return data;
  });
}

// On older iOS versions an active media element selects media playback for
// Web Audio. Keep the actual mix on one low-latency path to the destination.
function legacyPlayback(){
  const wav=new Uint8Array(44+16000); // One second of 8 kHz, 16-bit mono silence
  const v=new DataView(wav.buffer);
  const text=(offset,str)=>{for(let i=0;i<str.length;i++) wav[offset+i]=str.charCodeAt(i)};
  text(0,'RIFF'); v.setUint32(4,wav.length-8,true); text(8,'WAVEfmt ');
  v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,1,true);
  v.setUint32(24,8000,true); v.setUint32(28,16000,true);
  v.setUint16(32,2,true); v.setUint16(34,16,true);
  text(36,'data'); v.setUint32(40,wav.length-44,true);
  const audio=new Audio(URL.createObjectURL(new Blob([wav],{type:'audio/wav'})));
  audio.loop=true;
  audio.setAttribute('playsinline','');
  audio.disableRemotePlayback=true;
  return audio;
}

export class Sound {
  constructor(){
    this.opt = {bgm:0,engine:0,music:.36,fx:.55};
  }
  get needsGesture(){
    return !this.awake || this.c?.state!=='running' || !!this.media?.paused;
  }
  playback(){
    const nav=globalThis.navigator;
    try {
      const session=nav?.audioSession;
      if(session && 'type' in session){
        if(session.type!=='playback') session.type='playback';
        if(session.type==='playback'){
          this.session=session;
          this.media?.pause();
          this.media=null;
          return;
        }
      }
    } catch {} // Some WebViews expose a read-only or disabled AudioSession.
    if(!nav || !(/iPhone|iPad|iPod/.test(nav.userAgent) ||
         (nav.platform==='MacIntel' && nav.maxTouchPoints>1))) return;
    try {
      this.media??=legacyPlayback();
      if(this.media.paused) this.media.play()?.catch(()=>{});
    } catch {} // Unavailable media playback must not disable normal Web Audio.
  }
  start(){
    if(globalThis.document?.hidden) return;
    this.requested=true;
    if(!this.opt.music && !this.opt.fx) return;
    const Context=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!Context) return;
    this.playback();
    if(!this.c){
      let c;
      try { c=this.c=new Context(); } catch { this.suspend(); return; }
      c.onstatechange=()=>{
        if(this.awake && !globalThis.document?.hidden && c.state==='interrupted')
          c.resume().catch(()=>{});
      };
      const limit=c.createDynamicsCompressor();
      limit.threshold.value=-10; limit.knee.value=6; limit.ratio.value=6;
      limit.attack.value=.003; limit.release.value=.14;
      limit.connect(c.destination);
      this.music=amp(c,limit,this.opt.music);
      this.fx=amp(c,limit,this.opt.fx);
      this.kit=samples(c);
      this.waves={};
      for(const [name,partials] of Object.entries(harmonics)){
        this.waves[name]=c.createPeriodicWave(new Float32Array(partials.length+1),new Float32Array([0,...partials]));
      }
    }
    if(this.c.state!=='running') this.c.resume().catch(()=>{});
    this.awake=true;
    this.sequence();
  }
  suspend(remember=false){
    if(!remember) this.requested=false;
    this.awake=false;
    this.park();
    clearInterval(this.timer);
    this.timer=null;
    if(this.c && this.c.state!=='suspended') this.c.suspend().catch(()=>{});
    this.media?.pause();
    if(this.session){
      try { this.session.type='auto'; } catch {}
      this.session=null;
    }
  }
  set(options){
    const old={...this.opt};
    for(const k of ['bgm','engine','music','fx']) if(options[k]!=null){
      this.opt[k]=k==='bgm' ? (options[k]&7) : k==='engine' ? (options[k]&1) : unit(options[k]);
    }
    const silent=!this.opt.music && !this.opt.fx;
    if(!silent && this.requested && !this.awake) this.start();
    if(!this.c) return;
    const t=this.c.currentTime;
    if(old.engine!==this.opt.engine || !this.opt.fx) this.park();
    for(const bus of ['fx','music']){
      if(this.opt[bus]) after(this[bus].gain,this.opt[bus],t);
      else this[bus].gain.setValueAtTime(0,t);
    }
    if(this.deck && (old.bgm!==this.opt.bgm || !this.opt.music)){
      const d=this.deck;
      after(d.out.gain,0,t,.025);
      setTimeout(()=>{d.out.disconnect(); d.feedback.disconnect()},400);
      this.deck=null;
    }
    if(silent) this.suspend(true);
    else this.sequence();
  }
  sequence(){
    if(!this.awake || !this.opt.music) {
      clearInterval(this.timer);
      this.timer=null;
      return;
    }
    if(!this.deck){
      const c=this.c, score=scores[this.opt.bgm], step=15/score.bpm;
      const out=amp(c,this.music,1), lead=amp(c,out), delay=c.createDelay();
      delay.delayTime.value=3*step;
      lead.connect(delay);
      const feedback=amp(c,delay,.28);
      delay.connect(feedback);
      const echo=amp(c,out,.23);
      if(c.createStereoPanner){
        const pan=c.createStereoPanner();
        pan.pan.value=.63;
        delay.connect(pan).connect(echo);
      }else delay.connect(echo);
      this.deck={out,lead,feedback,score,step,position:0,next:c.currentTime+.035};
    }
    if(!this.timer) this.timer=setInterval(()=>this.tick(),75);
    this.tick();
  }
  tick(){
    const d=this.deck;
    if(!d || !this.awake) return;
    const now=this.c.currentTime;
    if(d.next<now) d.next=now+.012;
    while(d.next<now+.34){
      const i=d.position%16, bar=Math.floor(d.position/16);
      this.step(d,i,bar,d.next+(i%2 ? (d.score.swing||0)*d.step:0));
      d.position=(d.position+1)%512;
      d.next+=d.step;
    }
  }
  sample(id,target,t,level,rate=1){
    const source=this.c.createBufferSource();
    source.buffer=this.kit[id];
    source.playbackRate.value=rate;
    source.connect(amp(this.c,target,level));
    source.start(t);
  }
  note(target,voice,hz,t,level,length,attack=.007,tail=.06,decay=.66){
    const c=this.c, osc=c.createOscillator(), a=amp(c,target,0);
    if(this.waves[voice]) osc.setPeriodicWave(this.waves[voice]);
    else osc.type=voice;
    osc.frequency.value=hz;
    const end=t+Math.max(length,attack+.002);
    a.gain.setValueAtTime(0,t);
    a.gain.linearRampToValueAtTime(level,t+attack);
    a.gain.exponentialRampToValueAtTime(level*decay,end);
    a.gain.exponentialRampToValueAtTime(.00005,end+tail);
    osc.connect(a);
    osc.start(t); osc.stop(end+tail+.005);
  }
  step({out,lead,score:s,step:q},i,bar,t){
    const n=bar%8, part=bar>>3, root=+s.roots[n], mode=s.mode;
    const pitch=k=>s.key+mode[k%7]+12*Math.floor(k/7);
    const duration=pattern=>{
      let j=i+1;
      while(pattern[j]==='-') ++j;
      return (j-i-.1)*q;
    };
    const beat=s.beat[i], hat=s.hats[i], fill=n===7 && i>=12;
    const drop=part===3 && n<4;
    if((!drop || !i) && (beat==='K'||beat==='B')) this.sample(0,out,t,.41,s.bpm/500+.79);
    if(!drop && (beat==='S'||beat==='B'||(fill && i%2===1))) this.sample(1,out,t,i%2 ? .13 : .26,1+(s.bpm-128)*.002);
    if(hat!=='.' && (!drop || i%4===2)) this.sample(2,out,t,hat==='x' ? .082 : .14,hat==='O' ? .87 : i%2?2.8:2.1);
    if(n===0 && !i) this.sample(2,out,t,.15,.32);

    const bass=parseInt(s.bass[i],16), arpeggio=parseInt(s.arp[i],16);
    if(Number.isFinite(bass) && (!drop || !i)){
      const hz=tone(pitch(root+bass)-(pitch(root)>47?12:0));
      this.note(out,'bass',hz,t,.21,drop?6*q:duration(s.bass),.006,.044,.83);
    }
    if(s.chords[i]==='x'){
      const soft=s.chords[i+1]==='-';
      for(const offset of s.mode===dorian?[0,2,4,6]:[0,2,4]){
        const m=pitch(root+offset);
        this.note(out,soft?'pad':'keys',tone(m+(m<48?24:12)),t,.056,duration(s.chords),soft ? .04 : .005,soft ? .25 : .089,.42);
      }
    }
    if(Number.isFinite(arpeggio) && (part===1 || part===2 || (part===0 && n>3))){
      const hz=tone(pitch(root+arpeggio)+12);
      this.note(lead,part===1?s.voice:'glass',hz,t,part===1 ? .096 : .044,q*.86,.004,.088,.44);
    }
    const pattern=s.theme[n], key=parseInt(pattern[i],16);
    if(Number.isFinite(key) && (part!==1 || n%2)){
      const low=part===1 || drop, hz=tone(pitch(key)+(low?12:24));
      const short=['pluck','keys','chime'].includes(s.voice);
      this.note(lead,s.voice,hz,t,.123,duration(pattern),short ? .004 : .014,short ? .23 : .09,short ? .16 : .7);
      if(part===2) this.note(lead,'air',hz*.498,t,.083,duration(pattern),.02,.14);
    }
  }

  motor(){
    const c=this.c, out=amp(c,this.fx,0), v8=this.opt.engine;
    const nodes=[];
    const oscillator=(wave,level)=>{
      const o=c.createOscillator(), a=amp(c,out,level);
      if(this.waves[wave]) o.setPeriodicWave(this.waves[wave]); else o.type=wave;
      o.connect(a); o.start(); nodes.push(o);
      return {hz:o.frequency,volume:a.gain};
    };
    const air=c.createBufferSource();
    air.buffer=this.kit[4]; air.loop=true; air.start(); nodes.push(air);
    const noise=(q)=>{
      const f=c.createBiquadFilter(), a=amp(c,out,0);
      f.type='bandpass'; f.Q.value=q;
      air.connect(f).connect(a);
      return {hz:f.frequency,volume:a.gain};
    };
    const m=this.m={out,nodes,v8,last:-1,exhaust:oscillator(v8?'eight':'six',0),
      rumble:oscillator('triangle',0), belt:oscillator('sine',0), skid:oscillator('sine',0),
      wind:noise(.56), intake:noise(1.6), rubber:noise(4.1), jet:noise(1.1)};
    after(out.gain,1,c.currentTime,.055);
    return m;
  }
  drive(speedKph,throttle,slip,boost,engineRpm){
    if(!this.awake || !this.opt.fx) return;
    const t=this.c.currentTime, m=this.m||this.motor();
    if(t-m.last<.015) return;
    const first=m.last<0;
    m.last=t;
    const speed=Math.abs(+speedKph||0), velocity=unit(speed/265), gas=unit(throttle);
    const scrub=unit(slip)*unit(speed/26), nitro=unit(boost);
    const rpm=Math.min(8000,Math.max(850,+engineRpm||850)), rev=(rpm-850)/7150;
    function adjust(voice,hz,vol,lag=.035){
      if(first) voice.hz.setValueAtTime(hz,t);
      else after(voice.hz,hz,t,lag);
      after(voice.volume,vol,t,lag);
    }
    adjust(m.exhaust,rpm/120,.21+gas*.17);
    adjust(m.rumble,rpm/(m.v8?52:41),.072+.038*gas);
    adjust(m.belt,rpm*.128+.3,.012*gas*rev+.033*nitro);
    adjust(m.intake,rpm*.165,.046+.16*gas);
    adjust(m.wind,280+velocity*850,.154*velocity*velocity,.19);
    adjust(m.jet,2730+rev*700,.28*nitro);
    adjust(m.skid,930+Math.sin(t*37)*45+scrub*140,.045*scrub,.032);
    adjust(m.rubber,1540+Math.sin(t*12)*190,.4*scrub,.037);
  }
  park(){
    const m=this.m;
    if(!m) return;
    const t=this.c.currentTime;
    after(m.out.gain,0,t,.032);
    for(const node of m.nodes) node.stop(t+.21);
    this.m=null;
  }
  hit(){
    if(!this.awake || this.c.currentTime<(this.nextHit||0)) return;
    const t=this.c.currentTime;
    this.nextHit=t+.16;
    this.sample(3,this.fx,t,.54,.79+Math.random()*.33);
  }
  beep(high=false){
    if(!this.awake) return;
    const t=this.c.currentTime;
    this.note(this.fx,'sine',high?1108.73:554.37,t,.24,high ? .26 : .126);
    this.note(this.fx,'sine',high?1661.22:830.61,t,.073,high ? .26 : .126);
  }
  click(){
    if(!this.awake) return;
    this.note(this.fx,'keys',932.33,this.c.currentTime,.12,.028,.002,.023,.17);
  }
}
