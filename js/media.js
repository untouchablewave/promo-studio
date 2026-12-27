/* Song einlesen, Takt finden, Clips laden, Beispielmaterial */
const PHONE=/iPhone|iPad|Android/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform));
const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
const M=new Map();            // id -> Laufzeitdaten eines Clips (Datei, Vorschaubilder)
const uid=()=>Math.random().toString(36).slice(2,9);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const newCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};

/* ---------- Song ---------- */
async function decodeSong(file){
  return new OAC(2,48000,48000).decodeAudioData(await file.arrayBuffer());
}
// Bassanteil in 10-ms-Schritten, daraus Tempo, Kick-Raster und Drops
async function analyse(buf){
  const SR=8000,oc=new OAC(2,Math.ceil(buf.duration*SR),SR),s=oc.createBufferSource(),mg=oc.createChannelMerger(2),mono=oc.createGain();
  mono.channelCount=1;mono.channelCountMode='explicit';s.buffer=buf;s.connect(mono);
  // links: Bass, rechts: der harte Anschlag des Kicks
  [['lowpass',130],['highpass',150]].forEach(([t,f],i)=>{const q=oc.createBiquadFilter();q.type=t;q.frequency.value=f;q.Q.value=.7;mono.connect(q);q.connect(mg,0,i)});
  mg.connect(oc.destination);s.start();
  const r=await oc.startRendering();
  const rms=(d,H)=>{const n=Math.floor(d.length/H),e=new Float32Array(n);for(let i=0;i<n;i++){let x=0;for(let j=0;j<H;j++){const v=d[i*H+j];x+=v*v}e[i]=Math.sqrt(x/H)}return e};
  const rise=(e,k)=>{const o=new Float32Array(e.length);for(let i=k;i<e.length;i++)o[i]=Math.max(0,e[i]-e[i-k]);return o};
  const env=rms(r.getChannelData(0),80),on=rise(env,2),hit=rise(rms(r.getChannelData(1),40),2);
  // Raster falten: das richtige Tempo sammelt alle Anschläge in einem Fach. st = Schrittweite in Sekunden
  const fold=(on,st,bpm,B)=>{
    const p=60/bpm/st,bins=new Float32Array(B);let sum=0;
    for(let i=0;i<on.length;i++)if(on[i]>0){bins[Math.floor((i%p)/p*B)%B]+=on[i];sum+=on[i]}
    return {bins,sum};
  };
  const score=(on,st,bpm,B)=>{
    const {bins,sum}=fold(on,st,bpm,B);let best=0,bi=0;
    for(let k=0;k<B;k++){const v=bins[k]+.6*(bins[(k+1)%B]+bins[(k+B-1)%B]);if(v>best){best=v;bi=k}}
    return {v:sum?best/sum:0,phase:(bi+.5)/B*60/bpm};
  };
  const seek=(f,a,b,st)=>{let t=-1,x=a;for(let q=a;q<=b;q+=st){const v=f(q);if(v>t){t=v;x=q}}return x};
  const step=Math.max(.01,Math.min(.1,6/buf.duration));
  let bpm=seek(q=>score(on,.01,q,48).v*(1-Math.abs(q-140)/900),90,180,step);
  bpm=seek(q=>score(on,.01,q,48).v+score(hit,.005,q,64).v,bpm-step*2,bpm+step*2,step/10);
  if(Math.abs(bpm-Math.round(bpm))<.06)bpm=Math.round(bpm);
  bpm=Math.round(bpm*100)/100;
  // Bass sagt ungefähr, wo der Kick liegt. Der Anschlag in der Nähe sagt es genau.
  const p=60/bpm,B=Math.round(p/.005),c=score(on,.01,bpm,96).phase,{bins}=fold(hit,.005,bpm,B);
  let phase=c,top=0,mid=0;for(const v of bins)mid+=v/B;
  for(let k=0;k<B;k++){const t=k/B*p,d=Math.abs((t-c+p*1.5)%p-p/2);if(d>.1)continue;const v=(bins[k]+.5*bins[(k+1)%B])*(1-d*2);if(v>top){top=v;if(v>mid*2.5)phase=t}}
  phase%=p;const ear=await listen(buf);
  return {bpm,phase,env,hit,ear,dur:buf.duration,peaks:peaksOf(buf),...grid(env,hit,bpm,phase,buf.duration,ear)};
}
// Stimme und Melodie sowie Snare, Clap und Hi-Hat getrennt hören: Lautstärke und Anschläge in 5-ms-Schritten
async function listen(buf){
  const SR=12000,oc=new OAC(2,Math.ceil(buf.duration*SR),SR),s=oc.createBufferSource(),mg=oc.createChannelMerger(2),mono=oc.createGain();
  mono.channelCount=1;mono.channelCountMode='explicit';s.buffer=buf;s.connect(mono);
  const flt=(x,type,f)=>{const q=oc.createBiquadFilter();q.type=type;q.frequency.value=f;q.Q.value=.7;x.connect(q);return q};
  flt(flt(mono,'highpass',350),'lowpass',2200).connect(mg,0,0);flt(mono,'highpass',2800).connect(mg,0,1);mg.connect(oc.destination);s.start();
  const r=await oc.startRendering(),H=60,o={};
  ['voc','top'].forEach((k,c)=>{const d=r.getChannelData(c),n=Math.floor(d.length/H),e=new Float32Array(n),on=new Float32Array(n);
    for(let i=0;i<n;i++){let x=0;for(let j=0;j<H;j++){const v=d[i*H+j];x+=v*v}e[i]=Math.sqrt(x/H)}
    for(let i=4;i<n;i++)on[i]=Math.max(0,e[i]-(e[i-2]+e[i-3]+e[i-4])/3);o[k]=e;o[k+'On']=on});
  return o;
}
function grid(env,hit,bpm,phase,dur,ear){
  const p=60/bpm,N=Math.max(1,Math.floor((dur-phase)/p)+1),jump=new Float32Array(N),snapHit=new Float32Array(N),bass=new Float32Array(N);
  for(let b=0;b<N;b++){
    const t=phase+b*p,c=t*100;let hi=0,lo=1e9,s=0,n=0;
    for(let i=Math.max(0,Math.floor(c-3));i<c+12&&i<env.length;i++)hi=Math.max(hi,env[i]);
    for(let i=Math.max(0,Math.floor(c-9));i<c+3&&i<env.length;i++)lo=Math.min(lo,env[i]);
    jump[b]=Math.max(0,hi-(lo>1e8?0:lo));
    for(let i=Math.max(0,Math.round(c));i<c+p*100&&i<env.length;i++){s+=env[i];n++}
    bass[b]=n?s/n:0;
    for(let i=Math.max(0,Math.round(t*200)-5);i<t*200+6&&i<hit.length;i++)snapHit[b]=Math.max(snapHit[b],hit[i]);
  }
  const q=(a,k)=>[...a].sort((x,y)=>y-x)[Math.floor(N*k)]||1e-6,rj=q(jump,.15),rh=q(snapHit,.15),rb=q(bass,.3);
  const deep=Array.from(jump,v=>v>rj*.4);
  // Blitz und Zoom: tiefer Kick, oder harter Anschlag, solange Bass läuft
  const kick=deep.map((v,b)=>v&&bass[b]>rb*.25||snapHit[b]>rh*.45&&bass[b]>rb*.6);
  // Drop: ab hier Kicks, die vorher fehlten, oder der Bass kommt nach einem Break zurück
  const cand=[],avg=(a,i,j)=>{let s=0,n=0;for(let k=Math.max(0,i);k<j&&k<N;k++){s+=+a[k];n++}return n?s/n:0};
  for(let b=4;b<N-8;b++){
    const k=deep[b]&&!deep[b-1]?avg(deep,b,b+16)-avg(deep,b-8,b):0;
    const r=bass[b]>rb*.7&&bass[b-1]<rb*.72?(Math.min(1,avg(bass,b,b+8)/rb)-avg(bass,b-3,b)/rb)*1.6:0;
    if(Math.max(k,r)>.4)cand.push({b,s:Math.max(k,r)+.01*(b/N)});
  }
  cand.sort((x,y)=>y.s-x.s);
  const drops=[];
  for(const c of cand)if(drops.every(d=>Math.abs(d-c.b)>=16)&&drops.length<4)drops.push(c.b);
  drops.sort((a,b)=>a-b);
  const more=ear?structure(ear,hit,jump,snapHit,bass,{rj,rh,rb,N,p,phase,drops,kick}):{};
  return {kick,drops,bar:(drops[0]||0)%4,...more};
}
/* Aufbau des Songs: acc = Betonung je Sechzehntel, pw = Wucht des Kicks, en = Energie je Schlag (0 bis 1),
   nov = wie stark sich der Song hier ändert, ref = Schlag, auf dem die Achttakter beginnen */
