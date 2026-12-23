const $=i=>document.getElementById(i);
const el=(t,p={},...k)=>{const e=document.createElement(t);for(const x in p){if(x==='data')Object.assign(e.dataset,p[x]);else if(x in e)e[x]=p[x];else e.setAttribute(x,p[x])}e.append(...k.filter(x=>x!=null));return e};
const btn=(txt,fn,cls='',p={})=>el('button',{type:'button',className:cls,textContent:txt,onclick:fn,...p});
const ft=s=>{s=Math.max(0,s);const m=Math.floor(s/60+1e-6);return m+':'+(Math.floor((s-m*60)*10+1e-4)/10).toFixed(1).padStart(4,'0').replace('.',',')};
let sayT;const say=x=>{$('say').textContent=x;$('say').classList.add('on');clearTimeout(sayT);sayT=setTimeout(()=>$('say').classList.remove('on'),4200)};

/* ---------- Zustand ---------- */
let S={v:1,demo:true,name:'Beispiel',songKey:'',bpm:148,phase:0,start:0,len:20,cut:2,clips:[],scenes:[],lines:[],style:'eis',col:'',size:150,y:64,ls:0,rot:0,anim:'pop',idle:'none',tb:.3,mode:'zeile',upper:true,showText:true,look:'orig',bright:0,con:0,sat:0,flash:'#a24dff',fx:{strobe:.45,zoom:.7,rgb:.5,shake:.3,every:1},ov:{},pack:'mix',pool:[],fxRate:.65,trV:2,trRate:1,trPool:[],trLen:.3,gain:0,fade:1};
let song=null,A=null,mix=null,mixKey='',tab='song',sel=0,selL=0,past=[],future=[],lastKey='',lastT=0,busy=false,opened=null;
const beat=()=>60/S.bpm;
function edit(fn,key){
  const now=Date.now();
  if(!key||key!==lastKey||now-lastT>1200){past.push(JSON.stringify(S));if(past.length>80)past.shift()}
  lastKey=key||'';lastT=now;future=[];fn();changed();
}
function changed(){save();histBtns();drawTL();if(!P.on)P.show();needStyle(S.style).then(()=>{if(!P.on)P.show();warm()}).catch(()=>say('Die Schrift konnte nicht geladen werden. Prüfe deine Internetverbindung.'))}
// Schriftbilder vorbereiten, damit beim Abspielen nichts stockt
let warmT;function warm(){clearTimeout(warmT);const L=S.lines.filter(l=>l.t!=null&&l.x.trim()),one=!!styleOf(S.style).one;let i=0,j=0;const go=()=>{if(P.on||busy)return;if(j<S.scenes.length){while(j<S.scenes.length&&!warmScene(stage,S.scenes[j++]));warmT=setTimeout(go,20);return}if(i>=L.length)return;const x=L[i++].x,ws=S.upper?wordsOf(x):x.split(/\s+/).filter(Boolean);if(S.mode==='wort')ws.forEach(w=>sprite([w],textCfg(S,1.25),one?0:-1,stage.k));else sprite(ws,textCfg(S),-1,stage.k);warmT=setTimeout(go,30)};warmT=setTimeout(go,250)}
function histBtns(){$('undo').disabled=!past.length;$('redo').disabled=!future.length}
function travel(a,b){
  if(!a.length)return;const was=[S.bpm,S.phase].join();b.push(JSON.stringify(S));S=JSON.parse(a.pop());lastKey='';
  if(was!==[S.bpm,S.phase].join())regrid();
  sel=clamp(sel,0,S.scenes.length-1);P.stop();P.t=Math.min(P.t,S.len);changed();panel();
}
let saveT;function save(){clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem('promo-studio',JSON.stringify(S))}catch(_){}},300)}
const flush=()=>{try{localStorage.setItem('promo-studio',JSON.stringify(S))}catch(_){}};
addEventListener('pagehide',flush);
const keep=(k,f)=>DB.set(k,f).catch(()=>say('Zu wenig Speicher: Beim nächsten Öffnen musst du Song und Clips neu laden.'));
function regrid(){if(A)Object.assign(A,grid(A.env,A.hit,S.bpm,S.phase,A.dur))}

/* ---------- Schnitt ---------- */
function bounds(){
  const p=beat(),b0=Math.ceil((S.start-S.phase)/p-.02),end=S.start+S.len,out=[0];let b=b0,i=0;
  const pat=[2,2,1,1,2,4,2,1,1];
  while(b0-b>-4000){
    const t=S.phase+b*p-S.start;if(t>=S.len-.2)break;
    if(t>.25)out.push(t);
    if(S.cut==='mix')b+=pat[i++%pat.length];
    else{const off=(((b-A.bar)%S.cut)+S.cut)%S.cut;b+=S.cut-off}
  }
  out.push(end-S.start);return out;
}
const live=()=>S.clips.filter(c=>!c.off&&M.has(c.id));
function pick(d,prev,used){
  let best=null,bs=-1;
  for(const c of live()){
    const m=M.get(c.id),cnt=used.filter(u=>u.clip===c.id).length;
    for(const th of m.thumbs){
      const at=clamp(th.t-d/2,0,Math.max(0,m.dur-d-.05));
      if((c.ban||[]).some(([a,b])=>at<b&&at+d>a))continue;
      let s=(th.score||.5)*(.55+Math.random()*.6)/(1+cnt*.45);
      if(prev&&prev.clip===c.id)s*=.25;
      if(used.some(u=>u.clip===c.id&&Math.abs(u.at-at)<Math.max(.8,d)))s*=.3;
      if(s>bs){bs=s;best={clip:c.id,at}}
    }
  }
  return best||{clip:(live()[0]||{}).id||'',at:0};
}
/* Mischungen: welche Effekte und Übergänge die Automatik nimmt (Name*Gewicht) */
const PACKS=[
  ['mix','Bunt gemischt','basszoom*4 push*3 pull*2 pump*2 shake*2 rgb*2 chroma*2 glitch*2 glow*2 trails*2 mirror triple split prism laser aura outline duo fisheye echo radial vhs orbit snap*2 clone leak edges sort slice hand*2 stretch','whipl*2 whipr*2 whipu*2 whipd zoomin*3 zoomout*2 cflash*2 flash glitch*2 rgbslide*2 spin*2 burn*2 slidel slideu split shake*2 cover turn mirror wipeglow*2 blur roll luma rip'],
  ['club','Club','basszoom*4 pump*3 push*2 laser*2 lighttunnel*2 aura*2 glow*3 trails*2 disco cstrobe duo*2 duopink camflash radial*2 spot rays prism mirror quad outline*2 colorburn','cflash*3 zoomin*3 zoomout*2 whipl*2 whipr*2 whipu*2 glowx*2 wipeglow*3 rgbslide*2 flash spin luma mirror*2 circle leak'],
  ['hart','Hart','shake*3 vib*2 snap*3 glitch*3 blocks*2 datamosh*2 channel*2 chroma*2 roll*2 bulge*2 stretch*2 negflash xray sort signal silhouette slice*2 shift shatter spinblur strobe','glitch*3 shake*3 strobo*2 blocks*2 rgbslide*2 tv mosh*2 flash whipd*2 whipl whipr zoomin*2 split*2 tiles'],
  ['traum','Weich','breathe*3 dream*3 glow*2 leak*2 ghost*2 echo double*2 sweep*2 push*2 pull*2 hand*2 shutter orbit anamorph liquid tiltshift selfdouble slowmo*2','fade*3 blur*3 leak*2 luma*2 dissolve*2 liquid*2 glowx*2 zoomin circle'],
  ['retro','Retro','vhs*3 crt*2 film8*3 dust*2 camcorder*2 digicam*2 tvon misprint*2 projector strip polaroid leak filmburn rgb hand*2','tv*2 burn*3 roll*3 flash pixel*2 leak*2 fade black slidel whipu'],
  ['grafik','Grafik','newsprint*3 edges*2 comic*2 sketch copy*2 paperrip*2 lines topo duo*2 duoice popart*2 frame split*2 triple grid4 chalk diag strips outline','rip*3 split*2 tiles wipeglow bars*2 cover*2 blinds clock'],
  ['tempo','Tempo','ramp*3 stutter*3 rewind*2 stopmo*2 skip*2 slowmo*2 fast*2 basszoom*2 snap push motion*2','whipl*2 whipr*2 whipu*2 whipd*2 zoomin*2 zoomout*2 spin*2 warp shake roll'],
  ['clean','Schlicht','push*3 pull*3 basszoom pump hand*2 breathe*2','fade*3 blur*2 slidel slideu zoomin cover wipe'],
  ['own','Eigene Auswahl','','']];
const drawLot=(list,not)=>{const o=list.map(x=>x.split('*')).map(([i,w])=>[i,+w||1]).filter(x=>!not.includes(x[0]));let r=Math.random()*o.reduce((a,x)=>a+x[1],0);for(const x of o)if((r-=x[1])<0)return x[0];return null};
const lot=(L,out,k)=>drawLot(L,L.length>1?out.map(x=>x[k]).filter(v=>v&&v!=='none'&&v!=='cut').slice(-Math.min(9,Math.ceil(L.length*.45))):[]); // nicht so schnell wiederholen
const packOf=()=>PACKS.find(x=>x[0]===S.pack)||PACKS[0];
const autoTr=out=>out.length&&Math.random()<S.trRate&&lot(S.trPool.length?S.trPool:(packOf()[3]||PACKS[0][3]).split(' '),out,'tr')||'cut';
const autoFx=out=>({fx:Math.random()<S.fxRate&&lot(S.pack==='own'?S.pool:packOf()[2].split(' '),out,'fx')||'none',tr:autoTr(out)});
const retr=()=>S.scenes.forEach((s,i)=>{if(!s.lock)s.tr=autoTr(S.scenes.slice(0,i))});
const refx=()=>S.scenes.forEach((s,i)=>{if(!s.lock)Object.assign(s,autoFx(S.scenes.slice(0,i)))});
// neu=true mischt alles außer gesperrten Szenen neu, sonst bleiben vorhandene Szenen erhalten
function cutScenes(neu){
  if(!A)return;const b=bounds(),old=S.scenes,out=[];
  for(let i=0;i<b.length-1;i++){
    const o=old[i],d=b[i+1]-b[i],alive=o&&live().some(c=>c.id===o.clip);
    if(o&&alive&&(!neu||o.lock)){const m=M.get(o.clip);out.push({...o,a:b[i],b:b[i+1],at:clamp(o.at,0,Math.max(0,m.dur-d-.05))})}
    else out.push({a:b[i],b:b[i+1],...pick(d,out[i-1],out),...autoFx(out),lock:false});
  }
  S.scenes=out;sel=clamp(sel,0,out.length-1);
}
const sceneAt=t=>{let i=S.scenes.findIndex(s=>t<s.b);return i<0?S.scenes.length-1:i};

