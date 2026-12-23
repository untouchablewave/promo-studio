/* Bild zeichnen: Vorschau und fertiges Video laufen durch dieselbe Funktion */
const W=1080,H=1920;
const FX=[['none','Ohne'],['push','Zoom rein'],['pull','Zoom raus'],['glitch','Glitch'],['mirror','Spiegel'],['triple','Dreifach'],['whip','Wischer'],['mono','Schwarz-Weiß']];
const LOOKS=[['orig','Original'],['dark','Dunkel'],['lila','Lila'],['ice','Eisblau'],['warm','Warm'],['bw','Schwarz-Weiß']];
const STYLES=[
  {id:'eis',n:'Eis',f:'Bowlby One',lh:1.2},
  {id:'glas',n:'Glas',f:'Archivo Black',lh:1.12},
  {id:'kasten',n:'Kasten',f:'Anton',lh:1.34},
  {id:'block',n:'Block',f:'Anton',lh:1.2},
  {id:'sticker',n:'Sticker',f:'Bowlby One',lh:1.26},
  {id:'chrom',n:'Chrom',f:'Archivo Black',lh:1.14},
  {id:'lila',n:'Lila Licht',f:'Audiowide',lh:1.16},
  {id:'marker',n:'Marker',f:'Permanent Marker',lh:1.1},
  {id:'kontur',n:'Kontur',f:'Archivo Black',lh:1.12},
  {id:'acid',n:'Acid',f:'Rubik Mono One',lh:1.18}
];
const styleOf=id=>STYLES.find(s=>s.id===id)||STYLES[0];
const grad=(c,y0,y1,st)=>{const g=c.createLinearGradient(0,y0,0,y1);st.forEach(([p,k])=>g.addColorStop(p,k));return g};
const rnd=(a,b=0)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)};
const shadow=(c,k,b,y=0)=>{c.shadowColor=k;c.shadowBlur=b;c.shadowOffsetY=y};
const noShadow=c=>shadow(c,'transparent',0);

