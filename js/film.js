/* Flüssige Vorschau: Die Bilder kommen direkt aus dem Videodecoder, genau wie beim fertigen Video, und liegen immer ein Stück im Voraus bereit.
   Normale Videofenster im Browser kommen beim Springen zwischen Clips und beim ständigen Tempowechsel der Automatik nicht mit und bleiben hängen.
   Dazu bekommt jeder Clip im Hintergrund eine kleine Fassung, die sich ohne Mühe abspielen und durchsuchen lässt. Das fertige Video nimmt immer das Original */
/* Eigener Arbeiter zum Entpacken: So kommen die Bilder auch dann rechtzeitig, wenn die Seite mit Effekten voll beschäftigt ist.
   Jeder Strom darf nur ein paar Bilder vorausschicken (frei), bis die Seite welche abgeholt hat */
const FILM_ARBEITER=`
const Q=new Map(),Z=new Map();
const quelle=(key,blob)=>{let q=Q.get(key);if(!q){q=(async()=>{const B=Mediabunny,input=new B.Input({source:new B.BlobSource(blob),formats:B.ALL_FORMATS}),tr=await input.getPrimaryVideoTrack();if(!tr||!await tr.canDecode())throw Error('decode');return {input,t0:Math.max(0,await tr.getFirstTimestamp()),sink:new B.VideoSampleSink(tr)}})();Q.set(key,q)}return q};
const strom=async({id,key,blob,f,t,frei})=>{
  const z={frei,ab:0,zu:false,weck:null};Z.set(id,z);let it=null;
  try{
    const q=await quelle(key,blob);if(z.zu)return;it=q.sink.samplesAtTimestamps(t.map(x=>x+q.t0));
    for(let j=0;;j++){
      while(z.frei<=0&&!z.zu)await new Promise(r=>z.weck=r);
      if(z.zu)return;const x=await it.next();if(x.done)break;const v=x.value;if(!v)continue;if(z.zu||f[j]<z.ab){v.close();continue}
      const b=v.toVideoFrame(),r=v.rotation;v.close();z.frei--;postMessage({id,f:f[j],b,r},[b]);
    }
    postMessage({id,ende:1});
  }catch(e){if(!z.zu)postMessage({id,ende:1,err:String(e&&e.message||e)})}
  finally{Z.delete(id);if(it)it.return().catch(()=>{})}
};
onmessage=({data:d})=>{
  if(d.f)return strom(d);
  if(d.weg){const q=Q.get(d.weg);Q.delete(d.weg);if(q)q.then(q=>q.input.dispose()).catch(()=>{});return}
  const z=Z.get(d.id);if(!z)return;if(d.zu)z.zu=true;if(d.ab)z.ab=d.ab;if(d.mehr)z.frei+=d.mehr;if(z.weck){z.weck();z.weck=null}
};
postMessage({da:typeof VideoDecoder!=='undefined'});
`;
const FILM={FPS:30,W:540,H:960,VOR:PHONE?14:32,
  ok:typeof VideoDecoder!=='undefined',buf:new Map(),frei:[],lauf:0,sig:'',ab:0,bis:0,jetzt:0,aktiv:false,stau:0,pruef:true,szenen:null,weiter:null,soll:null,holt:false,still:null,stillCv:null,spaet:0,
  // Bleibt ein Decoder stecken, darf die Seite nicht ewig warten
  frist(p,ms){let t;return Promise.race([p,new Promise((_,j)=>{t=setTimeout(()=>j(Object.assign(new Error('Decoder antwortet nicht'),{frist:true})),ms)})]).finally(()=>clearTimeout(t))},
  T(f){return (f+.5)/this.FPS},F(t){return Math.max(0,Math.floor(t*this.FPS+1e-6))},
  // Ist der Clip über den Decoder spielbar? undefined heißt: wird gerade noch geprüft
  kann(m){return this.ok&&m&&m.demo==null&&m.film!==null},
  quelle(m){
    if(!this.ok)return Promise.resolve(null);if(m.film)return m.film;
    return m.film=this.frist((async()=>{
      await lib('vendor/mediabunny.min.js');const B=Mediabunny,input=new B.Input({source:new B.BlobSource(m.klein||m.file),formats:B.ALL_FORMATS}),tr=await input.getPrimaryVideoTrack();
      if(!tr||!await tr.canDecode())throw new Error('decode');
      return {input,tr,t0:Math.max(0,await tr.getFirstTimestamp()),sink:new B.VideoSampleSink(tr)};
    })(),15000).catch(e=>{console.warn('Vorschau über Videofenster:',e&&e.message||e);m.film=null;return null});
  },
  // Kleine Fassung einsetzen, sobald sie fertig ist
  neu(m,klein){const alt=m.film;if(m.key&&this.arb){const k=m.key;setTimeout(()=>this.arb.then(w=>w&&w.postMessage({weg:k})),3000);m.key=0}m.klein=klein;m.film=undefined;this.sig='';if(alt)alt.then(q=>q&&setTimeout(()=>{try{q.input.dispose()}catch(_){}},3000))},
  weg(m){if(m&&m.key&&this.arb){const k=m.key;m.key=0;this.arb.then(w=>w&&w.postMessage({weg:k}))}const alt=m&&m.film;if(alt)alt.then(q=>{try{q&&q.input.dispose()}catch(_){}})},
  gib(x){if(x){for(const k of ['img','out'])if(x[k])this.frei.push(x[k].cv);while(this.frei.length>this.VOR+12)this.frei.pop().width=0}},
  leer(){for(const x of this.buf.values())this.gib(x);this.buf.clear()},
  // Alle Zeitstellen, die Szene i ab Bild f0 braucht, samt Nachlauf im Übergang zur nächsten Szene
  *zeiten(L,i,f0,m){
    const s=L[i],N=Math.ceil(S.len*this.FPS),end=Math.max(0,m.dur-.06);
    for(let f=f0;f<N;f++){const t=this.T(f),j=sceneAt(t,true);
      if(j===i)yield {f,t:Math.min(clipT(s,t,m.dur),end)};
      else if(j===i+1&&outRuns(s)&&trX(S,L[j],t,s)!==null)yield {f,t:Math.min(oldT(s,t,m.dur),end)};
      else if(j>i)return}
  },
  // Startet den Arbeiter. false, wenn dieser Browser dort nicht entpacken kann: Dann macht es die Seite selbst
  arb:null,nr:0,st:new Map(),
  arbeiter(){
    return this.arb||(this.arb=this.frist((async()=>{
      const r=await fetch('vendor/mediabunny.min.js');if(!r.ok)throw new Error('laden');
      const w=new Worker(URL.createObjectURL(new Blob([await r.text(),FILM_ARBEITER],{type:'text/javascript'})));
      await new Promise((ok,nein)=>{w.onerror=e=>nein(new Error(e.message||'start'));w.onmessage=({data:d})=>d.da?ok():nein(new Error('kann nicht'))});
      w.onmessage=({data:d})=>{const s=this.st.get(d.id);if(!s){if(d.b)d.b.close();return}if(d.ende){s.ende=true;if(d.err)s.kaputt(d.err)}else s.q.push(d);if(s.ruf){s.ruf();s.ruf=null}};
      w.onerror=e=>{console.warn('Entpacker:',e.message);this.arb=Promise.resolve(null);for(const s of this.st.values()){s.ende=true;if(s.ruf)s.ruf()}this.sig=''};
      return w;
    })(),8000).catch(e=>{console.warn('Entpacker:',e&&e.message||e);return null}));
  },
  panne(m,e){console.warn('Vorschau:',e&&e.message||e);if((m.fehler=(m.fehler||0)+1)>1){this.weg(m);m.film=null}},
  // Ein Bilderstrom für eine Szene, über den Arbeiter
  fern(w,m,L,i,f0){
    const id=++this.nr,f=[],t=[];for(const x of this.zeiten(L,i,f0,m)){f.push(x.f);t.push(x.t)}
    const s={q:[],ende:false,ruf:null,zu:false,ab:0,kaputt:e=>this.panne(m,e)};this.st.set(id,s);if(!m.key)m.key=++this.nr;
    w.postMessage({id,key:m.key,blob:m.klein||m.file,f,t,frei:PHONE?4:8});
    return {ab(n){if(n>s.ab&&!s.q.some(x=>x.f>=n)){s.ab=n;w.postMessage({id,ab:n})}},
      async next(){while(!s.q.length){if(s.ende||s.zu)return null;await new Promise(r=>s.ruf=r)}w.postMessage({id,mehr:1});return s.q.shift()},
      zu:()=>{s.zu=true;this.st.delete(id);w.postMessage({id,zu:1});for(const x of s.q)x.b.close();s.q=[];if(s.ruf)s.ruf()}};
  },
  // Ein Bilderstrom für eine Szene
  strom(L,i,f0){
    const m=M.get(L[i].clip);if(!this.kann(m))return {i,vorab(){},next:async()=>null,zu(){}};
    const self=this,plan=[];let it=null,fern=null,zu=false;
    const los=(async()=>{const q=await self.quelle(m);if(!q||zu)return;const w=await self.arbeiter();if(zu)return;if(w){fern=self.fern(w,m,L,i,f0);return}
      const g=self.zeiten(L,i,f0,m);it=q.sink.samplesAtTimestamps(function*(){for(const x of g){plan.push(x.f);yield x.t+q.t0}}())})();
    let vor=null;const hol=async()=>{try{await los;if(zu)return null;if(fern)return fern.next();if(!it)return null;const x=await it.next();return x.done?null:{f:plan.shift(),v:x.value}}catch(e){if(!zu)self.panne(m,e);return null}},weg=x=>{if(x){if(x.v)x.v.close();if(x.b)x.b.close()}};
    return {i,m,weg,vorab(){if(!vor)vor=hol()},ab(f){if(fern)fern.ab(f)},async next(){const x=await(vor||hol());vor=null;return x},
      zu(){zu=this.aus=true;weg(this.rest);this.rest=null;if(vor)vor.then(weg).catch(()=>{});los.then(()=>{if(fern)fern.zu();if(it)return it.return()}).catch(()=>{})}};
  },
  // Holt aus dem Strom das Bild für f. Ältere überspringen
  async bild(st,f){
    if(!st)return null;let x=st.rest;st.rest=null;
    while(!x||x.f<f){if(x)st.weg(x);if(st.ab)st.ab(f);x=await st.next();if(!x)return null}
    if(st.aus){st.weg(x);return null}
    if(x.f>f){st.rest=x;return null}
    if(x.b)x.v=new Mediabunny.VideoSample(x.b,{rotation:x.r});if(!x.v)return null;
    const c=this.frei.pop()||newCanvas(this.W,this.H);this.male(c,x.v);x.v.close();return {cv:c};
  },
  async fuelle(f0){
    const nr=++this.lauf,L=S.scenes,N=Math.ceil(S.len*this.FPS),aus=()=>nr!==this.lauf,ueb=(i,f)=>i>0&&outRuns(L[i-1])&&trX(S,L[i],this.T(f),L[i-1])!==null;let st=null,alt=null,neu=null;
    this.leer();this.ab=this.bis=f0;this.aktiv=true;
    const ruhe=()=>new Promise(r=>{this.weiter=r;setTimeout(r,120)});
    try{
      for(let f=f0;f<N;f++){
        while(!aus()&&f>this.jetzt+this.VOR)await ruhe();
        if(aus())return;
        if(f<this.jetzt){ // Gerät kommt nicht mit: lieber etwas verspätet weiterlaufen als stehen bleiben, und beim nächsten Schnitt wieder aufschließen
          this.stau++;const j=sceneAt(this.T(Math.min(N-1,this.jetzt)),true);f=Math.min(N-1,j!==sceneAt(this.T(f),true)||this.jetzt-f>this.FPS?this.jetzt+2:f+1)}
        const i=sceneAt(this.T(f),true);
        if(!st||st.i!==i){
          if(alt)alt.zu();alt=st&&st.i===i-1?st:null;if(st&&!alt)st.zu();
          if(neu&&neu.i===i){st=neu;neu=null}else{if(neu){neu.zu();neu=null}st=this.strom(L,i,f)}
          if(!alt&&ueb(i,f))alt=this.strom(L,i-1,f); // Beginn mitten im Übergang: auch die Szene davor aufmachen
        }
        const zwei=alt&&ueb(i,f);if(alt&&!zwei){alt.zu();alt=null}
        // Den nächsten Clip schon aufmachen, bevor er dran ist
        if(!neu&&!alt&&L[i+1]){let k=Math.max(f+1,this.F(L[i+1].a-trPre(S,L[i+1],L[i]))-1);if(k-f<this.FPS*.8){while(k<N&&sceneAt(this.T(k),true)<=i)k++;if(k<N&&sceneAt(this.T(k),true)===i+1){neu=this.strom(L,i+1,k);neu.vorab()}}}
        const [img,out]=await this.frist(Promise.all([this.bild(st,f),zwei?this.bild(alt,f):null]),5000);if(img&&st.m)st.m.fehler=0;
        if(aus()){this.gib({img,out});return}
        this.buf.set(f,{i,img,out});this.bis=f+1;
        let da=-1;for(const k of this.buf.keys())if(k<=this.jetzt)da=k;
        for(const [k,x] of this.buf)if(k<da-1){this.gib(x);this.buf.delete(k);this.ab=k+1}else break;
      }
    }catch(e){if(!aus()){console.warn('Vorschau:',e&&e.message||e);const m=st&&st.m;if(m&&(m.fehler=(m.fehler||0)+1)>1){this.weg(m);m.film=null}}}
    finally{if(st)st.zu();if(alt)alt.zu();if(neu)neu.zu();if(!aus())this.aktiv=false}
  },
  // Steht das Video, wird genau ein Bild geholt. Erst wenn es stehen bleibt, kommt der Vorrat zum Abspielen dazu
  async stand_(f,i){
    this.soll=[f,i];if(this.holt)return;this.holt=true;
    try{
      while(this.soll){
        const [f,i]=this.soll,sig=this.sig,s=S.scenes[i],m=s&&M.get(s.clip);this.soll=null;if(!this.kann(m))break;
        const q=await this.quelle(m);if(!q){P.show();break}
        const v=await this.frist(q.sink.getSample(q.t0+Math.min(clipT(s,this.T(f),m.dur),Math.max(0,m.dur-.06))),6000);if(!v)break;
        const c=this.stillCv||(this.stillCv=newCanvas(this.W,this.H));this.male(c,v);v.close();this.still={f,i,sig};if(!P.on)P.show();
      }
    }catch(e){console.warn('Standbild:',e&&e.message||e)}finally{this.holt=false}
    clearTimeout(this.spaet);this.spaet=setTimeout(()=>{if(!P.on&&!busy&&!START.on&&this.sig&&(this.jetzt<this.ab||this.jetzt>=this.bis))this.fuelle(this.jetzt)},250);
  },
  male(c,v){const g=c.getContext('2d',{alpha:false}),w=v.displayWidth,h=v.displayHeight,z=Math.max(this.W/w,this.H/h);v.draw(g,(this.W-w*z)/2,(this.H-h*z)/2,w*z,h*z)},
  merkmal(){return S.scenes.map(s=>[s.clip,s.a,s.b,s.at,s.fx,s.tr,s.v,s.big?1:0].join()).join('|')+S.len+S.trLen},
  /* Bild für die Zeit t. Startet den Vorrat neu, wenn gesprungen oder etwas geändert wurde.
     Kommt {img,out} zurück, sind das {src,w,h} oder null (dann bleibt das letzte Bild stehen) */
  schau(t,i,an){
    const N=Math.ceil(S.len*this.FPS),f=Math.min(N-1,this.F(t)),w=b=>b&&{src:b.cv,w:this.W,h:this.H};this.jetzt=f;
    if(this.pruef||this.szenen!==S.scenes){this.pruef=false;this.szenen=S.scenes;const s=this.merkmal();if(s!==this.sig){this.halt();this.sig=s}}
    if(this.weiter){this.weiter();this.weiter=null}
    let x=null;
    if(!an){
      x=this.buf.get(f);if(x&&x.i===i&&x.img)return {img:w(x.img),out:null};
      const s=this.still,gut=s&&s.i===i&&s.sig===this.sig;if(!gut||s.f!==f)this.stand_(f,i);
      return {img:gut?{src:this.stillCv,w:this.W,h:this.H}:null,out:null};
    }
    if(f<this.ab||f>this.bis+60||!this.aktiv&&this.bis<N)this.fuelle(f);
    // Das neueste fertige Bild dieser Szene. Ein etwas älteres ist besser als ein stehendes
    for(const [k,y] of this.buf){if(k>f+1||k>f&&x)break;if(y.i===i&&y.img)x=y}
    if(x)return {img:w(x.img),out:w(x.out)};
    x=this.buf.get(f);return {img:x&&x.i===i+1&&x.out?w(x.out):null,out:null};
  },
  // Vor dem Losspielen kurz warten, bis die ersten Bilder da sind
  async bereit(t,ms=900){
    const f=this.F(t),i=sceneAt(this.T(f),true),m=S.scenes[i]&&M.get(S.scenes[i].clip);if(S.demo||!this.kann(m))return;
    this.schau(t,i,true);const nr=this.lauf,z=performance.now(),N=Math.ceil(S.len*this.FPS);
    while(nr===this.lauf&&this.aktiv&&this.bis<Math.min(N,f+10)&&performance.now()-z<ms)await new Promise(r=>setTimeout(r,15));
  },
  halt(){this.lauf++;this.aktiv=false;this.leer();this.ab=this.bis=-1;this.sig=''},

  /* ---------- Kleine Fassungen ---------- */
  baut:false,
  frei_(){return !P.on&&!busy&&!job&&!document.hidden},
  async pause(){while(!this.frei_())await new Promise(r=>setTimeout(r,250))},
  // Im Hintergrund nachholen, was beim Laden noch keine kleine Fassung bekommen hat (alte Projekte, lange Clips)
  async bauen(){
    if(this.baut||!this.ok||typeof VideoEncoder==='undefined')return;this.baut=true;const nein=new Set();
    try{
      for(;;){
        await this.pause();
        const ids=[...S.scenes.map(s=>s.clip),...S.clips.map(c=>c.id)],id=ids.find(k=>{const m=M.get(k);return m&&m.file&&!m.klein&&m.dur<=240&&m.film!==null&&!nein.has(k)});if(!id)break;
        const m=M.get(id);nein.add(id);
        try{const r=await this.durch(m.file,null,true);if(r&&r.klein&&M.get(id)===m){DB.set('klein:'+id,r.klein).catch(()=>{});this.neu(m,r.klein);P.show()}}catch(e){console.warn('Kleine Fassung:',e&&e.message||e)}
      }
    }finally{this.baut=false}
  },
  /* Einmal durch den ganzen Clip: kleine Fassung rechnen und ihn dabei gleich ansehen (sehen={dur,n}, siehe watch in cut.js).
     null, wenn der Browser das nicht kann */
  async durch(file,sehen,brav){
    if(!this.ok||typeof VideoEncoder==='undefined')return null;
    const q=await this.quelle({file});if(!q)return null;const B=Mediabunny,rate=PHONE?3e6:4e6,L=[],th=[],lup=newCanvas(LW,LH);let next=0,last=-1,n=0,out=null,lebt=performance.now();const wache=setInterval(()=>{if(brav&&!this.frei_())lebt=performance.now();if(performance.now()-lebt>15000){clearInterval(wache);try{q.input.dispose()}catch(_){}}},1000);
    try{
      if(!await B.canEncodeVideo('avc',{width:this.W,height:this.H,bitrate:rate}))return null;
      const cv=newCanvas(this.W,this.H),vs=new B.CanvasSource(cv,{codec:'avc',bitrate:rate,keyFrameInterval:.25});out=new B.Output({format:new B.Mp4OutputFormat({fastStart:'in-memory'}),target:new B.BufferTarget()});
      out.addVideoTrack(vs);await out.start();
      for await(const v of q.sink.samples()){
        lebt=performance.now();const t=Math.max(0,v.timestamp-q.t0),d=v.duration||1/30;if(last>=0&&t-last<1/62){v.close();continue}
        this.male(cv,v);v.close();last=t;const p=vs.add(t,d);
        if(sehen){
          if(!L.length||t-L[L.length-1].t>.07)L.push(glance(cv,this.W,this.H,t,lup));
          if(t>=sehen.dur*(next+.5)/sehen.n){const c=newCanvas(TW,TH);cover(c.getContext('2d'),cv,this.W,this.H,TW,TH);th.push({t,cv:c});while(t>=sehen.dur*(next+.5)/sehen.n)next++}
        }
        await p;if(brav&&++n%8===0&&!this.frei_())await this.pause();
      }
      if(last<0)throw new Error('leer');
      vs.close();await out.finalize();const klein=new Blob([out.target.buffer],{type:'video/mp4'}),gross=klein.size>2e6*(last+.5);if(gross)console.warn('Kleine Fassung zu groß',klein.size); // manche Encoder halten sich nicht an die Bitrate
      return {klein:gross?null:klein,th,look:sehen&&L.length>3&&next>=sehen.n-1?motion(L):null};
    }catch(e){if(out)await out.cancel().catch(()=>{});throw e}
    finally{clearInterval(wache);try{q.input.dispose()}catch(_){}}
  }
};