/* ---------- Vorschau ---------- */
const stage=makeStage($('cv')),demoCv=newCanvas(270,480),demoCv2=newCanvas(270,480);
let AC=null;
const P={on:false,t:0,node:null,pool:[],raf:0,end:null,gap:16,
  inTr(i){const s=S.scenes[i];return this.on&&i>0&&hasTr(s)&&this.t-s.a<trLen(S,s)},
  key:s=>s.clip+'|'+s.at.toFixed(3)+'|'+s.a.toFixed(3),
  get(i){
    const s=S.scenes[i],m=s&&M.get(s.clip);if(!m||m.demo!=null)return null;
    const k=this.key(s);let x=this.pool.find(p=>p.k===k);if(x)return x;
    const cur=sceneAt(this.t),near=[this.inTr(cur)?cur-1:cur,cur,cur+1,this.inTr(cur)&&PHONE?cur:cur+2].map(j=>S.scenes[j]).filter(Boolean).map(this.key);
    if(this.pool.length<(PHONE?3:4)){x={v:mkVideo()};x.v.addEventListener('seeked',()=>{if(!P.on)P.paint()});x.v.addEventListener('loadeddata',()=>{if(!P.on)P.paint()});this.pool.push(x)}
    else x=this.pool.find(p=>!near.includes(p.k))||this.pool[0];
    x.v.pause();if(x.url!==m.url){x.url=m.url;x.v.src=m.url;x.v.load()}
    x.k=k;x.want=-1;this.aim(x,clipT(s,s.a,m.dur));return x;
  },
  aim(x,t){if(Math.abs((x.want??-1)-t)<.01)return;x.want=t;try{x.v.currentTime=t}catch(_){}},
  paint(){
    if(!A||!S.scenes.length)return;
    const t=this.t,i=sceneAt(t),s=S.scenes[i],m=M.get(s.clip),q=this.inTr(i)&&this.gap<45&&outRuns(S.scenes[i-1])?S.scenes[i-1]:null,mq=q&&M.get(q.clip);let img=null,out=null,y=null;
    if(mq&&mq.demo!=null){demoDraw(mq.demo,demoCv2.getContext('2d'),outT(q,t,mq.dur),270,480);out={sc:q,img:{src:demoCv2,w:270,h:480}}}
    else if(mq){y=this.pool.find(p=>p.k===this.key(q));const v=y&&y.v;if(v&&v.readyState>=2&&v.videoWidth&&!v.seeking){if(v.paused&&outT(q,t,mq.dur)<mq.dur-.1)v.play().catch(()=>{});out={sc:q,img:{src:v,w:v.videoWidth,h:v.videoHeight}}}}
    if(m&&m.demo!=null){demoDraw(m.demo,demoCv.getContext('2d'),clipT(s,t,m.dur),270,480);img={src:demoCv,w:270,h:480}}
    else if(m){
      const x=this.get(i),v=x.v,ex=clipT(s,t,m.dur),rt=clipRate(s,t);
      if(this.on&&Math.abs(v.playbackRate-rt)>.01)try{v.playbackRate=rt}catch(_){}
      if(this.on){if(v.paused&&v.readyState>=2&&ex<m.dur-.1)v.play().catch(()=>{});if(!v.seeking&&v.readyState>=2&&Math.abs(v.currentTime-ex)>.3)v.currentTime=ex;x.want=-1}
      else{if(!v.paused)v.pause();this.aim(x,ex)}
      if(v.readyState>=2&&v.videoWidth&&!(v.seeking&&this.on))img={src:v,w:v.videoWidth,h:v.videoHeight};
      if(this.on){this.get(i+1);if(!(PHONE&&this.inTr(i)))this.get(i+2);for(const p of this.pool)if(p!==x&&p!==y&&!p.v.paused)p.v.pause()}
    }
    drawFrame(stage,S,A,s,t,img,this.on,out);
    $('time').textContent=ft(t)+' / '+ft(S.len);
    $('head').style.left=t/S.len*100+'%';
    lineMark();
  },
  show(){cancelAnimationFrame(this.raf);this.raf=requestAnimationFrame(()=>this.on?this.tick():this.paint())},
  tick(){
    if(!this.on)return;
    const n=performance.now();if(this.last)this.gap+=(Math.min(200,n-this.last)-this.gap)*.05;this.last=n; // schafft das Gerät keine zwei Videos, bleibt der alte Clip im Übergang stehen (nur in der Vorschau)
    this.t=clamp(AC.currentTime-this.t0-(AC.outputLatency||0),0,S.len);
    if(this.end&&this.t>=this.end[1]){const [a,z,n,from]=this.end;this.stop();this.t=a;if(n>1){this.loop(from,z,a,n-1);return}this.show();return}
    if(AC.currentTime-this.t0>=S.len){this.stop();this.t=0;this.follow(true);return this.show()}
    this.paint();this.follow();this.raf=requestAnimationFrame(()=>this.tick());
  },
  follow(force){const b=$('scroll'),x=this.t/S.len*$('track').offsetWidth;if(b.scrollWidth>b.clientWidth+4&&(force||x>b.scrollLeft+b.clientWidth*.85||x<b.scrollLeft))b.scrollLeft=Math.max(0,x-b.clientWidth*.2)},
  async play(){
    if(!song||busy)return;
    if(!AC){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(_){}AC=new (window.AudioContext||window.webkitAudioContext)()}
    const r=AC.state!=='running'?AC.resume():0;getMix();await r;
    if(this.on)return;
    if(this.t>S.len-.1)this.t=0;
    const w0=performance.now();for(let i=sceneAt(this.t),k=0;k<4&&performance.now()-w0<700;k++)warmScene(stage,S.scenes[i+k]);
    this.node=AC.createBufferSource();this.node.buffer=mix;this.node.connect(AC.destination);
    const at=AC.currentTime+.04;this.node.start(at,this.t);this.t0=at-this.t;this.on=true;this.last=0;ui();this.tick();
  },
  // kurz eine Stelle vorspielen und dorthin zurückkehren
  async loop(a,b,back,n){this.stop();a=clamp(a,0,S.len-.1);b=Math.min(b,S.len-.03);this.t=a;await this.play();this.end=[clamp(back,0,S.len-.02),b,n||Math.min(5,Math.ceil(1.7/Math.max(.2,b-a))),a]},
  stop(){this.end=null;cancelAnimationFrame(this.raf);if(this.node){try{this.node.stop()}catch(_){}this.node=null}if(this.on){this.on=false;this.pool.forEach(p=>{p.v.pause();p.want=-1});ui();warm()}},
  seek(t){const on=this.on;this.stop();this.t=clamp(t,0,S.len-.02);on?this.play():this.show()},
  drop(){this.pool.forEach(p=>{p.v.removeAttribute('src');p.v.load();p.v.remove()});this.pool=[]}
};
function getMix(){const k=[S.songKey,S.start,S.len,S.gain,S.fade].join();if(k!==mixKey){mix=mixdown(song,S.start,S.len,S.gain,S.fade);mixKey=k}return mix}
const IC={play:'<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>',stop:'<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" stroke-width="4"/></svg>'};
function ui(){document.body.classList.toggle('playing',P.on);$('play').innerHTML=P.on?IC.stop:IC.play;for(const b of[$('play'),$('big')])b.setAttribute('aria-label',P.on?'Pause':'Abspielen');$('demo').hidden=!S.demo;$('proj').textContent=S.name}
$('full').onclick=()=>{document.body.classList.toggle('full')};
const toggle=()=>P.on?(P.stop(),P.show()):P.play();
$('play').onclick=$('big').onclick=toggle;