function structure(ear,hit,jump,snapHit,bass,{rj,rh,rb,N,p,phase,drops,kick}){
  const at=(a,t,l,r)=>{let m=0;for(let i=Math.max(0,Math.round((t-l)*200)),e=Math.min(a.length,(t+r)*200);i<e;i++)m=Math.max(m,a[i]);return m};
  const mean=(a,t,d)=>{let s=0,n=0;for(let i=Math.max(0,Math.round(t*200)),e=Math.min(a.length,(t+d)*200);i<e;i++){s+=a[i];n++}return n?s/n:0};
  const top=(a,k)=>Float32Array.from(a).sort()[Math.floor(a.length*k)]||1e-6;
  const raw=[hit,ear.topOn,ear.vocOn].map(a=>Float32Array.from({length:N*4},(_,i)=>at(a,phase+i*p/4,.02,.035))),W=[.8,1,.8],acc=new Float32Array(N*4);
  raw.forEach((a,k)=>{const r=top(a,.93);for(let i=0;i<acc.length;i++)acc[i]+=W[k]*Math.min(1.4,a[i]/r)/2.6});
  const pw=Array.from(jump,(v,b)=>clamp((.6*Math.min(1,v/rj)+.4*Math.min(1,snapHit[b]/rh)-.25)/.65,0,1));
  const v=Array.from({length:N},(_,b)=>mean(ear.voc,phase+b*p,p)),h=Array.from({length:N},(_,b)=>mean(ear.top,phase+b*p,p)),rv=top(v,.9),rt=top(h,.9);
  const F=[bass.map(x=>Math.min(1.2,x/rb)),v.map(x=>Math.min(1.2,x/rv)),h.map(x=>Math.min(1.2,x/rt)),pw];
  const raw1=Array.from({length:N},(_,b)=>.3*F[0][b]+.15*F[1][b]+.25*F[2][b]+.3*F[3][b]),hi=top(raw1,.92),lo=top(raw1,.05),win=(a,i,j)=>{let s=0,n=0;for(let k=Math.max(0,i);k<Math.min(N,j);k++){s+=a[k];n++}return n?s/n:0};
  const en=raw1.map((_,b)=>clamp((win(raw1,b-1,b+3)-Math.min(lo,hi*.45))/Math.max(.08,hi-Math.min(lo,hi*.45)),0,1));
  const nov=raw1.map((_,b)=>{let s=0;for(const f of F)s+=Math.abs(win(f,b,b+8)-win(f,b-8,b));return b<2||b>N-3?0:s});
  let ref=drops[0];if(ref==null){let best=-1;for(let o=0;o<16;o++){let s=0;for(let b=o;b<N;b+=16)s+=nov[b]+.3*(acc[b*4]||0);s/=Math.ceil((N-o)/16);if(s>best){best=s;ref=o}}}
  return {acc,pw,en,nov,ref,bar:ref%4};
}
function peaksOf(buf){
  const d=buf.getChannelData(0),R=50,H=Math.floor(buf.sampleRate/R),out=new Float32Array(Math.ceil(d.length/H));
  for(let i=0;i<out.length;i++){let m=0;for(let j=i*H,e=Math.min(d.length,j+H);j<e;j+=4)m=Math.max(m,Math.abs(d[j]));out[i]=m}
  return out;
}
// Ausschnitt mit Lautstärke, Ausblenden und Begrenzer. Vorschau und Video nutzen denselben Ton.
function mixdown(buf,start,len,gainDb,fade){
  const SR=buf.sampleRate,n=Math.round(len*SR),o=Math.round(start*SR),g=10**(gainDb/20),CE=.89;
  const src=[0,1].map(c=>buf.getChannelData(Math.min(c,buf.numberOfChannels-1)));
  const out=new AudioBuffer({length:n,numberOfChannels:2,sampleRate:SR}),L=out.getChannelData(0),R=out.getChannelData(1);
  const LA=Math.round(SR*.004),rel=Math.exp(-1/(SR*.09)),fi=Math.round(SR*.008),fo=Math.max(1,Math.round(SR*Math.max(fade,.02)));
  for(let i=0;i<n;i++){const k=o+i;const f=Math.min(1,i/fi,(n-i)/fo);L[i]=(src[0][k]||0)*g*f;R[i]=(src[1][k]||0)*g*f}
  // nötige Absenkung je Sample, 4 ms im Voraus gehalten und geglättet
  const need=new Float32Array(n);let any=false;
  for(let i=0;i<n;i++){const p=Math.max(Math.abs(L[i]),Math.abs(R[i]));need[i]=p>CE?CE/p:1;if(p>CE)any=true}
  if(any){
    const min=new Float32Array(n),q=new Int32Array(n);let h=0,t=0;
    for(let i=n-1;i>=0;i--){while(t>h&&need[q[t-1]]>=need[i])t--;q[t++]=i;while(q[h]>i+LA)h++;min[i]=need[q[h]]}
    let e=1;for(let i=0;i<n;i++){e=min[i]<e?min[i]:min[i]+(e-min[i])*rel;min[i]=e}
    let s=0;const W=LA;
    for(let i=0;i<n;i++){s+=min[i]-(i>=W?min[i-W]:0);const a=i<W?s/(i+1):s/W,k=Math.min(a,need[i]);L[i]*=k;R[i]*=k}
  }
  return out;
}

