/* Viele oder große Clips laden, ohne dass dem Gerät die Luft ausgeht.
   Früher kam jeder Clip ganz herunter, und erst danach ging es los. Bei 150 Clips sind das schnell 10 GB.
   Jetzt liest das Studio von jedem Clip zuerst nur ein paar einzelne Bilder, sucht die beste Stelle und holt genau die, unverändert in voller Qualität.
   Nach der ersten Runde kann man loslegen, der Rest kommt im Hintergrund dazu */

/* ---------- Ablage: fertige Ausschnitte liegen auf der Platte statt im Arbeitsspeicher ---------- */
// Nur für diese eine Sitzung. Beim nächsten Öffnen der Seite wird alles gelöscht, was keine offene Seite mehr braucht
const ABL_ARBEITER=`onmessage=async({data:{id,ort,name,blob}})=>{let h=null;try{let d=await navigator.storage.getDirectory();for(const o of ort)d=await d.getDirectoryHandle(o);
const f=await d.getFileHandle(name,{create:true});h=await f.createSyncAccessHandle();let at=0;const r=blob.stream().getReader();for(;;){const x=await r.read();if(x.done)break;let w=0;while(w<x.value.length)w+=h.write(x.value.subarray(w),{at:at+w});at+=w}
await h.flush();await h.close();h=null;postMessage({id,n:at})}catch(e){try{h&&await h.close()}catch(_){}postMessage({id,err:String(e&&e.message||e)})}}`;
const ABL={dir:null,w:null,nr:0,st:new Map(),
  async putz(){
    if(!navigator.storage||!navigator.storage.getDirectory||!navigator.locks)return;
    try{const d=await(await navigator.storage.getDirectory()).getDirectoryHandle('promo-ablage'),an=new Set((await navigator.locks.query()).held.map(l=>l.name));
      for await(const n of d.keys())if(!an.has('promo-ablage-'+n))await d.removeEntry(n,{recursive:true}).catch(()=>{})}catch(_){} // noch nie benutzt
  },
  auf(){return this.dir||(this.dir=(async()=>{
    if(!navigator.storage||!navigator.storage.getDirectory||!navigator.locks||typeof Worker==='undefined')return null;
    const name='s'+uid()+Date.now().toString(36);await new Promise((ok,nein)=>navigator.locks.request('promo-ablage-'+name,()=>{ok();return new Promise(()=>{})}).catch(nein));
    const d=await(await(await navigator.storage.getDirectory()).getDirectoryHandle('promo-ablage',{create:true})).getDirectoryHandle(name,{create:true});
    this.w=new Worker(URL.createObjectURL(new Blob([ABL_ARBEITER],{type:'text/javascript'})));this.w.onmessage=({data:x})=>{const f=this.st.get(x.id);this.st.delete(x.id);if(f)f(x)};this.w.onerror=()=>{for(const f of this.st.values())f({err:'Arbeiter'});this.st.clear()};
    return {d,ort:['promo-ablage',name]};
  })().catch(e=>{console.warn('Ablage:',e&&e.message||e);return null}))},
  // Gibt dieselben Daten zurück, aber von der Platte. null, wenn das hier nicht geht: Dann bleiben sie im Arbeitsspeicher
  async leg(blob){
    const o=await this.auf();if(!o)return null;const id=++this.nr,name=id+'.mp4';
    const x=await Promise.race([new Promise(r=>{this.st.set(id,r);this.w.postMessage({id,ort:o.ort,name,blob})}),new Promise(r=>setTimeout(r,30000,{err:'zu langsam'}))]);
    if(x.err||x.n!==blob.size){console.warn('Ablage:',x.err||'unvollständig');this.dir=Promise.resolve(null);return null}
    const f=await(await o.d.getFileHandle(name)).getFile();return f.slice(0,f.size,blob.type||'video/mp4');
  }
};
setTimeout(()=>ABL.putz(),3000);