/* ---------- Zeitleiste ---------- */
function drawTL(){
  if(!A)return;const tr=$('track'),bw=$('scroll').clientWidth;
  const w=Math.max(bw,S.len*(bw<700?46:26));tr.style.width=w+'px';
  const cv=$('wave'),h=cv.clientHeight,r=Math.min(2,devicePixelRatio||1);cv.width=w*r;cv.height=h*r;
  const c=cv.getContext('2d');c.scale(r,r);
  for(let x=0;x<w;x+=2){const v=A.peaks[Math.floor((S.start+x/w*S.len)*50)]||0;c.fillStyle='#7d62a3';c.fillRect(x,h/2-v*h*.46,1.4,Math.max(1,v*h*.92))}
  c.fillStyle='#a9e4ff';const p=beat();for(let b=Math.ceil((S.start-S.phase)/p);;b++){const t=S.phase+b*p-S.start;if(t>S.len)break;if(A.kick[b])c.fillRect(t/S.len*w-.75,h-5,2,5)}
  const R=$('rowS');R.textContent='';
  S.scenes.forEach((s,i)=>{const m=M.get(s.clip),b=el('button',{type:'button',className:(i===sel?'on ':'')+(s.lock?'lk ':'')+(hasTr(s)?'tr':''),title:'Szene '+(i+1),'aria-label':'Szene '+(i+1)+' bei '+ft(s.a)});
    b.style.left=s.a/S.len*100+'%';b.style.width=(s.b-s.a)/S.len*100+'%';
    if(m)b.style.backgroundImage=`url(${turl(thumbAt(m,s.at+(s.b-s.a)/2))})`;
    b.onclick=()=>{sel=i;tab='szene';if(P.on)P.stop();P.seek(s.a+.001);if(P.on)P.stop();document.body.classList.remove('full');drawTL();panel()};R.append(b)});
  const T=$('rowT');T.textContent='';
  S.lines.forEach((l,i)=>{if(!inCut(S,l))return;
    const d=el('div',{className:i===selL?'on':'',title:l.x},el('b',{className:'l'}),l.x||'…',el('b',{className:'r'}));
    const pos=()=>{d.style.left=(l.t-S.start)/S.len*100+'%';d.style.width=Math.max(.6,(l.e-l.t)/S.len*100)+'%'};pos();
    d.onpointerdown=e=>{e.preventDefault();d.setPointerCapture(e.pointerId);const x0=e.clientX,t0=l.t,e0=l.e,side=e.target.className;let mv=false;
      d.onpointermove=q=>{const dt=(q.clientX-x0)/tr.offsetWidth*S.len;if(!mv){if(Math.abs(q.clientX-x0)<4)return;mv=true;past.push(JSON.stringify(S));future=[]}
        if(side!=='r')l.t=side==='l'?Math.min(e0-.2,t0+dt):t0+dt;if(side!=='l')l.e=side==='r'?Math.max(t0+.2,e0+dt):e0+dt;pos();if(!P.on)P.show()};
      d.onpointerup=d.onpointercancel=()=>{d.onpointermove=d.onpointerup=d.onpointercancel=null;if(side==='l'&&l.w)l.w=l.w.map(v=>Math.max(0,+(v-(l.t-t0)).toFixed(2)));selL=i;tab='text';SUB.text='zeilen';if(!mv)P.seek(Math.max(0,l.t-S.start+.15));changed();panel()}};
    T.append(d)});
  $('head').style.left=P.t/S.len*100+'%';
}
const urls=new WeakMap();const turl=th=>{let u=urls.get(th.cv);if(!u){u=th.cv.toDataURL('image/jpeg',.7);urls.set(th.cv,u)}return u};
$('wave').onclick=e=>{const r=$('wave').getBoundingClientRect();P.seek((e.clientX-r.left)/r.width*S.len)};
$('mix').onclick=()=>{edit(()=>cutScenes(true));if(tab==='szene')panel()};
$('undo').onclick=()=>travel(past,future);$('redo').onclick=()=>travel(future,past);
new ResizeObserver(()=>drawTL()).observe($('scroll'));

/* ---------- Dateien ---------- */
const isAudio=f=>/^audio\//.test(f.type)||/\.(mp3|wav|m4a|aac|flac|aiff?|ogg)$/i.test(f.name);
async function addSong(f){
  await opened;if(busy)return; // ein altes Projekt erst fertig öffnen, sonst überschreibt es den neuen Song
  LYR.stop();busy=true;P.stop();say('Song wird gelesen und der Takt gesucht …');
  try{
    const b=await decodeSong(f),an=await analyse(b);
    past=[];future=[];song=b;A=an;mixKey='';
    if(S.demo)dropDemo();
    Object.assign(S,{name:f.name.replace(/\.[^.]+$/,''),songKey:f.name+f.size,bpm:an.bpm,phase:an.phase,lines:[]});
    S.len=b.duration<=45?b.duration:25;setStart(b.duration<=45?0:an.drops.length?an.phase+an.drops[0]*60/an.bpm:0,true);
    keep('song',f);
    say(`${String(an.bpm).replace('.',',')} BPM erkannt.`+(live().length?' Den Songtext holst du unter „Text“.':' Jetzt deine Clips laden.'));
    if(!live().length)tab='clips';
  }catch(e){console.error(e);say('Diesen Song kann der Browser nicht lesen. Probier MP3 oder WAV.')}
  busy=false;ui();changed();panel();if(live().length)LYR.auto();
}
function dropDemo(){S.demo=false;S.clips=S.clips.filter(c=>!M.get(c.id)||M.get(c.id).demo==null);S.lines=[];S.scenes=[]}
async function addClips(fs){
  await opened;if(busy)return;busy=true;P.stop();let ok=0,bad=[],n=0;const was=S.demo;
  const bg=LYR.w&&LYR.bg;if(bg)LYR.stop(); // Clips gehen vor, die Erkennung fängt danach neu an
  past=[];future=[];
  for(const f of fs){
    say(`Clip ${++n} von ${fs.length} wird geladen …`);const id=uid();
    try{const m=await loadClip(f,id);if(!ok)S.clips=S.clips.filter(c=>!M.get(c.id)||M.get(c.id).demo==null);S.clips.push({id,name:f.name,dur:m.dur,ban:[]});ok++;await keep('clip:'+id,f)}catch(e){console.error(f.name,e);bad.push(f.name)}
  }
  busy=false;if(ok){S.demo=false;if(was&&S.name==='Beispiel')S.lines=[];cutScenes(false)}
  say(bad.length?`${bad.length===1?bad[0]+' kann':bad.length+' Clips können'} hier nicht gelesen werden. Speichere sie als MP4 (H.264).`:ok+(ok===1?' Clip':' Clips')+' geladen und im Takt geschnitten.');
  ui();changed();panel();if(bg)LYR.auto1='';if(ok||bg)LYR.auto();
}
$('fSong').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)addSong(f)};
$('fClip').onchange=$('fZip').onchange=async e=>{const f=[...e.target.files];e.target.value='';if(f.length){await shut();take(f)}};
addEventListener('dragover',e=>{if([...e.dataTransfer.types].includes('Files')){e.preventDefault();document.body.classList.add('dragging')}});
addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('dragging')});
addEventListener('drop',async e=>{e.preventDefault();document.body.classList.remove('dragging');const f=[...e.dataTransfer.files];if(f.length)take(f)});
function setStart(t,neu){
  S.len=Math.min(S.len,A.dur);S.start=clamp(t,0,Math.max(0,A.dur-S.len));P.stop();P.t=0;cutScenes(neu);
}
const snap=t=>{const p=beat();return Math.max(0,S.phase+Math.round((t-S.phase)/p)*p)};

/* ---------- Bedienfelder ---------- */
const TABS=[['song','Song','M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'],['clips','Clips','M3 5h18v14H3zM8 5v14M16 5v14M3 12h18'],['szene','Szene','M4 4h16v16H4zM10 9v6l5-3z'],['text','Text','M5 7V5h14v2M12 5v14M9 19h6'],['look','Effekte','m12 3 2.3 6.7L21 12l-6.7 2.3L12 21l-2.3-6.7L3 12l6.7-2.3z']];
TABS.forEach(([k,n,d])=>{const b=btn('',()=>{document.body.classList.remove('full');tab=k;panel();$('panel').scrollTop=0},'',{role:'tab',id:'t-'+k});b.innerHTML=`<svg viewBox="0 0 24 24"><path d="${d}"/></svg>${n}`;$('tabs').append(b)});
const picks=(list,val,fn)=>el('div',{className:'pick'},...list.map(([v,n])=>btn(n,()=>{fn(v);panel()},'',{'aria-pressed':String(v===val)})));
function slider(name,min,max,step,val,fmt,fn){
  const o=el('output',{textContent:fmt(val)}),i=el('input',{type:'range'});Object.assign(i,{min,max,step});i.value=val;
  i.oninput=()=>{const v=+i.value;o.textContent=fmt(v);edit(()=>fn(v),name)};
  return el('label',{className:'sl'},name,o,i);
}
const pct=v=>Math.round(v*100)+' %';
const h2=x=>el('h2',{textContent:x}),h3=x=>el('h3',{textContent:x}),para=x=>el('p',{textContent:x});
const row=(...k)=>el('div',{className:'row'},...k);
/* ---------- Unterreiter und lebende Kacheln ---------- */
const SUB={szene:'bild',text:'zeilen',look:'auto'},CAT={fx:'move',tr:'cut'};
const seg=(k,list)=>el('div',{className:'seg',role:'tablist'},...list.map(([v,n])=>btn(n,()=>{SUB[k]=v;const x=S.scenes[sel];if(k==='szene'&&x){const f=v==='fx'?fxOf(x.fx):v==='tr'?trOf(x.tr):null;if(f&&f.id!=='none'&&f.id!=='cut')CAT[v]=f.c}panel();$('panel').scrollTop=0},'',{role:'tab','aria-selected':String(SUB[k]===v)})));
const chips=(k,list)=>{const d=el('div',{className:'chips'},...list.map(([v,n])=>btn(n,()=>{CAT[k]=v;panel()},'',{'aria-pressed':String(CAT[k]===v)})));requestAnimationFrame(()=>{const o=d.querySelector('[aria-pressed=true]');if(o)d.scrollLeft=o.offsetLeft-d.clientWidth/2+o.offsetWidth/2});return d};
// Jede Kachel zeigt den Effekt am eigenen Clip. Gerechnet wird nur, was gerade zu sehen ist
const PV={gl:undefined,seen:new Set(),q:[],raf:0,still:matchMedia('(prefers-reduced-motion:reduce)').matches,
  io:new IntersectionObserver(es=>{for(const e of es)e.isIntersecting?PV.seen.add(e.target):PV.seen.delete(e.target);PV.go()},{rootMargin:'60px'}),
  tile(kind,id,name,on,fn){const cv=newCanvas(TW,TH),b=el('button',{type:'button','aria-pressed':String(on),onclick:fn},cv,el('span',{textContent:name}));Object.assign(b,{kind,fid:id,cv2:cv});this.io.observe(b);return b},
  go(){if(!this.raf)this.raf=requestAnimationFrame(()=>this.tick())},
  shot(){const sc=S.scenes[sel]||S.scenes[0],m=sc&&M.get(sc.clip);if(!m)return null;const o=S.scenes.find(x=>x.clip!==sc.clip)||sc,m2=M.get(o.clip)||m;return [thumbAt(m,sc.at+(sc.b-sc.a)/2).cv,thumbAt(m2,o.at).cv]},
  tick(){
    this.raf=0;for(const b of this.seen)if(!b.isConnected){this.seen.delete(b);this.io.unobserve(b)}
    if(!this.seen.size||document.hidden)return;
    if(!P.on&&!busy&&!dlg.open){
      if(this.gl===undefined||(this.gl&&this.gl.lost())){this.gl=makeGL(TW,TH);this.src=newCanvas(TW,TH)}
      const im=this.gl&&this.shot();if(im){const t0=performance.now();do{if(!this.q.length)this.q=[...this.seen];const b=this.q.shift();if(b&&b.isConnected&&!(this.still&&b.drawn))try{this.draw(b,im);b.drawn=1}catch(e){console.error(e);break}}while(this.q.length&&performance.now()-t0<9)}
    }
    if(!this.still||[...this.seen].some(b=>!b.drawn))setTimeout(()=>this.go(),P.on?250:16);
  },
  draw(b,[A1,A2]){
    const g=this.gl,c=this.src.getContext('2d',{alpha:false}),D=1.6,now=this.still?.52:performance.now()/1000%D,id=b.fid,f=b.kind==='fx'?fxOf(id):null,lk=b.kind==='look'?lookOf(id):LOOKS[0];
    const put=(im,t)=>{cover(c,im,TW,TH,TW,TH,1.1,Math.sin(t*5)*4,Math.cos(t*4)*4);g.load(this.src)},un=t=>({t:t+3,u:t/D,a:t,d:D,p:Math.exp(-(t%.4)*13),b:t%.4/.4,n:Math.floor(t/.4),k:1,s:3});
    const end={x:1,M:[1,0,0,0],K1:[0,0,0,0],K2:[0,0,0,0],K3:[0,0,0,0],O1:[0,0,0,0],O2:[0,0,0,1],g1:lk[2],g2:lk[3],g3:lk.slice(4),CF:[0,0,0]};
    put(A2,now);g.draw('none','cut',un(now),end);g.cut();
    if(b.kind==='tr'){put(A1,now);const x=clamp((now-.35)/.6,0,.999);if(x<=0)put(A2,now);g.draw('none',x>0?id:'cut',{...un(now),d:.6},{...end,x:x>0?x:1})}
    else if(f&&HOLD.includes(id)){const q=.2,t=id==='stopmo'?Math.floor(now*7.5)/7.5:id==='skip'?Math.floor(now/q)*q:id==='stutter'?now%.1:id==='rewind'?(now<D/2?now:D-now):id==='slowmo'?now*.4:id==='fast'?now*3:now;cover(c,A1,TW,TH,TW,TH,1.25,Math.sin(t*4)*11,Math.cos(t*4)*9);g.load(this.src);g.draw('none','cut',un(now),end)}
    else{if(f&&f.m.includes('p'))for(let i=6;i>0;i--){const t=Math.max(0,now-i*.035);put(A1,t);g.draw(id,'cut',un(t),end)}put(A1,now);g.draw(f?id:'none','cut',un(now),end)}
    b.cv2.getContext('2d').drawImage(g.cv,0,0);
  }};