// malt ein Wort, linke Kante x, Grundlinie y, Schriftgröße s
const PAINT={
  eis(c,w,x,y,s,wd,hot){
    c.lineWidth=s*.24;c.strokeStyle='#06223f';shadow(c,'rgba(120,215,255,.75)',s*.28);c.strokeText(w,x,y);noShadow(c);
    c.lineWidth=s*.1;c.strokeStyle='#8fd8ff';c.strokeText(w,x,y);
    const l=newCanvas(Math.ceil(wd+s),Math.ceil(s*1.9)),q=l.getContext('2d'),ox=s*.5,oy=s*1.25;
    q.font=c.font;q.fillStyle=hot?grad(q,oy-s*.8,oy,[[0,'#ffffff'],[1,'#d6f3ff']]):grad(q,oy-s*.8,oy,[[0,'#ffffff'],[.42,'#d9f4ff'],[.56,'#6fc4f2'],[1,'#e9fbff']]);
    q.fillText(w,ox,oy);q.globalCompositeOperation='source-atop';
    q.strokeStyle='rgba(255,255,255,.85)';q.lineWidth=Math.max(1,s*.014);
    for(let i=0;i<wd/s*9;i++){let a=ox+rnd(i,wd)*wd,b=oy-rnd(i,3)*s*.8;q.beginPath();q.moveTo(a,b);for(let k=0;k<3;k++){a+=(rnd(i,k+9)-.5)*s*.34;b+=(rnd(i,k+19)-.3)*s*.26;q.lineTo(a,b)}q.stroke()}
    q.fillStyle='rgba(20,110,180,.2)';for(let i=0;i<wd/s*5;i++){const a=ox+rnd(i,51)*wd,b=oy-rnd(i,52)*s*.7;q.beginPath();q.moveTo(a,b);q.lineTo(a+s*.2*rnd(i,53),b+s*.16);q.lineTo(a-s*.14,b+s*.2*rnd(i,54));q.fill()}
    c.drawImage(l,x-ox,y-oy);
    // Eiszapfen
    c.fillStyle=grad(c,y-s*.02,y+s*.3,[[0,'#f3fcff'],[1,'rgba(130,212,255,.55)']]);
    const n=Math.max(2,Math.round(wd/s*3.2));
    for(let i=0;i<n;i++){const a=x+wd*(i+.25+rnd(i,wd)*.5)/n,b=s*(.05+rnd(i,7)*.2),r=s*.035;if(q.getImageData(Math.round(a-x+ox),Math.round(oy-s*.03),1,1).data[3]<128)continue;c.beginPath();c.moveTo(a-r,y-s*.01);c.quadraticCurveTo(a-r*.3,y+b*.5,a,y+b);c.quadraticCurveTo(a+r*.3,y+b*.5,a+r,y-s*.01);c.fill()}
  },
  glas(c,w,x,y,s,wd,hot){
    shadow(c,'rgba(0,0,0,.65)',s*.2,s*.05);c.lineWidth=s*.05;c.strokeStyle='rgba(255,255,255,.9)';c.strokeText(w,x,y);noShadow(c);
    c.fillStyle=grad(c,y-s*.75,y,hot?[[0,'#ffffff'],[1,'#e8f6ff']]:[[0,'rgba(255,255,255,.92)'],[.45,'rgba(225,240,255,.55)'],[.5,'rgba(190,215,240,.35)'],[1,'rgba(255,255,255,.8)']]);c.fillText(w,x,y);
  },
  kasten(c,w,x,y,s,wd,hot){
    if(hot){c.fillStyle='#fff';shadow(c,'rgba(0,0,0,.5)',s*.15,s*.04);c.beginPath();const a=x-s*.13,b=y-s*.99,r=s*.09,ww=wd+s*.26,h=s*1.13;c.moveTo(a+r,b);c.arcTo(a+ww,b,a+ww,b+h,r);c.arcTo(a+ww,b+h,a,b+h,r);c.arcTo(a,b+h,a,b,r);c.arcTo(a,b,a+ww,b,r);c.fill();noShadow(c);c.fillStyle='#0b0910';c.fillText(w,x,y)}
    else PAINT.block(c,w,x,y,s);
  },
  block(c,w,x,y,s,wd,hot){
    shadow(c,'rgba(0,0,0,.7)',s*.12,s*.06);c.lineWidth=s*.17;c.strokeStyle='#050407';c.strokeText(w,x,y);noShadow(c);c.fillStyle=hot?'#cfa8ff':'#fff';c.fillText(w,x,y);
  },
  sticker(c,w,x,y,s,wd,hot){
    shadow(c,'rgba(0,0,0,.55)',s*.1,s*.07);c.lineWidth=s*.34;c.strokeStyle='#fff';c.strokeText(w,x,y);noShadow(c);
    c.lineWidth=s*.12;c.strokeStyle='#1d1030';c.strokeText(w,x,y);c.fillStyle=hot?'#ffe45c':'#b98cff';c.fillText(w,x,y);
  },
  chrom(c,w,x,y,s,wd,hot){
    shadow(c,'rgba(0,0,0,.7)',s*.14,s*.05);c.lineWidth=s*.12;c.strokeStyle='#12151c';c.strokeText(w,x,y);noShadow(c);
    c.fillStyle=grad(c,y-s*.74,y,[[0,'#f7fbff'],[.3,'#aebccd'],[.5,'#2f3a49'],[.53,'#f4f8fd'],[.75,'#c9d5e2'],[1,'#6d7c90']]);c.fillText(w,x,y);
    c.lineWidth=s*.016;c.strokeStyle=hot?'#cfa8ff':'#fff';c.strokeText(w,x,y);
  },
  lila(c,w,x,y,s,wd,hot){
    c.lineWidth=s*.13;c.strokeStyle='rgba(20,4,40,.75)';c.strokeText(w,x,y);
    c.fillStyle=hot?'#fff':'#f1e4ff';for(const b of[.55,.25]){shadow(c,'#a24dff',s*b);c.fillText(w,x,y)}noShadow(c);c.fillText(w,x,y);
  },
  marker(c,w,x,y,s,wd,hot){
    shadow(c,'rgba(0,0,0,.8)',s*.14,s*.04);c.lineWidth=s*.1;c.strokeStyle='#0a0810';c.strokeText(w,x,y);noShadow(c);c.fillStyle=hot?'#bfe9ff':'#fff';c.fillText(w,x,y);
  },
  kontur(c,w,x,y,s,wd,hot){
    c.lineWidth=s*.075;c.strokeStyle='#050407';shadow(c,'rgba(0,0,0,.6)',s*.12);c.strokeText(w,x,y);noShadow(c);
    if(hot){c.fillStyle='#fff';c.fillText(w,x,y)}c.lineWidth=s*.035;c.strokeStyle='#fff';c.strokeText(w,x,y);
  },
  acid(c,w,x,y,s,wd,hot){
    c.lineWidth=s*.18;c.strokeStyle='#0c0f05';c.strokeText(w,x,y+s*.05);c.strokeText(w,x,y);c.fillStyle=hot?'#fff':'#d8ff3e';c.fillText(w,x,y);
  }
};
const sprites=new Map();
// Fertiges Schriftbild (Zeilen automatisch umbrochen), wird zwischengespeichert
function sprite(words,sid,size,hot,k){
  const key=[words.join(' '),sid,size,hot,k].join('|');let o=sprites.get(key);
  if(o){sprites.delete(key);sprites.set(key,o);return o}
  const st=styleOf(sid),m=newCanvas(8,8).getContext('2d');let s=size;
  const max=930,font=()=>`400 ${s}px "${st.f}",Impact,sans-serif`;m.font=font();
  const wide=Math.max(...words.map(w=>m.measureText(w).width));
  if(wide>max){s=Math.floor(s*max/wide);m.font=font()}
  const sp=s*(sid==='kasten'?.34:.3),lines=[];let cur=[],cw=0;
  words.forEach((w,i)=>{const x=m.measureText(w).width;if(cur.length&&cw+sp+x>max){lines.push({w:cur,l:cw});cur=[];cw=0}cur.push({w,i,x,o:cw+(cur.length?sp:0)});cw+=(cur.length>1?sp:0)+x});
  if(cur.length)lines.push({w:cur,l:cw});
  const pad=s*.62,lh=s*st.lh,ww=Math.max(...lines.map(l=>l.l))+pad*2;
  // Umlaute in der unteren Zeile brauchen Luft nach oben
  let yy=0;lines.forEach((l,r)=>{if(r)yy+=lh+(l.w.some(q=>/[ÄÖÜÅÉÈÊÁÀÂÍÓÔÚÛ]/.test(q.w))?s*.2:0);l.y=yy});
  const hh=yy+s+pad*2;
  const cv=newCanvas(Math.ceil(ww*k),Math.ceil(hh*k)),c=cv.getContext('2d');
  c.scale(k,k);c.font=font();c.lineJoin='round';c.lineCap='round';c.textBaseline='alphabetic';
  for(const pass of[false,true])lines.forEach(l=>{for(const q of l.w)if((q.i===hot)===pass)PAINT[sid](c,q.w,(ww-l.l)/2+q.o,pad+s*.88+l.y,s,q.x,pass)});
  o={cv,w:ww,h:hh};sprites.set(key,o);
  if(sprites.size>90)sprites.delete(sprites.keys().next().value);
  return o;
}
const wordsOf=x=>x.toLocaleUpperCase('de').split(/\s+/).filter(Boolean);
// Lange Wörter bekommen mehr Zeit, grob nach Silben
function wordTimes(words,dur){
  const g=words.map(w=>.5+(w.match(/[AEIOUYÄÖÜ]+/g)||[1]).length),s=g.reduce((a,b)=>a+b,0),d=Math.min(dur*.95,s*.55);
  let t=0;return g.map(x=>{const r=t;t+=d*x/s;return r});
}
function drawText(c,S,ts,k){
  const l=S.lines.find(l=>l.t!=null&&ts>=l.t&&ts<l.e&&l.x.trim());if(!l)return;
  const ws=S.upper?wordsOf(l.x):l.x.split(/\s+/).filter(Boolean),t=ts-l.t,wt=wordTimes(ws,l.e-l.t);
  let i=0;while(i<ws.length-1&&t>=wt[i+1])i++;
  let sp,age=t;
  if(S.mode==='wort'){sp=sprite([ws[i]],S.style,Math.round(S.size*1.25),S.style==='kasten'?0:-1,k);age=t-wt[i]}
  else sp=sprite(ws,S.style,S.size,S.mode==='mit'?i:-1,k);
  const e=clamp(age/.13,0,1),pop=1+.22*(1-e)**2-(S.mode==='wort'?0:.02*Math.sin(clamp(age/.3,0,1)*Math.PI)),out=clamp((l.e-ts)/.08,0,1);
  c.save();c.globalAlpha=Math.min(1,.25+e)*out;
  c.translate(W/2,H*S.y/100);if(S.style==='sticker')c.rotate(-.045);c.scale(pop,pop);
  c.drawImage(sp.cv,-sp.w/2,-sp.h/2,sp.w,sp.h);c.restore();
}