/* ---------- Clips ---------- */
const stash=()=>document.getElementById('stash');
function mkVideo(url){
  const v=document.createElement('video');
  v.muted=true;v.defaultMuted=true;v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('muted','');v.preload='auto';
  if(url)v.src=url;stash().append(v);return v;
}
const once=(v,ok,ms=8000)=>new Promise((res,rej)=>{
  const t=setTimeout(()=>done(rej,new Error('timeout')),ms);
  const a=()=>done(res),b=()=>done(rej,new Error('format'));
  function done(f,x){clearTimeout(t);v.removeEventListener(ok,a);v.removeEventListener('error',b);f(x)}
  v.addEventListener(ok,a);v.addEventListener('error',b);
});
async function seekTo(v,t){
  if(Math.abs(v.currentTime-t)<.004&&v.readyState>=2&&!v.seeking)return;
  const p=once(v,'seeked',5000);v.currentTime=t;await p;
}
const TW=90,TH=160;
function cover(c,img,iw,ih,W,H,z=1,dx=0,dy=0){
  const s=Math.max(W/iw,H/ih)*z,w=iw*s,h=ih*s;
  c.drawImage(img,(W-w)/2+dx,(H-h)/2+dy,w,h);
}
async function loadClip(file,id,neu){
  const url=URL.createObjectURL(file);let v=null,q=null;
  try{
    let look=await DB.get('look:'+id).catch(()=>null),klein=await DB.get('klein:'+id).catch(()=>null),th=[],dur=0;if(look&&!(look.length&&'vx' in look[look.length-1]))look=null; // ältere Fassung ohne Schwenk
    const zahl=()=>clamp(Math.round(dur/1.5),4,PHONE?8:12),leer=(c=newCanvas(TW,TH))=>[c,c.getContext('2d')];
    // Direkt über den Decoder: schneller als ein Videofenster, und die kleine Fassung für die Vorschau entsteht gleich mit
    q=await FILM.quelle({file:klein||file});
    if(q)try{
      dur=await q.tr.computeDuration()-q.t0;if(!(dur>.1))throw new Error('Länge');const n=zahl();
      if(!klein&&neu&&dur<=60){const w=await FILM.durch(file,{dur,n});if(w){klein=w.klein;if(klein)DB.set('klein:'+id,klein).catch(()=>{});if(w.look){look=w.look;th=w.th;DB.set('look:'+id,look).catch(()=>{})}}}
      if(!th.length)for await(const x of q.sink.samplesAtTimestamps(Array.from({length:n},(_,i)=>q.t0+dur*(i+.5)/n)))if(x){const [c,g]=leer(),w=x.displayWidth,h=x.displayHeight,z=Math.max(TW/w,TH/h);x.draw(g,(TW-w*z)/2,(TH-h*z)/2,w*z,h*z);th.push({t:dur*(th.length+.5)/n,cv:c});x.close()}
    }catch(e){console.warn('Clip über Videofenster:',e&&e.message||e);dur=0;th=[]}
    if(!dur){
      v=mkVideo(url);v.load();
      if(v.readyState<1)await once(v,'loadedmetadata',15000);
      if(!v.videoWidth)throw new Error('format');
      dur=v.duration;if(!isFinite(dur)){v.currentTime=1e7;await once(v,'seeked');dur=v.duration}
    }
    const n=zahl();if(!look){const w=await watch(url,dur,n);if(w){look=w.look;th=w.th;DB.set('look:'+id,look).catch(()=>{})}}
    if(!th.length)for(let i=0;i<n;i++){const t=dur*(i+.5)/n,[c,g]=leer();await seekTo(v,t);cover(g,v,v.videoWidth,v.videoHeight,TW,TH);th.push({t,cv:c})}
    rate(th);
    const m={url,file,dur,thumbs:th,look,klein};M.set(id,m);
    return m;
  }catch(e){URL.revokeObjectURL(url);throw e}
  finally{if(v){v.removeAttribute('src');v.load();v.remove()}if(q)try{q.input.dispose()}catch(_){}}
}
// Bewertet Stellen: Licht und Kontrast zählen, schwarze, neblige oder ausgebrannte Bilder nicht
function rate(th){for(const x of th)x.score=gradeOf(x.cv.getContext('2d').getImageData(0,0,TW,TH).data,x)}
function gradeOf(d,x){
  let s=0,q=0,n=0,hot=0,black=0;
  for(let i=0;i<d.length;i+=16){const l=(d[i]*.3+d[i+1]*.59+d[i+2]*.11)/255;s+=l;q+=l*l;n++;if(l>.9)hot++;if(l<.04)black++}
  const m=s/n,sd=Math.sqrt(Math.max(0,q/n-m*m));if(x)x.m=m;
  return clamp((.35+sd*3)*(1-clamp((hot/n-.1)*2.6,0,.97))*(1-clamp((black/n-.55)*2.2,0,.97)),.02,1.3);
}
const thumbAt=(m,t)=>m.thumbs.reduce((a,b)=>Math.abs(b.t-t)<Math.abs(a.t-t)?b:a);