const fxGrid=(kind,list,on,fn)=>el('div',{className:'tiles strip'},...list.map(x=>PV.tile(kind,x.id,x.n,on(x.id),()=>fn(x.id))));
// Schriftkacheln nacheinander malen, sobald sie zu sehen sind
const FT={q:[],busy:false,io:new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){FT.io.unobserve(e.target);FT.q.push(e.target);FT.run()}},{rootMargin:'120px'}),
  async run(){if(this.busy)return;this.busy=true;while(this.q.length){const b=this.q.shift();if(!b.isConnected)continue;try{await needStyle(b.sid);const st=styleOf(b.sid),w=b.txt.split(' '),sp=sprite(w,{style:b.sid,size:150,col:b.col,ls:0},st.one?0:-1,.55),c=b.cv2,k=Math.min((c.width-10)/sp.w,(c.height-4)/sp.h);const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);x.drawImage(sp.cv,(c.width-sp.w*k)/2,(c.height-sp.h*k)/2,sp.w*k,sp.h*k)}catch(e){console.error(e)}await new Promise(r=>setTimeout(r))}this.busy=false},
  tile(st,txt,on,fn){const cv=newCanvas(330,160),b=el('button',{type:'button','aria-label':'Schrift '+st.n,'aria-pressed':String(on),onclick:fn},cv,el('span',{textContent:st.n}));Object.assign(b,{sid:st.id,txt,col:on?S.col:'',cv2:cv});this.io.observe(b);return b}};