function makeStage(cv){
  const w=cv.width,h=cv.height,raw=newCanvas(w,h),a=newCanvas(w,h),b=newCanvas(w,h),tint=newCanvas(w,h);
  return {cv,w,h,k:w/W,c:cv.getContext('2d',{alpha:false}),raw,rc:raw.getContext('2d',{alpha:false}),a,ac:a.getContext('2d',{alpha:false}),tint,tc:tint.getContext('2d',{alpha:false})};
}
const wash=(c,op,col,al,w,h)=>{c.save();c.globalCompositeOperation=op;c.globalAlpha=al;c.fillStyle=col;c.fillRect(0,0,w,h);c.restore()};
function look(c,id,w,h){
  if(id==='dark'){wash(c,'multiply','#8d86a0',1,w,h)}
  if(id==='lila'){wash(c,'multiply','#c9b2ea',1,w,h);wash(c,'soft-light','#9a35ff',.6,w,h);wash(c,'screen','#2a0a52',.55,w,h)}
  if(id==='ice'){wash(c,'multiply','#b9d3ea',1,w,h);wash(c,'soft-light','#1f9dff',.6,w,h)}
  if(id==='warm'){wash(c,'multiply','#f2d3b8',1,w,h);wash(c,'soft-light','#ff8a2a',.5,w,h)}
  if(id==='bw'){wash(c,'saturation','#808080',1,w,h);wash(c,'soft-light','#000',.25,w,h)}
}
// img: {src,w,h} oder null (dann bleibt das letzte Bild stehen)
function drawFrame(g,S,A,sc,t,img){
  const {w,h,k}=g,p=60/S.bpm,ts=t+S.start,bp=(ts-S.phase)/p,bi=Math.floor(bp+.001),ph=Math.max(0,bp-bi);
  const kick=A&&A.kick[bi]?1:0,pulse=kick*Math.exp(-ph*5.5),fx=S.fx;
  if(img)cover(g.rc,img.src,img.w,img.h,w,h);
  const u=sc?clamp((t-sc.a)/(sc.b-sc.a),0,1):0,age=sc?t-sc.a:1,f=sc?sc.fx:'none';
  let z=1+.13*fx.zoom*pulse,dx=0,dy=0;
  if(f==='push')z*=1.02+.28*u;if(f==='pull')z*=1.3-.28*u;
  if(f==='whip'&&age<.2)dy=h*.55*(1-age/.2)**3;
  if(fx.shake>0&&pulse>.05){const q=Math.floor(t*30);z*=1+.03*fx.shake;dx+=(rnd(q)-.5)*w*.045*fx.shake*pulse;dy+=(rnd(q,5)-.5)*h*.028*fx.shake*pulse}
  const a=g.ac;a.globalAlpha=1;a.fillStyle='#000';a.fillRect(0,0,w,h);
  if(f==='triple'){for(let i=0;i<3;i++){a.save();a.beginPath();a.rect(0,h/3*i,w,h/3);a.clip();a.translate(0,h/3*(i-1));cover(a,g.raw,w,h,w,h,z*(i===1?1:1.08),dx*(i-1||1),0);a.restore()}a.fillStyle='#000';a.fillRect(0,h/3-3*k,w,6*k);a.fillRect(0,h*2/3-3*k,w,6*k)}
  else if(f==='mirror'){a.save();a.beginPath();a.rect(0,0,w/2,h);a.clip();cover(a,g.raw,w,h,w,h,z,dx-w*.12,dy);a.restore();a.save();a.translate(w,0);a.scale(-1,1);a.beginPath();a.rect(0,0,w/2,h);a.clip();cover(a,g.raw,w,h,w,h,z,dx-w*.12,dy);a.restore()}
  else{
    cover(a,g.raw,w,h,w,h,z,dx,dy);
    if(dy&&f==='whip'){cover(a,g.raw,w,h,w,h,z,dx,dy-h*z);a.globalAlpha=.35;for(const o of[.05,.1])cover(a,g.raw,w,h,w,h,z,dx,dy+h*o);a.globalAlpha=1}
  }
  look(a,f==='mono'?'bw':S.look,w,h);
  if(S.bright!==0)wash(a,S.bright>0?'soft-light':'multiply',S.bright>0?'#fff':'#000',Math.abs(S.bright)*(S.bright>0?.8:.6),w,h);
  const c=g.c;c.globalAlpha=1;c.globalCompositeOperation='source-over';
  const gl=f==='glitch'&&age<.3?1-age/.3:0,rgb=Math.max(fx.rgb*pulse,gl);
  if(rgb>.04){
    // Farbkanäle versetzen: Rot nach links, Blau/Grün nach rechts
    const o=w*.022*rgb;g.tc.globalCompositeOperation='source-over';g.tc.drawImage(g.a,0,0);wash(g.tc,'multiply','#f00',1,w,h);
    wash(a,'multiply','#0ff',1,w,h);c.fillStyle='#000';c.fillRect(0,0,w,h);c.drawImage(g.a,o,0);c.globalCompositeOperation='lighter';c.drawImage(g.tint,-o,0);c.globalCompositeOperation='source-over';
    if(gl){const q=Math.floor(t*20);for(let i=0;i<7;i++){const y=rnd(q,i)*h,hh=h*(.015+.06*rnd(q,i+20)),x=(rnd(q,i+40)-.5)*w*.35*gl;c.drawImage(g.a,0,y,w,hh,x,y,w,hh)}}
  }else c.drawImage(g.a,0,0);
  if(kick&&fx.strobe>0&&ph<.3){
    // in hellen Szenen schwächer blitzen, sonst bleibt nur Weiß
    const m=sc&&M.get(sc.clip),lum=m?thumbAt(m,sc.at+u*(sc.b-sc.a)).m||0:0;
    wash(c,'source-over','#fff',.8*fx.strobe*clamp(1.3-lum*1.5,.3,1)*(1-ph/.3)**1.6,w,h);
  }
  c.save();c.scale(k,k);
  if(S.showText)drawText(c,S,ts,k);
  c.restore();
}