/* ---------- Teilstücke aus Google Drive ---------- */
const ENDE=(t,x={})=>Object.assign(new Error(t),{ende:true},x),warte=ms=>new Promise(r=>setTimeout(r,ms));
// Holt die Bytes a bis z. Kommt eine Weile nichts mehr an oder reißt die Verbindung ab, geht es von selbst an derselben Stelle weiter
async function stueck(l,a,z,signal){
  const o=new Uint8Array(z-a);let n=0;
  for(let miss=0;;){
    if(signal.aborted)throw new DOMException('','AbortError');
    const c=new AbortController(),zu=()=>c.abort(),da=n;let t=0;const wach=()=>{clearTimeout(t);t=setTimeout(zu,PHONE?20000:15000)};signal.addEventListener('abort',zu);let ms=0;
    try{
      wach();const r=await fetch(l.url,{signal:c.signal,credentials:'omit',referrerPolicy:'origin',headers:{...dhead(l),Range:`bytes=${a+n}-${z-1}`}});
      if(!r.ok){let why='';try{const e=(await r.json()).error;why=((e.errors||[])[0]||{}).reason||''}catch(_){}
        if(r.status===429||r.status>=500||/rateLimit/i.test(why)||r.status===403&&!why)ms=12000;else throw ENDE(why||'http',{code:r.status});
        throw new Error('gebremst '+r.status)}
      if(r.status!==206)throw ENDE('Dienst kennt keine Teilstücke',{ganz:true});
      const rd=r.body.getReader();for(;;){wach();const x=await rd.read();if(x.done)break;const v=x.value.subarray(0,o.length-n);o.set(v,n);n+=v.length;HOL.bytes+=v.length}
      if(n<o.length)throw new Error('zu kurz');return o;
    }catch(e){
      if(signal.aborted||e.ende)throw e;if(n>da)miss=0;if(++miss>6)throw Object.assign(new Error('Verbindung'),{netz:true});
      console.warn('Drive, Versuch',miss,l.name,e&&e.message||e);
      if(!navigator.onLine)await Promise.race([new Promise(r=>addEventListener('online',r,{once:true})),warte(120000)]);
      await warte(Math.max(ms,Math.min(15000,700*2**miss))*(.8+Math.random()*.4));
    }finally{clearTimeout(t);signal.removeEventListener('abort',zu)}
  }
}
// Datei bei Google so lesen, als läge sie hier. weit(n,max): ab jetzt am Stück lesen, n Blöcke auf einmal und höchstens max Bytes im Voraus
function fernquelle(l,signal){
  const B=1<<17,G=l.size,E=Math.ceil(G/B),da=new Map();let lauf=4,vor=0,bis=-1;
  const hol=(k,n)=>{const p=stueck(l,k*B,Math.min(G,(k+n)*B),signal);for(let i=0;i<n;i++)if(!da.has(k+i)){const s=p.then(d=>d.subarray(i*B,(i+1)*B));s.catch(()=>{});da.set(k+i,s)}};
  const read=async(a,z)=>{
    const o=new Uint8Array(z-a),k0=Math.floor(a/B),k1=Math.ceil(z/B);if(vor&&bis<0)bis=Math.min(E,Math.ceil((a+vor)/B));
    for(let k=k0;k<k1;k++)if(!da.has(k)){let n=1;while(k+n<E&&(k+n<k1||n<lauf&&(bis<0||k+n<bis||n<8&&k>=bis-8)))n++;while(n>1&&da.has(k+n-1))n--;hol(k,n)}
    if(bis>0){let f=k1,n=1;while(da.has(f))f++;if(f<bis&&f-k1<lauf){while(n<lauf&&f+n<bis)n++;hol(f,n)}} // das nächste Stück schon holen, während dieses noch gelesen wird
    for(let k=k0;k<k1;k++){const d=await da.get(k),s=k*B,x=Math.max(a,s),y=Math.min(z,s+d.length);o.set(d.subarray(x-s,y-s),x-a)}
    return o};
  return {quelle:new Mediabunny.CustomSource({getSize:()=>G,read}),weit(n,max){lauf=n;vor=max;bis=-1},leer(){da.clear()}};
}
/* Sucht im Clip die beste Stelle und gibt sie als eigene kleine Datei zurück. Die Bilder werden nur umgepackt, nicht neu gerechnet, die Qualität bleibt also gleich.
   l: Clip mit url und size oder mit file; l.u: wie viel davon geholt wird (siehe HOL.umfang) */