function swatches(val,own,fn,name){
  const inp=el('input',{type:'color','aria-label':name+' frei wählen'});inp.value=val||'#ffffff';inp.oninput=()=>fn(inp.value,true);inp.onchange=()=>panel();const free=val&&!COLORS.some(c=>c[0]===val);
  return el('div',{className:'sw'},own?btn('Original',()=>{fn('');panel()},'',{'aria-pressed':String(!val)}):null,...COLORS.map(([c,n])=>btn('',()=>{fn(c);panel()},'dot',{'aria-label':n,title:n,'aria-pressed':String(val===c),style:'background:'+c})),el('label',{className:'dot free'+(free?' on':''),title:'Eigene Farbe',style:free?'background:'+val:''},inp));
}
function panel(){
  TABS.forEach(([k])=>$('t-'+k).setAttribute('aria-selected',k===tab));
  const p=$('panel'),y=p.scrollTop,key=[tab,SUB[tab],CAT.fx,CAT.tr].join(),old=key===panel.key?[...p.querySelectorAll('.strip')].map(x=>x.scrollLeft):null;panel.key=key;
  p.replaceChildren(...PANELS[tab]().filter(Boolean));p.scrollTop=y;
  p.querySelectorAll('.strip').forEach((x,i)=>{const o=x.querySelector('[aria-pressed=true]');x.scrollLeft=old?old[i]||0:o?o.offsetLeft-x.clientWidth/2+o.offsetWidth/2:0});
}
const PANELS={
  song(){
    const o=el('canvas',{id:'over'});requestAnimationFrame(()=>drawOver(o));
    const len=el('div',{className:'pick'},...[15,20,25,30,60].filter(n=>n<A.dur).map(n=>btn(n+' s',()=>{edit(()=>{S.len=n;setStart(S.start)});panel()},'',{'aria-pressed':String(Math.abs(S.len-n)<.01)})),A.dur<=180?btn('Ganzer Song',()=>{edit(()=>{S.len=A.dur;setStart(0)});panel()},'',{'aria-pressed':String(S.len===A.dur)}):null);
    const mv=n=>()=>{edit(()=>setStart(snap(S.start)+n*beat()));panel()};
    const drops=A.drops.slice(0,4).flatMap((d,i)=>{const t=S.phase+d*beat();return [btn(`Drop ${i+1} · ${ft(t)}`,()=>{edit(()=>setStart(t));panel()}),i===0&&t>beat()*8?btn('8 Schläge vor Drop 1',()=>{edit(()=>setStart(t-8*beat()));panel()}):null]}).filter(Boolean);
    const bpm=el('input',{type:'number',id:'bpm',step:'0.01',min:60,max:220});bpm.value=S.bpm;bpm.setAttribute('aria-label','Tempo in BPM');
    const setB=v=>{if(!(v>=60&&v<=220))return panel();edit(()=>{S.bpm=Math.round(v*100)/100;S.phase%=beat();regrid();cutScenes(false)});panel()};bpm.onchange=()=>setB(+bpm.value);
    const sh=d=>()=>{edit(()=>{S.phase=(S.phase+d+beat())%beat();regrid();cutScenes(false)},'shift');panel()};
    return [h2(S.demo?'Dein Song':S.name),row(btn(S.demo?'Song laden':'Anderen Song laden',()=>$('fSong').click(),'go'),btn('Link von Dropbox oder Drive',()=>linkDlg(),'w')),
      h3('Welche Stelle?'),o,drops.length?row(...drops):null,row(btn('− Takt',mv(-4)),btn('− Schlag',mv(-1)),btn('+ Schlag',mv(1)),btn('+ Takt',mv(4))),
      h3('Länge'),len,...(S.demo||S.lines.length?[]:[h3('Songtext'),LYR.w?para('Wird gerade erkannt, zu sehen unter „Text“.'):row(btn('Text aus dem Song holen',()=>{tab='text';SUB.text='zeilen';ui();LYR.go()},'w'))]),h3('Ton'),slider('Lauter',0,10,.5,S.gain,v=>'+'+String(v).replace('.',',')+' dB',v=>S.gain=v),slider('Ausblenden am Schluss',0,4,.1,S.fade,v=>String(v).replace('.',',')+' s',v=>S.fade=v),
      h3('Tempo'),para('Sitzen die Schnitte neben dem Kick? Dann hier nachstellen. Die hellen Striche unter der Wellenform sind die erkannten Kicks.'),row(el('div',{style:'flex:1 1 110px'},bpm),btn('÷ 2',()=>setB(S.bpm/2)),btn('× 2',()=>setB(S.bpm*2))),row(btn('Früher',sh(-.01),'w'),btn('Später',sh(.01),'w'))];
  },
  clips(){
    return [h2('Deine Clips'),row(btn('Clips laden',()=>$('fClip').click(),'go'),btn('Link von Dropbox oder Drive',()=>linkDlg(),'w')),
      S.demo?para('Gerade siehst du Beispielbilder. Sobald du eigene Clips lädst, verschwinden sie.'):para('Alles bleibt auf deinem Gerät, nichts wird hochgeladen.'),
      ...S.clips.map(c=>{const m=M.get(c.id),t=newCanvas(TW,TH);if(m)t.getContext('2d').drawImage(m.thumbs.reduce((a,b)=>b.score>a.score?b:a).cv,0,0);
        const s=el('span',{textContent:c.name},el('small',{textContent:ft(c.dur)+(c.off?' · aus':'')}));
        return el('div',{className:'clip'+(c.off?' off':'')},t,s,btn(c.off?'Nutzen':'Aus',()=>{edit(()=>{c.off=!c.off;cutScenes(false)});panel()}),btn('✕',()=>{edit(()=>{S.clips=S.clips.filter(x=>x.id!==c.id);cutScenes(false)});panel()},'ic',{'aria-label':c.name+' entfernen'}))}),
      h3('Schnitt-Tempo'),picks([[1,'Jeder Schlag'],[2,'Alle 2'],[4,'Alle 4'],[8,'Alle 8'],['mix','Gemischt']],S.cut,v=>edit(()=>{S.cut=v;cutScenes(true)}))];
  },
  szene(){
    const s=S.scenes[sel];if(!s||!live().length)return [h2('Szene'),para('Lade zuerst Clips.')];
    const m=M.get(s.clip),d=s.b-s.a,c=S.clips.find(x=>x.id===s.clip),go=()=>{P.seek(s.a+Math.min(.3,d/2));panel()};
    const step=n=>()=>{sel=clamp(sel+n,0,S.scenes.length-1);P.seek(S.scenes[sel].a+.001);drawTL();panel()};
    const nr=el('h2',{});nr.append(el('span',{textContent:'Szene '}),`${sel+1}`,el('span',{textContent:` von ${S.scenes.length}`}));const head=[el('div',{className:'nav'},btn('‹',step(-1),'ic',{disabled:!sel,'aria-label':'Vorige Szene'}),nr,btn('›',step(1),'ic',{disabled:sel===S.scenes.length-1,'aria-label':'Nächste Szene'}),seg('szene',[['bild','Bild'],['fx','Effekt'],['tr','Übergang']]))];
    const all=(k,v)=>()=>{edit(()=>S.scenes.forEach((x,i)=>{if(k!=='tr'||i){x[k]=v;if(k==='fx')x.k=s.k}}));say(k==='fx'?'Alle Szenen haben jetzt diesen Effekt.':'Alle Übergänge sind jetzt gleich.')};
    if(SUB.szene==='fx'){return [...head,chips('fx',FXCATS),
      fxGrid('fx',[{id:'none',n:'Ohne'}].concat(FX.filter(f=>f.c===CAT.fx&&f.id!=='none')),id=>id===(fxOf(s.fx)?s.fx:'none'),id=>{edit(()=>{s.fx=id;s.lock=true});panel();P.loop(s.a,Math.min(s.b,s.a+2.5),s.a+Math.min(.15,d/2))}),
      s.fx!=='none'&&!HOLD.includes(s.fx)?slider('Stärke',.2,1.5,.05,s.k??1,pct,v=>s.k=v):null,row(btn('Diesen Effekt auf alle Szenen',all('fx',s.fx),'w'))]}
    if(SUB.szene==='tr')return sel?[...head,chips('tr',TRCATS),fxGrid('tr',TR.filter(f=>f.c===CAT.tr),id=>id===(s.tr||'cut'),id=>{edit(()=>{s.tr=id;s.lock=true});panel();P.loop(s.a-.5,s.a+Math.max(.5,S.trLen+.25),s.a+.001)}),
      slider('Dauer aller Übergänge',.1,.8,.02,S.trLen,v=>v.toFixed(2).replace('.',',')+' s',v=>S.trLen=v),row(btn('Diesen Übergang auf alle Szenen',all('tr',s.tr||'cut'),'w'))]:[...head,para('Die erste Szene hat keinen Übergang. Geh mit › eine Szene weiter.')];
    const shots=el('div',{className:'shots'});
    live().forEach(k=>M.get(k.id).thumbs.forEach(th=>{const cv=newCanvas(TW,TH);cv.getContext('2d').drawImage(th.cv,0,0);const at=clamp(th.t-d/2,0,Math.max(0,M.get(k.id).dur-d-.05));
      shots.append(el('button',{type:'button',className:k.id===s.clip&&Math.abs(at-s.at)<.05?'on':'','aria-label':k.name+' bei '+ft(th.t),onclick:()=>{edit(()=>{s.clip=k.id;s.at=at;s.lock=true});go()}},cv))}));
    const swap=()=>Object.assign(s,pick(d,S.scenes[sel-1],S.scenes.filter(x=>x!==s).concat({clip:s.clip,at:s.at})));
    return [...head,row(btn('Andere Stelle',()=>{edit(swap);go()},'go'),btn(s.lock?'Gesperrt':'Behalten',()=>{edit(()=>s.lock=!s.lock);panel()},'',{'aria-pressed':String(!!s.lock)}),
        btn('Nie wieder zeigen',()=>{edit(()=>{const bad=[Math.max(0,s.at-.2),s.at+d+.2];c.ban=(c.ban||[]).concat([bad]);S.scenes.forEach((x,i)=>{if(x.clip===c.id&&x.at<bad[1]&&x.at+(x.b-x.a)>bad[0]){x.lock=false;Object.assign(x,pick(x.b-x.a,S.scenes[i-1],S.scenes.filter(q=>q!==x)))}})});say('Diese Stelle kommt nicht mehr vor.');go()})),
      m.dur>d+.1?slider('Beginn im Clip',0,Math.max(.1,m.dur-d-.05),.04,s.at,ft,v=>{s.at=v;s.lock=true;P.t=s.a+.001}):null,h3('Oder selbst aussuchen'),shots];
  },
  text(){
    const ls=S.lines,un=ls.some(l=>l.t==null),out=[seg('text',[['zeilen','Zeilen'],['schrift','Schrift'],['bewegung','Bewegung']])];
    if(SUB.text!=='zeilen')TAP.on=false;
    const now=()=>{const ts=S.start+P.t,L=ls.filter(l=>l.t!=null&&l.x.trim());return L.find(l=>ts>=l.t&&ts<l.e)||L.find(l=>l.t>=ts)||L[0]},look=()=>{const l=now();if(l&&!P.on&&!(S.start+P.t>=l.t&&S.start+P.t<l.e))P.seek(clamp(l.t-S.start+.6,0,S.len-.05))};
    if(SUB.text==='schrift'){
      const l=now(),w=(l?l.x:'Dein Text').split(/\s+/).slice(0,2),t=(w.join(' ').length>13?w[0]:w.join(' ')).slice(0,14),txt=S.upper?t.toLocaleUpperCase('de'):t,cur=styleOf(S.style).id;look();
      return [...out,el('div',{className:'fonts strip'},...STYLES.map(st=>FT.tile(st,txt,st.id===cur,()=>{edit(()=>{S.style=st.id;S.col=''});panel()}))),
        h3('Farbe'),swatches(S.col,true,(c,q)=>edit(()=>S.col=c,q&&'col'),'Schriftfarbe'),
        slider('Größe',70,280,5,S.size,v=>v+'',v=>S.size=v),slider('Höhe im Bild',15,85,1,S.y,v=>v<40?'oben':v<60?'Mitte':'unten',v=>S.y=v),slider('Buchstabenabstand',-.04,.3,.01,S.ls||0,v=>(v>0?'+':'')+Math.round(v*100),v=>S.ls=v),slider('Schräg',-15,15,1,S.rot||0,v=>v+'°',v=>S.rot=v),
        picks([[true,'GROSS'],[false,'Wie getippt']],S.upper,v=>edit(()=>S.upper=v)),picks([[true,'Text an'],[false,'Text aus']],S.showText,v=>edit(()=>S.showText=v))];
    }
    if(SUB.text==='bewegung'){
      const play=()=>{const l=now();if(l)P.loop(l.t-S.start-.15,Math.min(l.e-S.start,l.t-S.start+1.8),l.t-S.start+.7)};
      return [...out,h3('Einblenden'),picks([['zeile','Ganze Zeile'],['mit','Wort leuchtet mit'],['wort','Wort für Wort']],S.mode,v=>{edit(()=>S.mode=v);play()}),
        h3('Auftritt'),picks(ANIMS.map(a=>[a.id,a.n]),S.anim,v=>{edit(()=>S.anim=v);play()}),h3('Während der Zeile'),picks(IDLES,S.idle,v=>{edit(()=>S.idle=v);play()}),slider('Pumpt mit dem Kick',0,1,.05,S.tb||0,pct,v=>S.tb=v)];
    }
    if(TAP.on){const n=ls.find(l=>l.t==null);return [h2('Mittippen'),para('Tippe genau dann, wenn die Zeile gesungen wird. Am Computer geht auch die Leertaste.'),btn(n?n.x:'Fertig',TAP.hit,'',{id:'tap',onclick:null,onpointerdown:e=>{e.preventDefault();TAP.hit()}}),row(btn('Beenden',TAP.end))]}
    if(!ls.length){
      const ta=el('textarea',{id:'lyr',placeholder:'Songtext hier einfügen, eine Zeile pro Einblendung'});
      const use=()=>ta.value.split(/\n+/).map(x=>x.trim()).filter(x=>x&&!/^[\[(].*[\])]$/.test(x));
      if(!S.demo||LYR.w)out.push(...LYR.box(),h3('Oder selbst einfügen'));
      out.push(ta,row(btn('Gleichmäßig verteilen',()=>{const l=use();if(!l.length)return say('Füge zuerst den Text ein.');edit(()=>S.lines=spread(l));panel()},'go'),btn('Im Takt mittippen',()=>{const l=use();if(!l.length)return say('Füge zuerst den Text ein.');edit(()=>S.lines=l.map(x=>({t:null,e:null,x})));TAP.start()},'w')));
      if(S.demo&&!LYR.w)out.push(para('Lade deinen Song, dann kann der Text auch automatisch erkannt werden.'));
    }else{
      const here=l=>l.t==null||inCut(S,l),off=ls.filter(l=>!here(l)).length;
      if(ls.some(l=>l.u&&here(l)))out.push(para('Bei den gelb markierten Zeilen war sich die Erkennung nicht sicher. Tipp auf die Zeit zum Anhören und korrigier sie, gleiche Zeilen ändern sich mit.'));
      out.push(...ls.map((l,i)=>{if(!here(l))return null;const x=el('input',{type:'text',id:'l'+i});x.value=l.x;x.setAttribute('aria-label','Zeile '+(i+1));x.oninput=()=>{edit(()=>{l.x=x.value;delete l.u},'line'+i);x.parentNode.classList.remove('un')};x.onchange=()=>{const a=norm(x.dataset.alt||''),same=a&&a!==norm(l.x)?ls.filter(q=>q!==l&&norm(q.x)===a):[];x.dataset.alt=l.x;if(!same.length)return;edit(()=>same.forEach(q=>{q.x=l.x;delete q.u}),'line'+i);ls.forEach((q,k)=>{const y=$('l'+k);if(y){y.value=q.x;y.parentNode.classList.toggle('un',!!q.u)}});say(same.length===1?'Die gleiche Zeile an der anderen Stelle ist auch geändert.':`Die gleiche Zeile ist an ${same.length} weiteren Stellen auch geändert.`)};x.onfocus=()=>{x.dataset.alt=l.x;selL=i;if(l.t!=null&&!P.on)P.seek(l.t-S.start+.15)};
        return el('div',{className:'line'+(i===selL?' on':'')+(l.u?' un':''),data:{i}},btn(l.t==null?'–':ft(l.t-S.start),()=>{if(l.t!=null)P.loop(Math.max(0,l.t-S.start-.15),Math.min(S.len,l.e-S.start+.15),l.t-S.start+.2)},'tm',{'aria-label':'Diese Zeile anhören',title:'Anhören'}),x,btn('✕',()=>{edit(()=>ls.splice(i,1));panel()},'ic',{'aria-label':'Zeile löschen'}))}).filter(Boolean),
        off?para(off===ls.length?'In der ausgewählten Stelle steht noch kein Text. Hol ihn unten mit „Neu erkennen“.':off===1?'Eine Zeile liegt außerhalb der ausgewählten Stelle.':`${off} Zeilen liegen außerhalb der ausgewählten Stelle.`):null,
        row(btn('Zeile dazu',()=>{edit(()=>{const t=S.start+P.t;ls.push({t,e:Math.min(t+4*beat(),S.start+S.len),x:'NEUE ZEILE'});sortL();selL=ls.findIndex(l=>l.t===t)});panel()}),btn('Neu mittippen',()=>{edit(()=>{if(off<ls.length)S.lines=ls.filter(here);S.lines.forEach(l=>{l.t=l.e=null;delete l.w})});TAP.start()}),btn('Alles löschen',()=>{edit(()=>S.lines=[]);panel()})),
        ...BULK.box(),...LYR.box(),
        un?para('Zeilen ohne Zeit erscheinen nicht im Video. Tippe sie mit „Neu mittippen“ ein.'):para('Unten in der Zeitleiste kannst du jede Zeile verschieben und an den Enden länger ziehen.'));
    }
    return out;
  },
  look(){
    const f=(k,n)=>slider(n,0,1,.05,S.fx[k]||0,pct,v=>S.fx[k]=v),o=(k,n)=>slider(n,0,1,.05,S.ov[k]||0,pct,v=>S.ov[k]=v),pm=(k,n)=>slider(n,-1,1,.05,S[k]||0,v=>(v>0?'+':'')+Math.round(v*100),v=>S[k]=v);
    const out=[seg('look',[['auto','Mischung'],['tr','Übergänge'],['kick','Kick'],['farbe','Farbe'],['film','Film']])];
    if(SUB.look==='kick')return [...out,para('Das passiert bei jedem erkannten Kick, im ganzen Video.'),f('strobe','Strobo'),f('zoom','Zoom-Schlag'),f('rgb','Farbversatz'),f('shake','Wackeln'),f('blur','Zoom-Unschärfe'),f('glitch','Glitch'),f('punch','Kontrast-Schlag'),f('color','Farbblitz'),f('stretch','Dehnen'),f('roll','Kippen'),f('wave','Druckwelle'),f('invert','Negativ-Blitz'),f('black','Schwarzblitz'),f('grey','Farbe raus'),f('dim','Rand dunkel'),
      h3('Wie oft?'),picks([[1,'Jeder Kick'],[2,'Jeder 2.'],[4,'Jeder 4.'],[8,'Jeder 8.']],S.fx.every||1,v=>edit(()=>S.fx.every=v)),h3('Farbe vom Farbblitz'),swatches(S.flash,false,(c,q)=>edit(()=>S.flash=c||'#a24dff',q&&'flash'),'Blitzfarbe')];
    if(SUB.look==='farbe')return [...out,fxGrid('look',LOOKS.map(l=>({id:l[0],n:l[1]})),id=>id===lookOf(S.look)[0],id=>{edit(()=>S.look=id);panel()}),h3('Feinheiten'),pm('bright','Helligkeit'),pm('con','Kontrast'),pm('sat','Sättigung')];
    if(SUB.look==='film')return [...out,para('Liegt durchgehend über dem ganzen Video.'),o('grain','Filmkorn'),o('vig','Dunkler Rand'),o('glow','Leuchten'),o('leak','Lichtlecks'),o('dust','Staub & Kratzer'),o('scan','Bildzeilen'),o('bars','Kinobalken')];
    if(SUB.look==='tr'){
      const tog=id=>{edit(()=>{S.trPool=S.trPool.includes(id)?S.trPool.filter(x=>x!==id):S.trPool.concat(id);if(!S.trRate)S.trRate=1;retr()});panel();const i=S.scenes.findIndex((s,k)=>k&&s.tr===id);if(i>0){const s=S.scenes[i];P.loop(s.a-.5,s.a+Math.max(.5,S.trLen+.25),s.a+.001)}};
      return [...out,para(S.trPool.length?`${S.trPool.length} ausgewählt, nur diese kommen vor.`:'Passend zur Mischung. Oder selbst welche antippen:'),chips('tr',TRCATS),
        fxGrid('tr',TR.filter(f=>f.c===CAT.tr&&f.id!=='cut'),id=>S.trPool.includes(id),tog),
        S.trPool.length?row(btn('Auswahl leeren',()=>{edit(()=>{S.trPool=[];retr()});panel()})):null,
        slider('Zwischen den Clips',0,1,.05,S.trRate,v=>v>=1?'jeder Wechsel':v?pct(v):'keine',v=>{S.trRate=v;retr()}),slider('Dauer',.1,.8,.02,S.trLen,v=>v.toFixed(2).replace('.',',')+' s',v=>S.trLen=v),row(btn('Übergänge neu würfeln',()=>edit(retr),'w'))];
    }
    const own=S.pack==='own',tog=id=>{edit(()=>{S.pool=S.pool.includes(id)?S.pool.filter(x=>x!==id):S.pool.concat(id);refx()});panel()};
    return [...out,para('Welche Effekte soll die Automatik nehmen? Gesperrte Szenen bleiben, wie sie sind.'),picks(PACKS.map(x=>[x[0],x[1]]),S.pack,v=>{edit(()=>{S.pack=v;refx()});if(v!=='own'&&!P.on)P.play()}),
      slider('Szenen mit Effekt',0,1,.05,S.fxRate,pct,v=>{S.fxRate=v;refx()}),row(btn('Effekte neu würfeln',()=>edit(refx),'w')),
      ...(own?[h3('Tippe an, was vorkommen darf'),para(S.pool.length?S.pool.length+' ausgewählt':'Noch nichts ausgewählt.'),chips('fx',FXCATS),fxGrid('fx',FX.filter(x=>x.c===CAT.fx&&x.id!=='none'),id=>S.pool.includes(id),tog)]:[])];
  }
};
const sortL=()=>S.lines.sort((a,b)=>(a.t??1e9)-(b.t??1e9));
function spread(l){
  const p=beat(),n=Math.max(1,S.len/p),st=Math.max(2,Math.floor(n/l.length/2)*2),t0=Math.max(S.start,snap(S.start));
  const d=st*l.length<=n+.5?st*p:S.len/l.length;
  return l.map((x,i)=>({t:t0+i*d,e:Math.min(S.start+S.len,t0+(i+1)*d),x}));
}
let markI=-2;function lineMark(){if(tab!=='text'||!P.on)return;const ts=S.start+P.t,i=S.lines.findIndex(l=>l.t!=null&&ts>=l.t&&ts<l.e);if(i===markI)return;markI=i;document.querySelectorAll('.line').forEach(d=>d.classList.toggle('on',+d.dataset.i===i))}
// Alle Zeilen in einem Feld ändern, die Zeiten bleiben (praktisch nach dem Erkennen)
const BULK={on:false,box(){
  if(!this.on)return [row(btn('Alle Zeilen in einem Feld ändern',()=>{this.on=true;panel();$('bulk').focus()},'w'))];
  const ta=el('textarea',{id:'bulk','aria-label':'Alle Textzeilen'});ta.value=S.lines.map(l=>l.x).join('\n');ta.rows=Math.min(12,S.lines.length+1);
  return [para('Eine Zeile pro Einblendung. Zeile 1 behält die Zeit von Zeile 1 und so weiter.'),ta,row(btn('Übernehmen',()=>{
    const n=ta.value.split('\n').map(x=>x.trim()).filter(Boolean),o=S.lines.length;this.on=false;
    edit(()=>S.lines=n.map((x,i)=>S.lines[i]?{...S.lines[i],x}:{t:null,e:null,x}));panel();
    say(n.length>o?`${n.length-o} neue Zeilen haben noch keine Zeit. Nimm „Neu mittippen“.`:'Text übernommen, die Zeiten sind geblieben.')},'go'),btn('Abbrechen',()=>{this.on=false;panel()}))];
}};
const TAP={on:false,
  start(){this.on=true;tab='text';SUB.text='zeilen';P.stop();P.t=0;panel();$('panel').scrollTop=0;setTimeout(()=>P.play(),500)},
  hit(){if(!P.on&&P.t<S.len-.2)return void P.play();const i=S.lines.findIndex(l=>l.t==null);if(i<0)return TAP.end();const t=S.start+Math.max(0,P.t-.08),l=S.lines[i],pr=S.lines[i-1];l.t=t;l.e=Math.min(t+4,S.start+S.len);if(pr&&pr.e>t)pr.e=t;save();drawTL();if(i===S.lines.length-1)TAP.end();else panel()},
  end(){TAP.on=false;panel();if(!S.lines.some(l=>l.t==null))say('Alle Zeilen sitzen. Unten kannst du sie noch verschieben.')}};