/* ---------- Beispielmaterial, damit man sofort etwas sieht ---------- */
function demoSong(){
  const SR=48000,bpm=148,p=60/bpm,beats=72,len=beats*p,b=new AudioBuffer({length:Math.round(len*SR),numberOfChannels:2,sampleRate:SR});
  const L=b.getChannelData(0),R=b.getChannelData(1),drop=16,notes=[55,55,65.4,49];
  let ns=1;const noise=()=>{ns=(ns*16807)%2147483647;return ns/1073741823-1};
  for(let i=0;i<L.length;i++){
    const t=i/SR,bt=t/p,k=Math.floor(bt),x=(bt-k)*p,on=k>=drop,st=(bt*4)%1,f=notes[Math.floor(bt/8)%4];
    let v=0;
    if(on){v+=Math.tanh(2.6*Math.sin(2*Math.PI*(46*x+7*(1-Math.exp(-x*34))))*Math.exp(-x*9))*.62;
      v+=Math.sin(2*Math.PI*f*t)*.22*(1-Math.exp(-x*9))}
    const h=((bt+.5)%1)*p;v+=noise()*Math.exp(-h*42)*(on?.13:.05);
    const a=[1,1.5,2,1.2][Math.floor(bt*4)%4]*f*4;
    const s=((a*t)%1-.5)*Math.exp(-st*p*9)*(on?.12:.17*Math.min(1,bt/14));
    L[i]=v+s;R[i]=v+s*.7;
  }
  return b;
}
const DEMO=[['Laser',0],['Platte',1],['Crowd',2],['LED-Wand',3],['Pads',4]];
function demoFlach(k,c,t,W,H){
  c.save();c.scale(W/108,H/192);
  const bg=c.createLinearGradient(0,0,0,192);bg.addColorStop(0,['#120a26','#0a1a2e','#25103a','#0b0b18','#101624'][k]);bg.addColorStop(1,['#38206a','#1f5b7c','#7a3a86','#24204f','#2b3f5c'][k]);
  c.fillStyle=bg;c.fillRect(0,0,108,192);
  const man=(x,y,s,arm)=>{c.beginPath();c.arc(x,y,5.4*s,0,7);c.fill();c.beginPath();c.moveTo(x-10*s,y+40*s);c.quadraticCurveTo(x-11*s,y+7*s,x,y+6*s);c.quadraticCurveTo(x+11*s,y+7*s,x+10*s,y+40*s);c.fill();
    c.lineWidth=4*s;c.lineCap='round';c.strokeStyle=c.fillStyle;c.beginPath();c.moveTo(x+8*s,y+11*s);c.lineTo(x+15*s,y+(2-arm*6)*s);c.lineTo(x+13*s,y-(4+arm*12)*s);c.stroke()};
  if(k===0){c.globalCompositeOperation='lighter';for(let i=0;i<9;i++){const a=Math.PI/2+(i-4)*.2+Math.sin(t*1.7+i)*.12;c.fillStyle=i%2?'rgba(120,210,255,.34)':'rgba(214,120,255,.34)';c.beginPath();c.moveTo(54,28);c.lineTo(54+Math.cos(a)*230,28+Math.sin(a)*230);c.lineTo(54+Math.cos(a+.035)*230,28+Math.sin(a+.035)*230);c.fill()}
    c.globalCompositeOperation='source-over';c.fillStyle='#08050f';for(let i=0;i<7;i++)man(4+i*17,160+Math.sin(t*9+i*2)*3,1.1,i%3===0?1:0)}
  if(k===1){for(let i=0;i<6;i++){c.fillStyle=`rgba(160,230,255,${.12+.12*Math.sin(t*6+i)})`;c.fillRect(8+i*16,20,9,80)}c.fillStyle='#050a10';man(38,82+Math.sin(t*9)*2,1.5,.5+.5*Math.sin(t*5));man(72,84-Math.sin(t*9)*2,1.4,.5-.5*Math.sin(t*5));c.fillRect(6,122,96,70);c.fillStyle='#9fe3ff';for(let i=0;i<8;i++)c.fillRect(14+i*10.5,128,6,2+3*Math.abs(Math.sin(t*7+i)))}
  if(k===2){c.fillStyle='rgba(255,220,255,.25)';c.beginPath();c.arc(54,54,34+3*Math.sin(t*9),0,7);c.fill();for(let r=0;r<4;r++){c.fillStyle=['#4a2360','#341747','#200c2e','#0d0414'][r];for(let i=0;i<6;i++)man((i*22+r*11+4)%118,96+r*22+Math.sin(t*9+i+r)*4,1+r*.2,(i+r)%2)}}
  if(k===3){for(let y=0;y<16;y++)for(let x=0;x<9;x++){const v=Math.sin(x*.8+t*4)*Math.cos(y*.6-t*3);c.fillStyle=v>.2?`rgba(196,140,255,${v})`:v<-.3?`rgba(140,225,255,${-v})`:'#17152c';c.fillRect(3+x*11.6,6+y*11.4,9,9)}c.fillStyle='#050409';man(54,120+Math.sin(t*9)*3,2.1,1)}
  if(k===4){c.fillStyle='#0b1018';c.fillRect(10,16,88,164);for(let i=0;i<4;i++)for(let j=0;j<4;j++){const x=22+i*21,y=34+j*22;c.fillStyle='#223048';c.beginPath();c.arc(x,y,7,0,7);c.fill();const a=t*1.6+i+j*2;c.strokeStyle='#d9f3ff';c.lineWidth=1.8;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*6,y+Math.sin(a)*6);c.stroke()}for(let i=0;i<4;i++){c.fillStyle='#1b2539';c.fillRect(20+i*21,124,4,46);c.fillStyle=i%2?'#c79bff':'#a5e6ff';c.fillRect(16+i*21,136+14*Math.sin(t*2+i),12,7)}}
  c.restore();
}
function demoClip(k,id){
  const th=[];for(let i=0;i<8;i++){const c=newCanvas(TW,TH);demoDraw(k,c.getContext('2d'),i+.5,TW,TH);th.push({t:i+.5,cv:c})}
  rate(th);const m={demo:k,dur:8,thumbs:th};M.set(id,m);return m;
}

/* ---------- Projekt im Browser merken ---------- */
const DB={
  open(){return this.p||(this.p=new Promise((r,j)=>{const q=indexedDB.open('promo-studio',1);q.onupgradeneeded=()=>q.result.createObjectStore('f');q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)}))},
  async run(mode,fn){const d=await this.open();return new Promise((r,j)=>{const x=d.transaction('f',mode),q=fn(x.objectStore('f'));x.oncomplete=()=>r(q&&q.result);x.onerror=x.onabort=()=>j(x.error)})},
  get(k){return this.run('readonly',s=>s.get(k))},set(k,v){return this.run('readwrite',s=>s.put(v,k))},
  del(k){return this.run('readwrite',s=>s.delete(k))},clear(){return this.run('readwrite',s=>s.clear())}
};