const ECHT={verifyKeyPackets:true}; // nur Vollbilder, an denen man wirklich anfangen kann
async function ausschnitt(l,signal){
  await lib('vendor/mediabunny.min.js');const B=Mediabunny,q=l.file?{quelle:new B.BlobSource(l.file),weit(){},leer(){}}:fernquelle(l,signal);let input=null;
  try{
    input=new B.Input({source:q.quelle,formats:B.ALL_FORMATS});const tr=await input.getPrimaryVideoTrack();if(!tr)throw ENDE('kein Bild',{format:true});
    const ps=new B.EncodedPacketSink(tr),cfg=await tr.getDecoderConfig(),first=await ps.getFirstPacket({metadataOnly:true});if(!first||!cfg)throw new Error('leer');
    const a0=first.timestamp,dur=await tr.computeDuration()-a0,sek=HOL.sek(l.u,dur,l.size),rate=l.size/dur;let von=await ps.getKeyPacket(a0)||first,bis=Infinity;
    if(l.fest){von=await ps.getKeyPacket(a0+l.fest.von+.002,ECHT)||von;bis=von.timestamp+l.fest.len}
    else if(dur>sek*1.3){
      const n=clamp(Math.round(dur/sek),3,PHONE?5:6);q.weit(1,0);let K=(await Promise.all(Array.from({length:n},(_,i)=>ps.getKeyPacket(a0+dur*(i+.5)/n,ECHT)))).filter(Boolean);K=K.filter((k,i)=>!i||k.timestamp>K[i-1].timestamp);
      let best=null,top=-1;
      if(K.length>1&&await tr.canDecode())try{await FILM.frist((async()=>{
        const c=newCanvas(TW,TH).getContext('2d',{willReadFrequently:true});let bild=null;
        const dec=new VideoDecoder({output:f=>{if(bild)bild.close();bild=f},error(){}});dec.configure(cfg);
        try{for(const k of K){dec.decode(k.toEncodedVideoChunk());await dec.flush();if(!bild)continue;const v=new B.VideoSample(bild,{rotation:tr.rotation});bild=null;const w=v.displayWidth,h=v.displayHeight,z=Math.max(TW/w,TH/h);v.draw(c,(TW-w*z)/2,(TH-h*z)/2,w*z,h*z);v.close();
          const p=gradeOf(c.getImageData(0,0,TW,TH).data)*(k.timestamp-a0<dur*.06||k.timestamp-a0>dur*.94?.8:1);if(p>top){top=p;best=k}}
        }finally{if(bild)bild.close();if(dec.state!=='closed')dec.close()}
      })(),20000)}catch(e){if(signal.aborted||e.netz)throw e;console.warn('Probebilder:',l.name,e&&e.message||e)}
      if(!best)best=K[K.length>>1]||von;
      // Die gute Stelle soll etwa im ersten Drittel liegen. Bei seltenen Vollbildern direkt bei ihr anfangen
      von=await ps.getKeyPacket(a0+clamp(best.timestamp-a0-sek*.3,0,dur-sek),ECHT)||best;if(best.timestamp>von.timestamp+sek*.8)von=best;bis=von.timestamp+sek;l.fest={von:von.timestamp-a0,len:sek};
    }else if(l.file)return l.file;
    q.weit(32,Math.min(l.size,bis===Infinity?l.size:rate*(bis-von.timestamp)*1.05));
    const packe=async offen=>{
      const out=new B.Output({format:new B.Mp4OutputFormat({fastStart:'in-memory'}),target:new B.BufferTarget()}),vs=new B.EncodedVideoPacketSource(tr.codec);out.addVideoTrack(vs,{rotation:tr.rotation});await out.start();
      try{
        let top=-1,n=0;for await(const p of ps.packets(von)){
          if(signal.aborted)throw new DOMException('','AbortError');if(p.timestamp<von.timestamp-1e-6)continue;if(p.timestamp>=bis&&p.timestamp>top)break;top=Math.max(top,p.timestamp);
          await vs.add(p.clone({timestamp:p.timestamp-von.timestamp,...(offen&&n?{type:'delta'}:{})}),n++?undefined:{decoderConfig:cfg})}
        if(!n)throw new Error('leer');await out.finalize();return new File([out.target.buffer],l.name,{type:'video/mp4'});
      }catch(e){await out.cancel().catch(()=>{});throw e}};
    try{return await packe(false)}catch(e){if(!/previous GOP/.test(e&&e.message))throw e;return await packe(true)} // manche Kameras lassen Bilder über Vollbilder hinweg voneinander abhängen
  }finally{q.leer();if(input)try{input.dispose()}catch(_){}}
}