function drawOver(cv){
  if(!cv.isConnected)return;const w=cv.clientWidth,h=cv.clientHeight,r=2;cv.width=w*r;cv.height=h*r;const c=cv.getContext('2d');
  const draw=()=>{c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,w,h);const a=S.start/A.dur*w,b=(S.start+S.len)/A.dur*w;c.fillStyle='#3d2b57';c.fillRect(a,0,Math.max(4,b-a),h);
    for(let x=0;x<w;x+=2){const i=Math.floor(x/w*A.peaks.length),j=Math.floor((x+2)/w*A.peaks.length);let v=0;for(let k=i;k<=j;k++)v=Math.max(v,A.peaks[k]||0);c.fillStyle=x>=a&&x<=b?'#c79bff':'#5a4a70';c.fillRect(x,h/2-v*h*.44,1.4,Math.max(1,v*h*.88))}
    c.fillStyle='#a9e4ff';A.drops.forEach(d=>c.fillRect((S.phase+d*beat())/A.dur*w-1,0,2,h))};draw();
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);past.push(JSON.stringify(S));future=[];const L=cv.getBoundingClientRect(),t=x=>(x-L.left)/L.width*A.dur,t0=t(e.clientX),s0=S.start,inside=t0>=s0&&t0<=s0+S.len;
    const mv=q=>{const n=inside?s0+t(q.clientX)-t0:t(q.clientX)-S.len/2;S.start=clamp(snap(n),0,Math.max(0,A.dur-S.len));draw()};mv(e);cv.onpointermove=mv;
    cv.onpointerup=cv.onpointercancel=()=>{cv.onpointermove=cv.onpointerup=cv.onpointercancel=null;setStart(S.start);changed()}};
}

