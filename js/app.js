const $=i=>document.getElementById(i);
const el=(t,p={},...k)=>{const e=document.createElement(t);for(const x in p){if(x==='data')Object.assign(e.dataset,p[x]);else if(x in e)e[x]=p[x];else e.setAttribute(x,p[x])}e.append(...k.filter(x=>x!=null));return e};
const btn=(txt,fn,cls='',p={})=>el('button',{type:'button',className:cls,textContent:txt,onclick:fn,...p});
const ft=s=>{s=Math.max(0,s);const m=Math.floor(s/60+1e-6);return m+':'+(Math.floor((s-m*60)*10+1e-4)/10).toFixed(1).padStart(4,'0').replace('.',',')};
let sayT;const say=x=>{$('say').textContent=x;$('say').classList.add('on');clearTimeout(sayT);sayT=setTimeout(()=>$('say').classList.remove('on'),4200)};

/* ---------- Zustand ---------- */
let S={v:1,demo:true,name:'Beispiel',songKey:'',bpm:148,phase:0,start:0,len:20,cut:2,clips:[],scenes:[],lines:[],style:'eis',size:140,y:64,mode:'zeile',upper:true,showText:true,look:'orig',bright:0,fx:{strobe:.45,zoom:.7,rgb:.5,shake:.3},autoFx:true,gain:0,fade:1};
let song=null,A=null,mix=null,mixKey='',tab='song',sel=0,selL=0,past=[],future=[],lastKey='',lastT=0,busy=false;
const beat=()=>60/S.bpm;
function edit(fn,key){
  const now=Date.now();
  if(!key||key!==lastKey||now-lastT>1200){past.push(JSON.stringify(S));if(past.length>80)past.shift()}
  lastKey=key||'';lastT=now;future=[];fn();changed();
}
function changed(){save();histBtns();drawTL();if(!P.on)P.show()}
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
function autoFx(prev){
  if(!S.autoFx)return 'none';
  const o=[['none',5],['push',3],['pull',2],['glitch',2],['whip',2],['mirror',1],['triple',1]].filter(x=>x[0]==='none'||x[0]!==prev);
  let r=Math.random()*o.reduce((a,x)=>a+x[1],0);for(const x of o)if((r-=x[1])<0)return x[0];return 'none';
}
// neu=true mischt alles außer gesperrten Szenen neu, sonst bleiben vorhandene Szenen erhalten
function cutScenes(neu){
  if(!A)return;const b=bounds(),old=S.scenes,out=[];
  for(let i=0;i<b.length-1;i++){
    const o=old[i],d=b[i+1]-b[i],alive=o&&live().some(c=>c.id===o.clip);
    if(o&&alive&&(!neu||o.lock)){const m=M.get(o.clip);out.push({...o,a:b[i],b:b[i+1],at:clamp(o.at,0,Math.max(0,m.dur-d-.05))})}
    else out.push({a:b[i],b:b[i+1],...pick(d,out[i-1],out),fx:i?autoFx(out[i-1]&&out[i-1].fx):'none',lock:false});
  }
  S.scenes=out;sel=clamp(sel,0,out.length-1);
}
const sceneAt=t=>{let i=S.scenes.findIndex(s=>t<s.b);return i<0?S.scenes.length-1:i};