/* ---------- Ablauf ---------- */
const gb=n=>n>=1e9?(n/1e9).toFixed(1).replace('.',',')+' GB':mb(n)+' MB';
const HOL={an:false,erste:false,ctl:null,L:[],offen:[],neu:[],soll:0,da:0,bytes:0,speicher:0,seit:0,genug:null,voll:false,
  VIELE:PHONE?8:12,
  // Passt alles bequem, kommen die Clips ganz. Sonst bekommt jeder Clip seinen Anteil, mindestens min Sekunden
  umfang(L){const all=L.reduce((a,l)=>a+l.size,0),B=PHONE?3e8:1.2e9;return {all,ganz:all<=B,teil:B/L.length,min:PHONE?6:8}},
  sek(u,dur,size){return u.ganz?Infinity:clamp(u.teil/(size/dur),u.min,60)},
  menge(L){const u=this.umfang(L);return u.ganz?u.all:L.reduce((a,l)=>{const d=l.sek||l.size/1.6e6,s=this.sek(u,d,l.size);return a+(d<=s*1.3?l.size:l.size*s/d+6e5)},0)},
  // Gut verteilt statt der Reihe nach: Aufnahmen hintereinander sehen sich oft ähnlich
  misch(L){return L.map((l,i)=>[(i*.6180339887)%1,l]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])},
  rest(){return this.L.filter(l=>!l.da)},
  async start(L,still=false){
    await opened;if(!L.length)return;const u=this.umfang(L);for(const l of L){l.u=u;l.da=false;l.weh=null}
    if(this.an){this.L.push(...L);this.offen.push(...this.misch(L));this.zeig();return say(`${L.length} weitere Clips kommen im Hintergrund dazu.`)}
    if(busy)return;P.stop();const bg=LYR.w&&LYR.bg;if(bg&&!still)LYR.stop();
    const ctl=this.ctl=new AbortController(),was=S.demo,vor=!was&&S.scenes.some(s=>s.clip)?JSON.stringify(S):'',ziel=Math.min(L.length,this.VIELE);
    Object.assign(this,{an:true,erste:!still,L:still?this.L.filter(l=>l.da).concat(L):[...L],offen:this.misch(L),neu:[],bytes:0,voll:false,ziel,seit:performance.now(),schon:0});this.schon=this.L.filter(l=>l.da).length;
    let weg=false;const schirm=()=>{if(!document.hidden&&this.an)navigator.wakeLock&&navigator.wakeLock.request('screen').then(x=>{if(this.an)this.lock=x;else x.release()}).catch(()=>{})};schirm();document.addEventListener('visibilitychange',schirm);
    const alles=(async()=>{
      await this.lauf(ctl.signal);
      const nochmal=()=>this.L.filter(l=>l.weh&&(l.weh.netz||!l.weh.ende&&!l.weh.format)&&!l.zwei);
      if(!ctl.signal.aborted&&!this.voll&&nochmal().length){await warte(1500);const N=nochmal();for(const l of N){l.zwei=true;l.weh=null}this.offen.push(...N);await this.lauf(ctl.signal)}
    })().catch(e=>console.error(e));
    if(!still){
      busy=true;job=ctl;this.dialog(()=>{weg=true;ctl.abort()});await Promise.race([new Promise(r=>this.genug=r),alles]);
      this.erste=false;busy=false;job=null;if(weg){await alles;this.schluss(schirm);this.L=[];for(const c of this.neu)this.werfe(c.id);this.neu=[];await shut();return say('Abgebrochen.')}
      await shut();const ok=this.neu.length,nr=c=>this.L.findIndex(l=>l.cid===c.id);this.neu.sort((a,b)=>nr(a)-nr(b));
      if(ok){
        past=[];future=[];if(was){S.demo=false;if(S.name==='Beispiel')S.lines=[]}S.clips=S.clips.filter(c=>!M.get(c.id)||M.get(c.id).demo==null).concat(this.neu);this.neu=[];cutScenes(true);if(vor)past.push(vor);
        const mehr=this.offen.length||ok<this.L.length&&this.rest().some(l=>!l.weh);say(mehr?`Die ersten ${ok} Clips sind geschnitten, der Rest kommt im Hintergrund dazu.`:ok+(ok===1?' Clip':' Clips')+' geladen und im Takt geschnitten.');
      }
      ui();changed();panel();if(bg)LYR.auto1='';if(ok||bg)LYR.auto();
    }else{panel()}
    this.zeig();const spaet=performance.now();
    alles.then(()=>{
      this.schluss(schirm);const n=this.L.filter(l=>l.da).length,f=this.rest().length;if(tab==='clips')panel();FILM.bauen();
      if(this.voll)say(`${n} Clips sind da. Mehr passt gerade nicht auf dieses Gerät.`);
      else if(f&&!ctl.signal.aborted)say(n?`${n} von ${this.L.length} Clips sind da. Was fehlt, steht unter „Clips“.`:'Diese Clips ließen sich nicht laden. Warum, steht unter „Clips“.');
      else if(ctl.signal.aborted)say(`Angehalten. ${n} Clips sind da.`);
      else if(still||performance.now()-spaet>1500)say(`Alle ${n} Clips sind da. Tipp auf „Neu mischen“, dann sucht das Studio aus allen aus.`);
    });
  },
  schluss(schirm){this.an=this.erste=false;document.removeEventListener('visibilitychange',schirm);try{this.lock&&this.lock.release()}catch(_){}this.lock=null;this.zeig()},
  werfe(id){const m=M.get(id);if(m){M.delete(id);URL.revokeObjectURL(m.url)}},
  async lauf(signal){
    let tor=Promise.resolve();
    const einer=async()=>{while(this.offen.length&&!signal.aborted&&!this.voll){
      const l=this.offen.shift();
      try{const f=await this.hole(l,signal),dran=tor.catch(()=>{}).then(()=>this.sieh(l,f,signal));tor=dran;await dran}
      catch(e){if(signal.aborted)return;console.warn('Clip:',l.name,e&&e.message||e);l.weh=e||new Error('?')}
      this.zeig();
    }};
    await Promise.all(Array.from({length:PHONE?2:3},einer));
  },
  async hole(l,signal){
    if(l.from==='dropbox'){const b=await pull(l.url,()=>{},signal);return new File([b],l.name,{type:mimeOf(l.name)||'video/mp4'})}
    try{return await ausschnitt(l,signal)}
    catch(e){
      if(signal.aborted||e.netz||e.format||e.ende&&!e.ganz)throw e;console.warn('Clip am Stück:',l.name,e&&e.message||e);if(l.file)return l.file;if(l.size>(PHONE?3e8:1.5e9))throw e;
      const b=await pull(l.url,()=>{},signal,dhead(l)),k=await kindOf(b);if(!k||!/^video/.test(k[0]))throw ENDE('kein Video',{format:true});return new File([b],l.name,{type:k[0]});
    }
  },
  // Gerechnet wird nur, wenn gerade nichts Wichtigeres läuft
  frei(){return this.erste||!busy&&!P.on&&!job&&!(PHONE&&LYR.w)},
  async sieh(l,f,signal){
    while(!this.frei()&&!signal.aborted)await warte(250);if(signal.aborted)return;
    const id=l.alt?l.alt.id:uid();let m;try{m=await loadClip(f,id,!this.erste)}catch(e){throw Object.assign(e,{format:true})}if(signal.aborted)return this.werfe(id);
    for(const k of l.file===f?['klein']:['file','klein'])if(m[k]){const b=await ABL.leg(m[k]);if(b)m[k]=b;else this.speicher+=m[k].size}
    if(m.file!==f){URL.revokeObjectURL(m.url);m.url=URL.createObjectURL(m.file)}
    m.quelle={name:l.name,size:l.size,sek:l.sek||0,fest:l.fest||null,...(l.from==='drive'?{from:'drive',drive:l.id,rk:l.rk||''}:l.from==='dropbox'?{from:'dropbox',url:l.url}:QUELL.get(l.file))};
    if(this.speicher>(PHONE?3.5e8:4e9))this.voll=true;
    if(signal.aborted)return this.werfe(id);l.da=true;l.weh=null;l.cid=id;if(l.alt){const Z=$('clipL');if(!this.erste&&Z&&tab==='clips')panel();return}this.rein({id,name:l.name,dur:m.dur,ban:[]});
  },
  rein(c){
    if(this.erste){this.neu.push(c);if(this.neu.length>=this.ziel&&this.genug)this.genug();return}
    // Auch in die gemerkten Schritte, sonst wäre der Clip nach „Rückgängig“ wieder weg
    const dazu=j=>{const o=JSON.parse(j);o.clips.push(c);return JSON.stringify(o)};past=past.map(dazu);future=future.map(dazu);
    const leer=!live().length;S.clips.push(c);if(leer){cutScenes(true);changed()}
    const L=$('clipL');if(L&&tab==='clips')L.append(clipZeile(c));
  },
  zahl(){const n=this.L.filter(l=>l.da||l.weh).length,neu=n-this.schon,t=(performance.now()-this.seit)/1000;return {n,alle:this.L.length,min:neu>4&&t>8?t/neu*(this.L.length-n)/60:0}},
  dialog(ab){
    const bar=el('div'),m=el('p',{textContent:'Die ersten Clips werden geholt …'}),los=btn('Schon loslegen',()=>this.genug&&this.genug(),'go');los.hidden=true;this.dl={bar,m,los};
    show(h2('Wird geholt'),el('div',{className:'pg'},bar),m,para(this.L.length>this.ziel?`Nach ${this.ziel} Clips geht es los, der Rest kommt im Hintergrund.`:PHONE?'Lass die Seite offen und das Display an.':'Lass dieses Fenster offen.'),row(los,btn('Abbrechen',ab,'w')));
  },
  // Stand überall nachführen: im Fenster der ersten Runde, auf der Taste „Clips“ und im Feld darunter
  zeig(){
    const z=this.zahl(),t=$('t-clips');if(t)t.lastChild.textContent=this.an&&!this.erste?z.n+'/'+z.alle:'Clips';
    if(this.erste&&this.dl){const n=this.neu.length;this.dl.bar.style.width=n/this.ziel*100+'%';this.dl.m.textContent=`${n} von ${this.ziel} Clips fertig, ${gb(this.bytes)} geholt`;this.dl.los.hidden=n<4||n>=this.ziel}
    const k=$('holK');if(k)k.replaceWith(this.kasten());
  },
  kasten(){
    const k=el('div',{id:'holK'}),z=this.zahl();
    if(this.an&&!this.erste)k.append(el('div',{className:'pg'},el('div',{style:`width:${z.n/z.alle*100}%`})),para(`${z.n} von ${z.alle} Clips sind da.`+(z.min?z.min<1?' Noch unter einer Minute.':` Noch etwa ${Math.round(z.min)} ${Math.round(z.min)===1?'Minute':'Minuten'}.`:'')+' Du kannst schon weitermachen. Solange das Video läuft, macht das Laden Pause.'),row(btn('Laden anhalten',()=>this.ctl.abort(),'w')));
    else if(!this.an&&this.L.length&&this.rest().length){
      const R=this.rest(),W=R.filter(l=>l.weh);k.append(h3(R.length===1?'Ein Clip fehlt noch':`${R.length} Clips fehlen noch`));
      if(W.length)k.append(el('ul',{className:'weh'},...W.slice(0,12).map(l=>el('li',{},el('b',{textContent:l.name}),el('br'),this.grund(l.weh)))));
      k.append(row(btn(R.length===1?'Nochmal versuchen':'Fehlende holen',()=>{for(const l of R)l.zwei=false;this.start(R,!S.demo)},'w'),btn('Nicht nötig',()=>{this.L=this.L.filter(l=>l.da);this.zeig()},'w')));
    }
    return k;
  },
  grund(e){return e.format?'Kann hier nicht gelesen werden. Speichere ihn als MP4 (H.264).':e.netz?'Die Verbindung ist mehrmals abgerissen.':e.code===404||/cannotDownload|notFound/.test(e.message)?'Google gibt diese Datei nicht heraus. Prüfe die Freigabe.':/quota|limit/i.test(e.message)?'Google hat diese Datei für eine Weile gesperrt, weil sie zu oft geladen wurde.':'Das Laden hat nicht geklappt.'}
};