/* ---------- Liedtext erkennen ---------- */
const LOWMEM='Die Texterkennung braucht mehr Speicher, als dieses Gerät frei hat. Schließ andere Tabs und Apps, mach sie am Computer oder füge den Text ein.';
const LYR={w:null,msg:'',live:'',p:0,
  // Merker: Ist die Seite beim letzten Mal mitten in der Erkennung abgestürzt?
  mark(v){try{v?localStorage.setItem('promo-lyrrun','1'):localStorage.removeItem('promo-lyrrun')}catch(_){}},
  crashed(){let v=null;try{v=localStorage.getItem('promo-lyrrun')}catch(_){}this.mark();if(v)this.own(false);return v?LOWMEM:''},
  // Darf die Erkennung von allein starten? Nach einem Absturz erst wieder, wenn sie einmal geklappt hat
  own(v){try{if(v===undefined)return !localStorage.getItem('promo-lyrno');v?localStorage.removeItem('promo-lyrno'):localStorage.setItem('promo-lyrno','1')}catch(_){}return true},
  box(){
    const has=S.lines.length>0,run=[el('div',{className:'pg'},el('div',{id:'lp',style:`width:${this.p*100}%`})),el('p',{id:'lm',textContent:this.msg}),el('p',{id:'ll',className:'live',textContent:this.live}),row(btn('Abbrechen',()=>this.stop(),'w'))];
    if(this.w)return [h3('Songtext wird erkannt'),...run];
    const lang=el('select',{id:'lang','aria-label':'Sprache'},new Option('Deutsch','german'),new Option('Englisch','english'));lang.value=S.lang||'german';lang.onchange=()=>{S.lang=lang.value;save()};
    return [h3(has?'Nochmal aus dem Song holen':'Text aus dem Song holen'),has?null:para('Trennt die Stimme vom Beat, hört die ausgewählte Stelle ab und setzt jedes Wort auf seine Zeit.'),
      row(el('div',{style:'flex:1 1 120px'},lang),btn(has?'Neu erkennen':'Text erkennen',()=>this.go(),has?'w':'go')),
      has?null:para(`Lädt beim ersten Mal 800 MB, also am besten im WLAN. Danach liegt es auf dem Gerät und eine Erkennung dauert ein paar Minuten.${PHONE?' Braucht ein neueres Handy, sonst nimm den Computer.':''}`)].filter(Boolean)},
  tell(m,p){this.msg=m;this.p=p??this.p;if($('lm')){$('lm').textContent=m;$('lp').style.width=this.p*100+'%';$('ll').textContent=this.live}},
  // Bildschirm anlassen: Geht das Handy schlafen, hält der Browser die Erkennung an
  awake(on){try{if(on)navigator.wakeLock.request('screen').then(l=>{if(this.w)this.lock=l;else l.release()}).catch(()=>{});else if(this.lock){this.lock.release();this.lock=null}}catch(_){}},
  stop(m){if(this.w&&this.w.terminate)this.w.terminate();this.w=this.job=null;this.live='';this.mark();this.awake();if(m)say(m);if(tab==='text'||tab==='song')panel()},
  // Am Computer von allein, sobald Song und Clips da sind, aber nur wenn das Modell schon auf dem Gerät liegt und einmal je Song
  async auto(){const ok=()=>!this.w&&!busy&&!S.lines.length&&!S.demo&&this.auto1!==S.songKey;if(PHONE||!song||!ok()||!this.own()||!await lyrCached()||!ok())return;this.go(true)},
  async go(bg){
    if(this.w)return;if(!bg)P.stop();const key=this.auto1=S.songKey,s0=S.start,len=S.len,job=this.job={};let got=[],env=null;this.w={};this.bg=bg;
    this.msg='Song wird vorbereitet …';this.live='';this.p=0;this.mark(1);try{navigator.storage.persist().catch(()=>{})}catch(_){} // Modell und Projekt nicht wegwerfen, wenn der Platz knapp wird
    if(!bg||tab==='text')panel();this.awake(true);
    // Zwischen zwei Schritten kurz warten, bis der Browser den Speicher des vorigen freigegeben hat
    const run=(data,give)=>{const old=this.w&&this.w.terminate&&this.w;if(old)old.terminate();this.w={};setTimeout(()=>{if(this.job!==job)return;const w=this.w=new Worker(URL.createObjectURL(new Blob([LYR_WORKER],{type:'text/javascript'})),{type:'module'});
      w.onerror=()=>this.w===w&&this.stop('Die Erkennung konnte nicht starten. Prüfe deine Internetverbindung.');w.onmessage=({data:d})=>this.w===w&&on(d);w.postMessage({...data,voice:LYRM.voice,model:LYRM.model,enc:LYRM.enc,language:S.lang||'german'},give)},old?700:0)};
    const step=['Schritt 1 von 3: Stimme vom Beat trennen …','Schritt 2 von 3: Zuhören …','Schritt 3 von 3: Text aufschreiben …'],all=LYRM.mb.reduce((a,b)=>a+b,0),grid=beat()*(32*beat()>16?16:32);
    const on=d=>{
      if(d.voice){env=d.env;return run({pcm:d.voice,grid},[d.voice.buffer])}
      if(d.heard)return run({heard:d.heard},d.heard.filter(x=>x.h).map(x=>x.h.buffer));
      if(d.err){console.error(d.err);if(d.net)return this.stop('Das Sprachmodell konnte gerade nicht geladen werden. Prüfe dein Internet und probier es in ein paar Minuten nochmal.');if(/memory|alloc|buffer|^\d+$|undefined/i.test(d.err))return this.stop(LOWMEM);return this.stop('Die Erkennung hat nicht geklappt. Füge den Text selbst ein.')}
      if(d.load!=null){const m=Math.min(d.load/1048576,LYRM.mb[d.part])+LYRM.mb.slice(0,d.part).reduce((a,b)=>a+b,0);this.tell(`Sprachmodell wird geladen: ${Math.round(m)} von ${all} MB`,m/all)}
      if(d.split!=null)this.tell(step[0],d.split*.55);
      if(d.hear!=null)this.tell(step[1],.55+d.hear*.17);
      if(d.ready)this.tell(step[2],.72);
      if(d.live!=null){this.live=d.live.trim().slice(-90);this.tell(step[2])}
      if(d.done!=null)this.tell(this.msg,Math.max(this.p,.72+d.done*.28));
      if(d.rows)got=got.concat(d.rows);
      if(d.end){this.own(true);const L=S.songKey===key?lyrLines(got,len,env):[];if(L.length)edit(()=>{S.lines=L.map(l=>({...l,t:l.t+s0,e:l.e+s0}));S.showText=true;sortL()});const V=S.lines.filter(l=>inCut(S,l));this.stop(L.length?`Songtext erkannt: ${V.length===1?'1 Zeile':V.length+' Zeilen'}. Lies kurz drüber${V.some(l=>l.u)?', vor allem die gelb markierten':''}.`:'Kein Gesang erkannt. Füge den Text selbst ein.')}};
    try{await new Promise(r=>setTimeout(r,60));const ch=[0,1].map(i=>resample(song.getChannelData(Math.min(i,song.numberOfChannels-1)),song.sampleRate,44100,s0,len+1.2));if(this.job===job)run({song:ch},ch.map(x=>x.buffer))}catch(e){console.error(e);this.stop('Die Erkennung hat nicht geklappt. Füge den Text selbst ein.')}
  }};
document.addEventListener('visibilitychange',()=>{if(LYR.w){LYR.mark(!document.hidden);if(!document.hidden)LYR.awake(true)}});addEventListener('pagehide',()=>LYR.mark());

