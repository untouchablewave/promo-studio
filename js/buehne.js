/* Bühne: Umgebungslicht aus dem Video, Taktlichter und die Startseite. Läuft vor app.js, greift aber erst danach auf S, A und P zu */
const $=i=>document.getElementById(i);
const el=(t,p={},...k)=>{const e=document.createElement(t);for(const x in p){if(x==='data')Object.assign(e.dataset,p[x]);else if(x in e)e[x]=p[x];else e.setAttribute(x,p[x])}e.append(...k.filter(x=>x!=null));return e};
const RUHIG=matchMedia('(prefers-reduced-motion:reduce)');
const LICHT={n:0,amb:null,ph:-1,led:-1,
  // Nach jedem Bild der Vorschau: Licht hinter der Oberfläche nachführen und auf den Kick reagieren
  frame(t,on,img){
    // Bis der erste Clip geladen ist, bleibt auf der Startseite die Platte stehen statt eines schwarzen Bildes
    if(START.on&&!START.da){if(!img)return;START.da=true}
    const src=$('cv');if(!this.amb)this.amb=[$('amb'),$('ibg')].map(c=>c.getContext('2d',{alpha:false}));
    if(START.on){START.c.drawImage(src,0,0,START.cv.width,START.cv.height)}
    if(this.n++%(on?6:1)===0)this.weich(src,this.amb[START.on?1:0],on?.6:1);
    this.kick(on?t:null);
  },
  /* Weichgezeichnet wird das Bild durch mehrfaches Verkleinern und Vergrößern auf winzigen Flächen.
     Ein Weichzeichner im Stylesheet über den ganzen Bildschirm bremst auf Laptops das Abspielen */
  weich(src,c,a){
    const T=this.tief||(this.tief=[[72,128],[27,48],[9,16],[18,32],[36,64]].map(([w,h])=>{const g=newCanvas(w,h).getContext('2d',{alpha:false});g.imageSmoothingQuality='high';return g}));
    let q=src;for(const [i,g] of T.entries()){const {width:w,height:h}=g.canvas;g.globalCompositeOperation='source-over';g.globalAlpha=i===2?a:1;g.drawImage(q,0,0,w,h);if(i>2)for(const [x,y] of [[-.5,0],[.5,0],[0,-.5],[0,.5]]){g.globalAlpha=.3;g.drawImage(q,x*w/9,y*h/16,w,h)}q=g.canvas}
    c.imageSmoothingQuality='high';c.globalAlpha=1;c.globalCompositeOperation='source-over';c.drawImage(q,0,0,c.canvas.width,c.canvas.height);
    c.globalCompositeOperation='overlay';c.globalAlpha=.35;c.drawImage(q,0,0,c.canvas.width,c.canvas.height); // etwas satter
  },
  kick(t){
    let p=0,led=-1;if(t!=null&&A){const b=(t+S.start-S.phase)/beat(),i=Math.floor(b+.001);p=A.kick[i]&&!RUHIG.matches?(A.pw?.45+.55*(A.pw[i]||0):1)*Math.exp(-Math.max(0,b-i)*4.5):0;led=(((i-(A.bar||0))%4)+4)%4}
    p=Math.round(p*50)/50;if(p!==this.ph){this.ph=p;if(START.on)START.puls(p);else $('puls').style.opacity=p}
    if(led!==this.led){this.led=led;[...$('beats').children].forEach((x,i)=>x.className=i===led?'on':'')}
    const d=$('disc');if(d&&t!=null&&!RUHIG.matches)d.style.transform=`rotate(${(t*200)%360}deg)`;
  }
};
// Eine gezackte Risskante von oben nach unten, als Punkte in Prozent
const rissKante=(seed,amp=9,n=26)=>Array.from({length:n+1},(_,i)=>[50+Math.sin(i*.55+seed)*amp*.6+(rnd(i,seed)-.5)*amp*.75,i/n*100]);
const START={on:true,cv:null,c:null,raf:0,own:false,da:false,
  init(){
    this.cv=$('icv');this.c=this.cv.getContext('2d',{alpha:false});$('sGo').onclick=()=>this.weg();$('sLoad').onclick=()=>{$('fSong').click();this.weg()};
    let skip=location.hash==='#studio';try{skip=skip||!!sessionStorage.getItem('promo-in')}catch(_){}
    if(skip){this.on=false;$('start').hidden=true;document.body.classList.remove('vorn');return}this.sperre(true);
    let alt=null;try{alt=JSON.parse(localStorage.getItem('promo-studio')||'null')}catch(_){}
    this.knoepfe(!!alt&&!alt.demo,alt&&alt.name);let l=-99;
    const t0=performance.now(),go=()=>{if(!this.on||this.da)return;this.raf=requestAnimationFrame(go);const n=performance.now();if(n-l<30)return;l=n;this.c.save();demoDraw(1,this.c,(performance.now()-t0)/1000,this.cv.width,this.cv.height);this.c.restore();const b=$('ibg').getContext('2d',{alpha:false});b.drawImage(this.cv,0,0,b.canvas.width,b.canvas.height)};go();
  },
  // Die Tasten sind sofort da, auch wenn im Hintergrund noch geladen wird
  knoepfe(m,name){
    $('sGo').textContent=m?'Weiterschneiden':'Umsehen';$('sLoad').textContent=m?'Neuer Track':'Track laden';$('sGo').className=m?'hell':'glas';$('sLoad').className=m?'glas':'hell';
    $('sBtn').append(...(m?[$('sGo'),$('sLoad')]:[$('sLoad'),$('sGo')]));$('sSub').textContent=m?name||'Dein letztes Projekt':'Track rein, Clips rein, fertig ist dein Video.';
  },
  // Meldungen vom Laden erst zeigen, wenn die Startseite weg ist
  merk:'',sag(){if(this.merk)say(this.merk);this.merk=''},
  // Projekt oder Beispiel ist bereit: die eigene Vorschau läuft stumm als Hintergrund
  sperre(v){for(const x of document.querySelectorAll('header,main'))x.inert=v},
  bereit(){
    this.own=null;if(!this.on)return this.sag();const m=!S.demo;this.knoepfe(m,S.name);
    P.t=0;Promise.all((m?[S.style]:this.STILE).map(needStyle)).then(()=>{this.schrift=true},()=>{}).then(()=>this.play());
  },
  play(){if(this.on&&!P.on&&!document.hidden)RUHIG.matches?P.show():P.still()},
  // Nur für die Startseite: Text dorthin, wo der Titel nicht liegt. Das Beispiel zeigt in jeder Zeile einen anderen Stil
  // Erst wenn die Schriften da sind, sonst merkt sich der Textspeicher eine Ersatzschrift. Schmale Handys schneiden die Ränder ab, also Text kleiner
  schrift:false,STILE:['neonbunt','magbunt','neon80','zerrissen'],
  bild(){
    if(!this.on)return S;const breit=innerWidth>820,f=breit?1:Math.min(1,innerWidth/innerHeight*16/9),b={...S,y:breit?80:15,size:S.size*f};if(!S.demo||!this.schrift)return b;
    const ts=S.start+P.t,i=S.lines.findIndex(l=>ts>=l.t&&ts<l.e);return i<0?b:{...b,style:this.STILE[i%4],col:'',size:165*f,rot:0};
  },
  puls(p){const b=$('start').style;b.setProperty('--p',p);if(p>.82&&this.lp<.5)$('sT').style.setProperty('--r',(Math.random()*2-1).toFixed(2));this.lp=p},lp:0,
  zurueck(){if(this.on||busy)return;P.stop();dlg.open&&dlg.close();this.on=true;this.sperre(true);$('start').hidden=false;document.body.classList.add('vorn');this.bereit()},
  async weg(){
    if(!this.on)return;this.on=false;try{sessionStorage.setItem('promo-in','1')}catch(_){}
    cancelAnimationFrame(this.raf);this.sperre(false);if(this.own===null)this.sag();if(P.on)P.stop();P.t=S.demo?Math.min(1.2,S.len-.1):0;const st=$('start'),cv=this.cv;st.style.setProperty('--p',0);document.body.classList.remove('vorn');
    const L=rissKante(Math.random()*9),halb=(o,m)=>'polygon('+[...L.map(([x,y],i)=>[x+m(i),y]),...(o>0?[[130,100],[130,0]]:[[-30,100],[-30,0]])].map(([x,y])=>`${x.toFixed(2)}% ${y.toFixed(2)}%`).join()+')';
    if(!RUHIG.matches&&st.animate)try{
      const parts=[-1,1].map(o=>{const w=el('div',{className:'fetzen','aria-hidden':'true'}),pap=el('div',{className:'papier'}),k=st.cloneNode(true);k.removeAttribute('id');k.className+=' kopie';k.inert=true;
        [cv,$('ibg')].forEach((c,i)=>k.querySelectorAll('canvas')[[...st.querySelectorAll('canvas')].indexOf(c)].getContext('2d').drawImage(c,0,0));k.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));
        k.style.clipPath=halb(o,()=>0);const rand=innerWidth<700?1.7:.7;pap.style.clipPath=halb(o,i=>-o*rand*(.6+.8*rnd(i,3)));w.append(pap,k);document.body.append(w);return [w,o]});
      st.hidden=true;LICHT.n=0;P.show();P.follow(true);
      await Promise.all(parts.map(([w,o])=>w.animate([{transform:'none',offset:0},{transform:`translateX(${o*1.2}%) rotate(${o*.5}deg)`,offset:.18,easing:'cubic-bezier(.6,0,.9,.5)'},{transform:`translateX(${o*78}%) translateY(6%) rotate(${o*17}deg)`,offset:1}],{duration:720,easing:'ease-out',fill:'forwards'}).finished.catch(()=>{}).then(()=>w.remove())));
      return;
    }catch(e){console.error(e);document.querySelectorAll('.fetzen').forEach(x=>x.remove())}
    st.hidden=true;LICHT.n=0;P.show();P.follow(true);
  }
};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&START.on&&START.own===null)START.play()});

START.init();