/* ---------- Vorschau ---------- */
const stage=makeStage($('cv')),demoCv=newCanvas(270,480);
let AC=null;
const P={on:false,t:0,node:null,pool:[],raf:0,
  key:s=>s.clip+'|'+s.at.toFixed(3)+'|'+s.a.toFixed(3),
  get(i){
    const s=S.scenes[i],m=s&&M.get(s.clip);if(!m||m.demo!=null)return null;
    const k=this.key(s);let x=this.pool.find(p=>p.k===k);if(x)return x;
    const cur=sceneAt(this.t),near=[cur,cur+1,cur+2].map(j=>S.scenes[j]).filter(Boolean).map(this.key);
    if(this.pool.length<(PHONE?3:4)){x={v:mkVideo()};x.v.addEventListener('seeked',()=>{if(!P.on)P.paint()});x.v.addEventListener('loadeddata',()=>{if(!P.on)P.paint()});this.pool.push(x)}
    else x=this.pool.find(p=>!near.includes(p.k))||this.pool[0];
    x.v.pause();if(x.url!==m.url){x.url=m.url;x.v.src=m.url;x.v.load()}
    x.k=k;x.want=-1;this.aim(x,s.at);return x;
  },
  aim(x,t){if(Math.abs((x.want??-1)-t)<.01)return;x.want=t;try{x.v.currentTime=t}catch(_){}},
  paint(){
    if(!A||!S.scenes.length)return;
    const t=this.t,i=sceneAt(t),s=S.scenes[i],m=M.get(s.clip);let img=null;
    if(m&&m.demo!=null){demoDraw(m.demo,demoCv.getContext('2d'),s.at+t-s.a,270,480);img={src:demoCv,w:270,h:480}}
    else if(m){
      const x=this.get(i),v=x.v,ex=clamp(s.at+t-s.a,0,Math.max(0,m.dur-.05));
      if(this.on){if(v.paused&&v.readyState>=2&&ex<m.dur-.1)v.play().catch(()=>{});if(!v.seeking&&v.readyState>=2&&Math.abs(v.currentTime-ex)>.3)v.currentTime=ex;x.want=-1}
      else{if(!v.paused)v.pause();this.aim(x,ex)}
      if(v.readyState>=2&&v.videoWidth&&!(v.seeking&&this.on))img={src:v,w:v.videoWidth,h:v.videoHeight};
      if(this.on){this.get(i+1);this.get(i+2);for(const p of this.pool)if(p!==x&&!p.v.paused)p.v.pause()}
    }
    drawFrame(stage,S,A,s,t,img);
    $('time').textContent=ft(t)+' / '+ft(S.len);
    $('head').style.left=t/S.len*100+'%';
    lineMark();
  },
  show(){cancelAnimationFrame(this.raf);this.raf=requestAnimationFrame(()=>this.on?this.tick():this.paint())},
  tick(){
    if(!this.on)return;
    this.t=clamp(AC.currentTime-this.t0-(AC.outputLatency||0),0,S.len);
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
    this.node=AC.createBufferSource();this.node.buffer=mix;this.node.connect(AC.destination);
    const at=AC.currentTime+.04;this.node.start(at,this.t);this.t0=at-this.t;this.on=true;ui();this.tick();
  },
  stop(){cancelAnimationFrame(this.raf);if(this.node){try{this.node.stop()}catch(_){}this.node=null}if(this.on){this.on=false;this.pool.forEach(p=>{p.v.pause();p.want=-1});ui()}},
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
  S.scenes.forEach((s,i)=>{const m=M.get(s.clip),b=el('button',{type:'button',className:(i===sel?'on ':'')+(s.lock?'lk':''),title:'Szene '+(i+1),'aria-label':'Szene '+(i+1)+' bei '+ft(s.a)});
    b.style.left=s.a/S.len*100+'%';b.style.width=(s.b-s.a)/S.len*100+'%';
    if(m)b.style.backgroundImage=`url(${turl(thumbAt(m,s.at+(s.b-s.a)/2))})`;
    b.onclick=()=>{sel=i;tab='szene';P.seek(s.a+.001);if(P.on)P.stop();document.body.classList.remove('full');drawTL();panel()};R.append(b)});
  const T=$('rowT');T.textContent='';
  S.lines.forEach((l,i)=>{if(l.t==null||l.e<S.start||l.t>S.start+S.len)return;
    const d=el('div',{className:i===selL?'on':'',title:l.x},el('b',{className:'l'}),l.x||'…',el('b',{className:'r'}));
    const pos=()=>{d.style.left=(l.t-S.start)/S.len*100+'%';d.style.width=Math.max(.6,(l.e-l.t)/S.len*100)+'%'};pos();
    d.onpointerdown=e=>{e.preventDefault();d.setPointerCapture(e.pointerId);const x0=e.clientX,t0=l.t,e0=l.e,side=e.target.className;let mv=false;
      d.onpointermove=q=>{const dt=(q.clientX-x0)/tr.offsetWidth*S.len;if(!mv){if(Math.abs(q.clientX-x0)<4)return;mv=true;past.push(JSON.stringify(S));future=[]}
        if(side!=='r')l.t=side==='l'?Math.min(e0-.2,t0+dt):t0+dt;if(side!=='l')l.e=side==='r'?Math.max(t0+.2,e0+dt):e0+dt;pos();if(!P.on)P.show()};
      d.onpointerup=d.onpointercancel=()=>{d.onpointermove=d.onpointerup=d.onpointercancel=null;selL=i;tab='text';if(!mv)P.seek(Math.max(0,l.t-S.start+.15));changed();panel()}};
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
  if(busy)return;busy=true;P.stop();say('Song wird gelesen und der Takt gesucht …');
  try{
    const b=await decodeSong(f),an=await analyse(b);
    past=[];future=[];song=b;A=an;mixKey='';
    if(S.demo)dropDemo();
    Object.assign(S,{name:f.name.replace(/\.[^.]+$/,''),songKey:f.name+f.size,bpm:an.bpm,phase:an.phase,lines:[]});
    S.len=b.duration<=45?b.duration:25;setStart(b.duration<=45?0:an.drops.length?an.phase+an.drops[0]*60/an.bpm:0,true);
    keep('song',f);
    say(`${String(an.bpm).replace('.',',')} BPM erkannt.`+(live().length?'':' Jetzt deine Clips laden.'));
    if(!live().length)tab='clips';
  }catch(e){console.error(e);say('Diesen Song kann der Browser nicht lesen. Probier MP3 oder WAV.')}
  busy=false;ui();changed();panel();
}
function dropDemo(){S.demo=false;S.clips=S.clips.filter(c=>!M.get(c.id)||M.get(c.id).demo==null);S.lines=[];S.scenes=[]}
async function addClips(fs){
  if(busy)return;busy=true;P.stop();let ok=0,bad=[],n=0;const was=S.demo;
  past=[];future=[];
  for(const f of fs){
    say(`Clip ${++n} von ${fs.length} wird geladen …`);const id=uid();
    try{const m=await loadClip(f,id);if(!ok)S.clips=S.clips.filter(c=>!M.get(c.id)||M.get(c.id).demo==null);S.clips.push({id,name:f.name,dur:m.dur,ban:[]});ok++;await keep('clip:'+id,f)}catch(e){console.error(f.name,e);bad.push(f.name)}
  }
  busy=false;if(ok){S.demo=false;if(was&&S.name==='Beispiel')S.lines=[];cutScenes(false)}
  say(bad.length?`${bad.length===1?bad[0]+' kann':bad.length+' Clips können'} hier nicht gelesen werden. Speichere sie als MP4 (H.264).`:ok+(ok===1?' Clip':' Clips')+' geladen und im Takt geschnitten.');
  ui();changed();panel();
}
$('fSong').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)addSong(f)};
$('fClip').onchange=e=>{const f=[...e.target.files];e.target.value='';if(f.length)addClips(f)};
addEventListener('dragover',e=>{if([...e.dataTransfer.types].includes('Files')){e.preventDefault();document.body.classList.add('dragging')}});
addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('dragging')});
addEventListener('drop',async e=>{e.preventDefault();document.body.classList.remove('dragging');const f=[...e.dataTransfer.files],a=f.find(isAudio),v=f.filter(x=>!isAudio(x)&&(/^video\//.test(x.type)||/\.(mov|mp4|m4v|webm)$/i.test(x.name)));if(a)await addSong(a);if(v.length)await addClips(v)});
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
function panel(){
  TABS.forEach(([k])=>$('t-'+k).setAttribute('aria-selected',k===tab));
  const p=$('panel'),y=p.scrollTop;p.replaceChildren(...PANELS[tab]().filter(Boolean));p.scrollTop=y;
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
    return [h2(S.demo?'Dein Song':S.name),row(btn(S.demo?'Song laden':'Anderen Song laden',()=>$('fSong').click(),'go')),
      h3('Welche Stelle?'),o,drops.length?row(...drops):null,row(btn('− Takt',mv(-4)),btn('− Schlag',mv(-1)),btn('+ Schlag',mv(1)),btn('+ Takt',mv(4))),
      h3('Länge'),len,h3('Ton'),slider('Lauter',0,10,.5,S.gain,v=>'+'+String(v).replace('.',',')+' dB',v=>S.gain=v),slider('Ausblenden am Schluss',0,4,.1,S.fade,v=>String(v).replace('.',',')+' s',v=>S.fade=v),
      h3('Tempo'),para('Sitzen die Schnitte neben dem Kick? Dann hier nachstellen. Die hellen Striche unter der Wellenform sind die erkannten Kicks.'),row(el('div',{style:'flex:1 1 110px'},bpm),btn('÷ 2',()=>setB(S.bpm/2)),btn('× 2',()=>setB(S.bpm*2))),row(btn('Früher',sh(-.01),'w'),btn('Später',sh(.01),'w'))];
  },
  clips(){
    return [h2('Deine Clips'),row(btn('Clips laden',()=>$('fClip').click(),'go')),
      S.demo?para('Gerade siehst du Beispielbilder. Sobald du eigene Clips lädst, verschwinden sie.'):para('Alles bleibt auf deinem Gerät, nichts wird hochgeladen.'),
      ...S.clips.map(c=>{const m=M.get(c.id),t=newCanvas(TW,TH);if(m)t.getContext('2d').drawImage(m.thumbs.reduce((a,b)=>b.score>a.score?b:a).cv,0,0);
        const s=el('span',{textContent:c.name},el('small',{textContent:ft(c.dur)+(c.off?' · aus':'')}));
        return el('div',{className:'clip'+(c.off?' off':'')},t,s,btn(c.off?'Nutzen':'Aus',()=>{edit(()=>{c.off=!c.off;cutScenes(false)});panel()}),btn('✕',()=>{edit(()=>{S.clips=S.clips.filter(x=>x.id!==c.id);cutScenes(false)});panel()},'ic',{'aria-label':c.name+' entfernen'}))}),
      h3('Schnitt-Tempo'),picks([[1,'Jeder Schlag'],[2,'Alle 2'],[4,'Alle 4'],[8,'Alle 8'],['mix','Gemischt']],S.cut,v=>edit(()=>{S.cut=v;cutScenes(true)}))];
  },
  szene(){
    const s=S.scenes[sel];if(!s||!live().length)return [h2('Szene'),para('Lade zuerst Clips.')];
    const m=M.get(s.clip),d=s.b-s.a,c=S.clips.find(x=>x.id===s.clip),go=()=>{P.seek(s.a+Math.min(.3,d/2));panel()};
    const shots=el('div',{className:'shots'});
    live().forEach(k=>M.get(k.id).thumbs.forEach(th=>{const cv=newCanvas(TW,TH);cv.getContext('2d').drawImage(th.cv,0,0);const at=clamp(th.t-d/2,0,Math.max(0,M.get(k.id).dur-d-.05));
      shots.append(el('button',{type:'button',className:k.id===s.clip&&Math.abs(at-s.at)<.05?'on':'','aria-label':k.name+' bei '+ft(th.t),onclick:()=>{edit(()=>{s.clip=k.id;s.at=at;s.lock=true});go()}},cv))}));
    const step=n=>()=>{sel=clamp(sel+n,0,S.scenes.length-1);P.seek(S.scenes[sel].a+.001);drawTL();panel()};
    const swap=()=>Object.assign(s,pick(d,S.scenes[sel-1],S.scenes.filter(x=>x!==s).concat({clip:s.clip,at:s.at})));
    return [h2(`Szene ${sel+1} von ${S.scenes.length}`),row(btn('Vorige',step(-1),'w',{disabled:!sel}),btn('Nächste',step(1),'w',{disabled:sel===S.scenes.length-1})),
      row(btn('Andere Stelle',()=>{edit(swap);go()},'go'),btn(s.lock?'Gesperrt':'Behalten',()=>{edit(()=>s.lock=!s.lock);panel()},'',{'aria-pressed':String(!!s.lock)}),
        btn('Nie wieder zeigen',()=>{edit(()=>{const bad=[Math.max(0,s.at-.2),s.at+d+.2];c.ban=(c.ban||[]).concat([bad]);S.scenes.forEach((x,i)=>{if(x.clip===c.id&&x.at<bad[1]&&x.at+(x.b-x.a)>bad[0]){x.lock=false;Object.assign(x,pick(x.b-x.a,S.scenes[i-1],S.scenes.filter(q=>q!==x)))}})});say('Diese Stelle kommt nicht mehr vor.');go()})),
      m.dur>d+.1?slider('Beginn im Clip',0,Math.max(.1,m.dur-d-.05),.04,s.at,ft,v=>{s.at=v;s.lock=true;P.t=s.a+.001}):null,
      h3('Effekt dieser Szene'),picks(FX,s.fx,v=>{edit(()=>s.fx=v);P.t=s.a+.08;P.show()}),h3('Oder selbst aussuchen'),shots];
  },
  text(){
    const ls=S.lines,un=ls.some(l=>l.t==null),out=[h2('Text')];
    const g=el('div',{className:'fonts'},...STYLES.map(st=>{const cv=newCanvas(320,150);document.fonts.load(`40px "${st.f}"`).then(()=>{const c=cv.getContext('2d'),sp=sprite([(st.id==='kasten'?'KASTEN':st.n.toUpperCase())],st.id,150,st.id==='kasten'?0:-1,.6),k=Math.min(300/sp.w,170/sp.h);c.drawImage(sp.cv,160-sp.w*k/2,75-sp.h*k/2,sp.w*k,sp.h*k)});
      return el('button',{type:'button','aria-label':'Schrift '+st.n,'aria-pressed':String(S.style===st.id),onclick:()=>{edit(()=>S.style=st.id);panel()}},cv)}));
    if(TAP.on){const n=ls.find(l=>l.t==null);return [h2('Mittippen'),para('Tippe genau dann, wenn die Zeile gesungen wird. Am Computer geht auch die Leertaste.'),btn(n?n.x:'Fertig',TAP.hit,'',{id:'tap',onclick:null,onpointerdown:e=>{e.preventDefault();TAP.hit()}}),row(btn('Beenden',TAP.end))]}
    if(!ls.length){
      const ta=el('textarea',{id:'lyr',placeholder:'Songtext hier einfügen, eine Zeile pro Einblendung'});
      const use=()=>ta.value.split(/\n+/).map(x=>x.trim()).filter(x=>x&&!/^[\[(].*[\])]$/.test(x));
      out.push(ta,row(btn('Gleichmäßig verteilen',()=>{const l=use();if(!l.length)return say('Füge zuerst den Text ein.');edit(()=>S.lines=spread(l));panel()},'go'),btn('Im Takt mittippen',()=>{const l=use();if(!l.length)return say('Füge zuerst den Text ein.');edit(()=>S.lines=l.map(x=>({t:null,e:null,x})));TAP.start()},'w')),
        ...LYR.box());
    }else{
      out.push(...ls.map((l,i)=>{const x=el('input',{type:'text',id:'l'+i});x.value=l.x;x.setAttribute('aria-label','Zeile '+(i+1));x.oninput=()=>edit(()=>l.x=x.value,'line'+i);x.onfocus=()=>{selL=i;if(l.t!=null&&!P.on)P.seek(l.t-S.start+.15)};
        return el('div',{className:'line'+(i===selL?' on':''),data:{i}},btn(l.t==null?'–':ft(l.t-S.start),()=>l.t!=null&&P.seek(l.t-S.start),'tm',{'aria-label':'Zu dieser Zeile springen'}),x,btn('✕',()=>{edit(()=>ls.splice(i,1));panel()},'ic',{'aria-label':'Zeile löschen'}))}),
        row(btn('Zeile dazu',()=>{edit(()=>{const t=S.start+P.t;ls.push({t,e:Math.min(t+4*beat(),S.start+S.len),x:'NEUE ZEILE'});sortL();selL=ls.findIndex(l=>l.t===t)});panel()}),btn('Neu mittippen',()=>{edit(()=>ls.forEach(l=>{l.t=l.e=null}));TAP.start()}),btn('Alles löschen',()=>{edit(()=>S.lines=[]);panel()})),
        ...BULK.box(),
        un?para('Zeilen ohne Zeit erscheinen nicht im Video. Tippe sie mit „Neu mittippen“ ein.'):para('Unten in der Zeitleiste kannst du jede Zeile verschieben und an den Enden länger ziehen.'));
    }
    out.push(h3('Schrift'),g,h3('Einblenden'),picks([['zeile','Ganze Zeile'],['mit','Wort leuchtet mit'],['wort','Wort für Wort']],S.mode,v=>edit(()=>S.mode=v)),
      slider('Größe',70,260,5,S.size,v=>v+'',v=>S.size=v),slider('Höhe im Bild',15,85,1,S.y,v=>v<40?'oben':v<60?'Mitte':'unten',v=>S.y=v),
      picks([[true,'GROSS'],[false,'Wie getippt']],S.upper,v=>edit(()=>S.upper=v)),picks([[true,'Text an'],[false,'Text aus']],S.showText,v=>edit(()=>S.showText=v)));
    return out;
  },
  look(){
    const f=(k,n)=>slider(n,0,1,.05,S.fx[k],pct,v=>S.fx[k]=v);
    return [h2('Effekte'),h3('Bei jedem Kick'),f('strobe','Strobo'),f('zoom','Zoom-Schlag'),f('rgb','Farbversatz'),f('shake','Wackeln'),
      h3('Farbe'),picks(LOOKS,S.look,v=>edit(()=>S.look=v)),slider('Helligkeit',-1,1,.05,S.bright,v=>(v>0?'+':'')+Math.round(v*100),v=>S.bright=v),
      h3('Szenen-Effekte'),picks([[true,'Automatisch'],[false,'Keine']],S.autoFx,v=>edit(()=>{S.autoFx=v;S.scenes.forEach((s,i)=>s.fx=i?autoFx(S.scenes[i-1].fx):'none')}))];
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
  start(){this.on=true;tab='text';P.stop();P.t=0;panel();$('panel').scrollTop=0;setTimeout(()=>P.play(),500)},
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
const LYR={w:null,msg:'',p:0,
  box(){
    const lang=el('select',{id:'lang','aria-label':'Sprache'},new Option('Deutsch','german'),new Option('Englisch','english'));lang.value=this.lang||'german';lang.onchange=()=>this.lang=lang.value;
    return [h3('Oder automatisch erkennen'),para(`Hört nur die ausgewählte Stelle ab. Die Zeiten passen meist gut, die Wörter musst du oft korrigieren. Beim ersten Mal wird das Sprachmodell geladen (${PHONE?'80':'250'} MB, am besten im WLAN).`),
      this.w?el('div',{className:'pg'},el('div',{id:'lp',style:`width:${this.p*100}%`})):null,this.w?el('p',{id:'lm',textContent:this.msg}):null,
      row(el('div',{style:'flex:1 1 120px'},lang),btn(this.w?'Abbrechen':'Text erkennen',()=>this.w?this.stop():this.go(),'w'))].filter(Boolean)},
  tell(m,p){this.msg=m;this.p=p??this.p;if($('lm')){$('lm').textContent=m;$('lp').style.width=this.p*100+'%'}},
  stop(m){if(this.w)this.w.terminate();this.w=null;if(m)say(m);if(tab==='text')panel()},
  async go(){
    P.stop();const u=URL.createObjectURL(new Blob([LYR_WORKER],{type:'text/javascript'})),s0=S.start,end=S.start+S.len,w=this.w=new Worker(u,{type:'module'});let got=[];
    this.msg='Song wird vorbereitet …';this.p=0;panel();
    w.onerror=()=>this.w===w&&this.stop('Die Erkennung konnte nicht starten. Prüfe deine Internetverbindung.');
    w.onmessage=({data:d})=>{if(this.w!==w)return;
      if(d.err){console.error(d.err);return this.stop('Die Erkennung hat nicht geklappt. Füge den Text selbst ein.')}
      if(d.total)this.tell('Sprachmodell wird geladen: '+Math.round(d.load/1048576)+' MB',d.load/d.total);
      if(d.ready)this.tell('Ich höre mir die Stelle an …',.05);
      if(d.rows){got=got.concat(lyrClean(d.rows));this.tell('Ich höre mir die Stelle an …',d.done)}
      if(d.end){if(got.length)edit(()=>{S.lines=got.map(l=>({t:l.t+s0,e:Math.min(end,Math.max(l.t+.4,l.e)+s0),x:l.x}));sortL()});this.stop(got.length?got.length+' Zeilen erkannt. Die Zeiten passen meist, die Wörter bitte korrigieren.':'Kein Gesang erkannt. Füge den Text selbst ein.')}};
    try{const pcm=await lyrPcm(song,S.start,S.len+1.2);if(this.w===w)w.postMessage({pcm,model:PHONE?'Xenova/whisper-base':'Xenova/whisper-small',language:this.lang||'german'},[pcm.buffer])}catch(e){console.error(e);this.stop('Die Erkennung hat nicht geklappt. Füge den Text selbst ein.')}
  }};

/* ---------- Fertiges Video ---------- */
const dlg=$('dlg');let job=null,outUrl='';
dlg.addEventListener('cancel',e=>{if(job)e.preventDefault()});
dlg.addEventListener('close',()=>{const v=dlg.querySelector('video');if(v)v.pause();if(outUrl){URL.revokeObjectURL(outUrl);outUrl=''}dlg.replaceChildren()});
$('export').onclick=()=>{
  P.stop();LYR.stop();if(busy)return;
  const un=S.lines.some(l=>l.t==null);
  dlg.replaceChildren(h2('Video machen'),para(`${ft(S.len)} Minuten, Hochformat, 30 Bilder pro Sekunde, MP4 mit Ton.`),S.demo?para('Das ist noch das Beispiel. Lade erst deinen Song und deine Clips, wenn es dein eigenes Video werden soll.'):null,un?para('Einige Textzeilen haben noch keine Zeit und fehlen im Video.'):null,
    row(btn('Volle Qualität (1080p)',()=>make(1080),'go'),btn('Schneller (720p)',()=>make(720),'w')),row(btn('Zurück',()=>dlg.close(),'w')));
  [...dlg.childNodes].forEach(n=>n.nodeType===3&&n.remove());dlg.showModal();
};
async function make(size){
  const bar=el('div'),m=el('p',{textContent:'Wird vorbereitet …'}),ctl=new AbortController();job=ctl;busy=true;P.drop();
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
    dlg.replaceChildren(h2('Fertig'),v,para(`${r.w}×${r.h}, ${(r.blob.size/1048576).toFixed(1).replace('.',',')} MB. Hör es dir einmal mit Ton an.${S.fx.strobe>0?' Es enthält Lichtblitze, schreib das beim Posten am besten dazu.':''}`),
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
  dlg.replaceChildren(h2('So geht’s'),li('Song laden: Tempo und Drop werden gesucht, du wählst die Stelle.','Clips laden: Sie werden automatisch im Takt geschnitten.','Gefällt eine Szene nicht, tipp sie unten an und nimm „Andere Stelle“ oder „Nie wieder zeigen“.','Text einfügen, mittippen oder erkennen lassen, Schrift aussuchen.','„Video machen“ und sichern.'),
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
  ui();histBtns();
  let old=null;try{old=JSON.parse(localStorage.getItem('promo-studio')||'null')}catch(_){}
  let ok=false;
  if(old&&!old.demo){
    try{
      const f=await DB.get('song');
      if(f){say('Dein letztes Projekt wird geöffnet …');song=await decodeSong(f);A=await analyse(song);S={...S,...old,fx:{...S.fx,...old.fx}};regrid();
        for(const c of S.clips){try{const b=await DB.get('clip:'+c.id);if(!b)throw 0;await loadClip(b,c.id)}catch(_){c.gone=true}}
        const g=S.clips.filter(c=>c.gone).length;S.clips=S.clips.filter(c=>!c.gone);cutScenes(false);ok=true;
        say(g?`${g} Clips konnten nicht wieder geladen werden. Bitte neu hinzufügen.`:'Dein letztes Projekt ist wieder da.')}
    }catch(e){console.error(e)}
  }
  if(!ok)await demo();
  try{const used=new Set(S.clips.map(c=>'clip:'+c.id));for(const k of await DB.run('readonly',s=>s.getAllKeys()))if(k!=='song'&&!used.has(k))DB.del(k)}catch(_){}
  ui();drawTL();panel();P.t=Math.min(S.len-.1,(S.demo?1.2:0));P.show();
  document.fonts.load(`40px "${styleOf(S.style).f}"`).then(()=>{sprites.clear();P.show()});STYLES.forEach(s=>document.fonts.load(`40px "${s.f}"`));
}
boot();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