/* ---------- Fertiges Video ---------- */
const dlg=$('dlg');let job=null,outUrl='';
dlg.addEventListener('cancel',e=>{if(job)e.preventDefault()});
dlg.addEventListener('close',()=>{const v=dlg.querySelector('video');if(v)v.pause();if(outUrl){URL.revokeObjectURL(outUrl);outUrl=''}dlg.replaceChildren()});
$('export').onclick=()=>{
  P.stop();if(busy)return say('Einen Moment, hier wird noch geladen.');
  const un=S.lines.some(l=>l.t==null);
  dlg.replaceChildren(h2('Video machen'),para(`${ft(S.len)} Minuten, Hochformat, 30 Bilder pro Sekunde, MP4 mit Ton.`),S.demo?para('Das ist noch das Beispiel. Lade erst deinen Song und deine Clips, wenn es dein eigenes Video werden soll.'):null,un?para('Einige Textzeilen haben noch keine Zeit und fehlen im Video.'):null,LYR.w?para('Der Songtext wird gerade noch erkannt. Warte kurz, sonst fehlt er im Video.'):null,
    !S.demo&&!S.lines.length&&!LYR.w?para('Im Video steht noch kein Text.'):null,!S.demo&&!S.lines.length&&!LYR.w?row(btn('Erst den Songtext erkennen',()=>{dlg.close();tab='text';SUB.text='zeilen';ui();LYR.go()},'w')):null,
    row(btn('Volle Qualität (1080p)',()=>make(1080),'go'),btn('Schneller (720p)',()=>make(720),'w')),row(btn('Zurück',()=>dlg.close(),'w')));
  [...dlg.childNodes].forEach(n=>n.nodeType===3&&n.remove());dlg.showModal();
};
async function make(size){
  const bar=el('div'),m=el('p',{textContent:'Wird vorbereitet …'}),ctl=new AbortController();LYR.stop();job=ctl;busy=true;P.drop();
  dlg.replaceChildren(h2('Dein Video entsteht'),el('div',{className:'pg'},bar),m,para(PHONE?'Lass die Seite offen und das Display an.':'Lass dieses Fenster offen.'),row(btn('Abbrechen',()=>ctl.abort(),'w')));
  let lock=null;try{lock=await navigator.wakeLock.request('screen')}catch(_){}
  const t0=performance.now();
  try{
    const snapS=JSON.parse(JSON.stringify(S)),r=await renderVideo(snapS,A,getMix(),size,q=>{bar.style.width=q*100+'%';const l=(performance.now()-t0)/1000*(1/q-1);m.textContent=Math.round(q*100)+' %'+(q>.06&&l>1?`, noch etwa ${l>90?Math.round(l/60)+' Minuten':Math.ceil(l)+' Sekunden'}`:'')},ctl.signal);
    const name=(S.name.replace(/[\\/:*?"<>|]+/g,' ').trim()||'Promo')+' - Promo.mp4',file=new File([r.blob],name,{type:'video/mp4'});
    outUrl=URL.createObjectURL(r.blob);window.lastVideo=r.blob;
    const v=el('video',{controls:true,playsInline:true,src:outUrl});v.setAttribute('playsinline','');
    const share=navigator.canShare&&navigator.canShare({files:[file]})&&PHONE;
    const dl=()=>{const a=el('a',{href:outUrl,download:name});document.body.append(a);a.click();a.remove()};
    dlg.replaceChildren(h2('Fertig'),v,para(`${r.w}×${r.h}, ${(r.blob.size/1048576).toFixed(1).replace('.',',')} MB. Hör es dir einmal mit Ton an.${S.fx.strobe>0||S.scenes.some(x=>FLASHY.includes(x.fx))?' Es enthält Lichtblitze, schreib das beim Posten am besten dazu.':''}`),
      row(share?btn('Sichern oder teilen',()=>navigator.share({files:[file]}).catch(e=>{if(e.name!=='AbortError')dl()}),'go'):null,btn('Herunterladen',dl,share?'w':'go')),row(btn('Weiter bearbeiten',()=>dlg.close(),'w')));
    dlg.querySelectorAll('.row').forEach(x=>[...x.childNodes].forEach(n=>n.nodeType===3&&n.remove()));
  }catch(e){
    if(e.name==='AbortError')dlg.close();
    else{console.error(e);dlg.replaceChildren(h2('Das hat nicht geklappt'),para(e.message==='noencoder'?'Dieser Browser kann keine Videos erzeugen. Nimm am Computer oder Samsung Chrome, am iPhone Safari mit iOS 16.4 oder neuer.':'Das Video konnte nicht erstellt werden. Schließ andere Apps und versuch es mit 720p nochmal.'),row(btn('Mit 720p versuchen',()=>make(720),'go'),btn('Zurück',()=>dlg.close(),'w')))}
  }finally{if(job===ctl){job=null;busy=false}try{lock&&lock.release()}catch(_){}P.show()}
}

/* ---------- Hilfe, Installieren, Tasten ---------- */
let inst=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();inst=e});
$('help').onclick=()=>{
  P.stop();const ios=/iPhone|iPad/.test(navigator.userAgent)||(PHONE&&/Mac/.test(navigator.platform)),li=(...a)=>el('ul',{},...a.map(x=>el('li',{textContent:x})));
  dlg.replaceChildren(h2('So geht’s'),li('Song laden: Tempo und Drop werden gesucht, du wählst die Stelle.','Clips laden: Sie werden automatisch im Takt geschnitten.','Liegt alles in Dropbox oder Google Drive? Dann füg einfach die Links ein.','Gefällt eine Szene nicht, tipp sie unten an und nimm „Andere Stelle“ oder „Nie wieder zeigen“.','Den Songtext holst du unter „Text“ mit „Text erkennen“, oder du fügst ihn ein. Unter „Schrift“ Stil und Farbe wählen.','Zwischen den Clips kommen automatisch Übergänge. Welche, bestimmst du unter „Effekte“ → „Übergänge“.','Unter „Effekte“ eine Mischung wählen, oder in der Szene selbst Effekt und Übergang antippen.','„Video machen“ und sichern.'),
    h2('Als App'),para(ios?'In Safari auf Teilen tippen, dann „Zum Home-Bildschirm“.':inst?'Dann liegt Promo-Studio wie eine normale App auf deinem Gerät.':'Im Browser-Menü „App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen.'),
    row(...[inst&&btn('App installieren',()=>{inst.prompt();inst=null;dlg.close()},'go'),btn('Neu anfangen',async function(){if(this.dataset.sure){try{localStorage.removeItem('promo-studio');await DB.clear()}catch(_){}removeEventListener('pagehide',flush);clearTimeout(saveT);location.reload()}else{this.dataset.sure=1;this.textContent='Alles löschen? Nochmal tippen'}}),btn('Schließen',()=>dlg.close(),'w')].filter(Boolean)));
  dlg.showModal();
};
addEventListener('keydown',e=>{
  if(dlg.open||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&e.target.type!=='range')return;
  const k=e.key.toLowerCase();
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)TAP.on?TAP.hit():toggle()}
  else if((e.metaKey||e.ctrlKey)&&k==='z'){e.preventDefault();e.shiftKey?travel(future,past):travel(past,future)}
  else if(k==='arrowleft'&&e.target.type!=='range')P.seek(P.t-beat());else if(k==='arrowright'&&e.target.type!=='range')P.seek(P.t+beat());
});
addEventListener('keyup',e=>{if(e.code==='Space'&&e.target.tagName==='BUTTON'&&!dlg.open)e.preventDefault()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&P.on){P.stop();P.show()}});

/* ---------- Start ---------- */
async function demo(){
  song=demoSong();A=await analyse(song);
  S.demo=true;S.bpm=A.bpm;S.phase=A.phase;S.songKey='demo';S.len=20;
  S.clips=DEMO.map(([n,k])=>{const id='demo'+k;demoClip(k,id);return {id,name:n,dur:8,ban:[]}});
  setStart(A.drops.length?Math.max(0,S.phase+A.drops[0]*beat()-8*beat()):0,true);
  S.lines=spread(['Licht aus','Bass an','Wir gehen nicht nach Haus','Noch ein Drop']);
}
async function boot(){
  busy=true;ui();histBtns();
  let old=null;try{old=JSON.parse(localStorage.getItem('promo-studio')||'null')}catch(_){}
  let ok=false;
  if(old&&!old.demo){
    try{
      const f=await DB.get('song');
      if(f){say('Dein letztes Projekt wird geöffnet …');song=await decodeSong(f);A=await analyse(song);S={...S,...old,fx:{...S.fx,...old.fx},ov:{...old.ov}};S.style=styleOf(S.style).id;S.scenes.forEach(x=>{if(x.fx==='whip'){x.fx='none';x.tr='whipu'}if(!fxOf(x.fx))x.fx='none'});
        if(!(old.trV>=2)){S.trV=2;S.trRate=1;S.trPool=(S.pool||[]).filter(x=>x.startsWith('t:')).map(x=>x.slice(2));S.pool=(S.pool||[]).filter(x=>!x.startsWith('t:'));S.scenes.forEach((x,i)=>{if((!x.tr||x.tr==='cut')&&(!x.lock||x.tr===undefined))x.tr=autoTr(S.scenes.slice(0,i))})}
        regrid();
        for(const c of S.clips){try{const b=await DB.get('clip:'+c.id);if(!b)throw 0;await loadClip(b,c.id)}catch(_){c.gone=true}}
        const g=S.clips.filter(c=>c.gone).length;S.clips=S.clips.filter(c=>!c.gone);cutScenes(false);ok=true;
        say(g?`${g} Clips konnten nicht wieder geladen werden. Bitte neu hinzufügen.`:'Dein letztes Projekt ist wieder da.')}
    }catch(e){console.error(e)}
  }
  if(!ok)await demo();
  try{const used=new Set(S.clips.map(c=>'clip:'+c.id));for(const k of await DB.run('readonly',s=>s.getAllKeys()))if(k!=='song'&&!used.has(k))DB.del(k)}catch(_){}
  busy=false;ui();drawTL();panel();P.t=Math.min(S.len-.1,(S.demo?1.2:0));P.show();{const c=LYR.crashed();if(c)say(c)}
  needStyle(S.style).then(()=>{P.show();warm()}).catch(()=>{});
}
opened=boot().catch(e=>{console.error(e);busy=false});
if('serviceWorker' in navigator&&location.protocol==='https:'){
  // Beim allerersten Öffnen einmal still neu laden, damit die Texterkennung alle Rechenkerne nutzen darf. Nur solange noch niemand etwas angefasst hat
  let hands=false;addEventListener('pointerdown',()=>hands=true,{once:true,capture:true});addEventListener('keydown',()=>hands=true,{once:true,capture:true});
  navigator.serviceWorker.addEventListener('controllerchange',async()=>{await opened;try{if(!self.crossOriginIsolated&&!hands&&S.demo&&!busy&&!sessionStorage.getItem('promo-iso')){sessionStorage.setItem('promo-iso','1');location.reload()}}catch(_){}});
  navigator.serviceWorker.register('sw.js').catch(()=>{});
}
