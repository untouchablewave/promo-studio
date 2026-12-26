/* Schnitt: Clips ansehen, dem Aufbau des Songs folgen und daraus eine fließende Schnittfolge machen.
   Grundsätze: Einstellungen stehen lange genug, dass man die Bewegung sieht. Kommt ein Clip wieder, läuft er weiter statt zu springen.
   Schnelle Schläge entstehen durch Effekte auf derselben laufenden Aufnahme, nicht durch noch mehr Clips. */

/* ---------- Clips ansehen: wie gut, wie bewegt, welches Bild ---------- */
const LW=36,LH=64;
// Kleines Graubild ohne Helligkeit und Kontrast, damit Lichtblitze nicht als Bewegung zählen
function glance(img,iw,ih,t,cv){
  const c=cv.getContext('2d',{willReadFrequently:true});cover(c,img,iw,ih,LW,LH);const d=c.getImageData(0,0,LW,LH).data,g=new Float32Array(144);let r=0,b=0,sat=0;
  for(let y=0;y<LH;y++)for(let x=0;x<LW;x++){const i=(y*LW+x)*4;g[(y>>2)*9+(x>>2)]+=(d[i]*.3+d[i+1]*.59+d[i+2]*.11)/4080;r+=d[i];b+=d[i+2];sat+=Math.max(d[i],d[i+1],d[i+2])-Math.min(d[i],d[i+1],d[i+2])}
  let m=0,v=0;for(const x of g)m+=x/144;for(const x of g)v+=(x-m)**2/144;const sd=Math.sqrt(v);for(let i=0;i<144;i++)g[i]=(g[i]-m)/Math.max(.02,sd);
  return {t,g,m,sd,sat:sat/(LW*LH*255),score:gradeOf(d),mo:0,cut:false};
}
const same=(a,b)=>{let s=0;for(let i=0;i<144;i++)s+=a.g[i]*b.g[i];return clamp(s/144,-1,1)};
// Bewegung je Zehntelsekunde und harte Schnitte im Clip selbst
function motion(L){
  for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],dt=Math.max(.03,b.t-a.t),dark=a.m<.05||b.m<.05||a.sd<.03||b.sd<.03,s=same(a,b);b.mo=dark?0:clamp((1-s)/dt*.1,0,1);
    if(!dark&&dt<.5&&s<.3&&(i<2||same(L[Math.max(0,i-2)],a)>.7)&&(i+1>=L.length||same(b,L[i+1])>.7)){b.cut=true;b.mo=0}}
  if(L.length>1)L[0].mo=L[1].mo;return L;
}
// Den Clip einmal schnell durchlaufen lassen. null, wenn der Browser das hier nicht kann: Dann reichen die Vorschaubilder
async function watch(url,dur,n){
  const v=mkVideo(url),L=[],th=[],cv=newCanvas(LW,LH),wait=ms=>new Promise(r=>setTimeout(r,ms));let next=0,stop=false,last=performance.now();
  const step=(_,x)=>{
    if(stop)return;last=performance.now();const t=x.mediaTime,w=v.videoWidth,h=v.videoHeight;
    if(!L.length||t-L[L.length-1].t>.07)L.push(glance(v,w,h,t,cv));
    if(t>=dur*(next+.5)/n){const c=newCanvas(TW,TH);cover(c.getContext('2d'),v,w,h,TW,TH);th.push({t,cv:c});while(t>=dur*(next+.5)/n)next++}
    v.requestVideoFrameCallback(step);
  };
  try{
    if(!v.requestVideoFrameCallback||dur>90||document.hidden)return null;
    v.load();if(v.readyState<2)await once(v,'loadeddata',6000);
    v.playbackRate=clamp(dur/2.5,2,6);v.requestVideoFrameCallback(step);last=performance.now();v.play().catch(()=>{last=0});
    const end=last+dur*1000+4000;while(!v.ended&&performance.now()-last<1500&&performance.now()<end)await wait(40);
  }catch(_){return null}
  finally{stop=true;v.pause();v.removeAttribute('src');v.load();v.remove()}
  if(L.length<4||next<n-1)return null;
  let gap=Math.max(L[0].t,dur-L[L.length-1].t);for(let i=1;i<L.length;i++)gap=Math.max(gap,L[i].t-L[i-1].t);
  return gap>Math.max(.9,dur*.12)?null:{look:motion(L),th};
}
// Ohne Durchlauf (Beispiel, sehr lange Clips, alte Browser)
function lookOfThumbs(m){const cv=newCanvas(LW,LH);return m.look=m.thumbs.map(x=>({...glance(x.cv,TW,TH,x.t,cv),mo:-1}))}

/* ---------- Aufbau: wo wird geschnitten? ---------- */
// Muster über 16 Schläge. Minus heißt: dieselbe Aufnahme läuft weiter, nur der Effekt wechselt
const FLOW={
  flow:{loud:[[8,4,4],[4,4,8],[4,8,4],[8,8]],fill:[[8,4,-2,-2],[4,4,4,-2,-2]],calm:[[8,8]]},
  ruhig:{loud:[[8,8],[8,-8]],fill:[[8,4,-4]],calm:[[8,-8]]},
  flott:{loud:[[4,4,4,4],[4,4,8],[8,4,4]],fill:[[4,4,2,2,-2,-2],[4,4,4,2,2]],calm:[[8,4,4]]}
};
const flowing=()=>!!FLOW[S.cut];
const dice=n=>()=>{n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const live=()=>S.clips.filter(c=>!c.off&&M.has(c.id));
// Liste der Szenen: a, b, take (Aufnahme läuft weiter), big (Anfang eines Abschnitts), e (Energie 0 bis 1)
function bounds(){
  const p=beat(),b0=Math.ceil((S.start-S.phase)/p-.02),at=b=>S.phase+b*p-S.start,cuts=[{t:0,big:true}],add=(b,x)=>{const t=at(b);const f=flowing();if(t>(f?Math.min(.6,p*1.5):.25)&&t<S.len-(f?Math.min(.9,p*2-.05):.2))cuts.push({t,...x})};
  if(flowing()){
    const set=FLOW[S.cut],rnd=dice((S.seed||1)|0),k=p*4>2.4?.5:p*4<1.2?2:1,n=16*k,D=A.drops||[],ref=D.length?D.reduce((a,d)=>Math.abs(at(d))<Math.abs(at(a))?d:a):A.bar||0;
    let b=ref+Math.floor((b0-ref)/n)*n,j=0,was='';
    while(at(b)<S.len&&j<4000){
      const drop=D.find(d=>d>b&&d<b+n),end=drop||b+n;let on=0;for(let q=b;q<end;q++)on+=A.kick[q]?1:0;
      const calm=on<(end-b)*.35,list=calm?set.calm:(D.includes(end)||j%2)?set.fill:set.loud,free=list.filter(x=>x.join()!==was),pat=(free.length?free:list)[Math.floor(rnd()*(free.length||list.length))];was=pat.join();
      let q=b;for(const [i,x] of pat.entries()){if(q>=end-.01)break;add(q,{take:x<0,big:i===0,calm});q+=Math.abs(x)*k}
      b=end;j++;
    }
  }else if(S.cut==='mix'){for(let b=b0,i=0;at(b)<S.len;b+=[2,2,1,1,2,4,2,1,1][i++%9])add(b,{})} // nur noch für ältere Projekte
  else for(let b=b0;at(b)<S.len;b++)if((((b-A.bar)%S.cut)+S.cut)%S.cut===0)add(b,{big:(((b-A.bar)%16)+16)%16===0});
  // Kein Clip ist lang genug? Dann die Szene auf einem Schlag teilen
  const longest=Math.max(p,...live().map(c=>M.get(c.id).dur-.1)),out=[];
  cuts.forEach((c,i)=>{const e=i+1<cuts.length?cuts[i+1].t:S.len,parts=Math.max(1,Math.ceil((e-c.t)/longest-.01));let a=c.t;
    for(let j=1;j<=parts;j++){let z=j===parts?e:c.t+(e-c.t)*j/parts;if(j<parts){const s=at(Math.round((z+S.start-S.phase)/p));if(s-a>.2&&s<e-.2)z=s}out.push({a,b:z,take:j===1&&!!c.take,big:j===1&&!!c.big,calm:!!c.calm});a=z}});
  // Energie aus dem Song: laute Stellen bekommen bewegte Bilder, ruhige Stellen ruhige
  const lev=(a,b)=>{let s=0,n=0;for(let i=Math.floor((a+S.start)*100);i<(b+S.start)*100&&i<A.env.length;i++){s+=A.env[i];n++}return n?s/n:0},top=Math.max(1e-6,...out.map(s=>lev(s.a,s.b)));
  for(const s of out){const d=(A.drops||[]).some(d=>Math.abs(at(d)-s.a)<p*.6);s.e=d?1:s.calm?.2:clamp(.3+.45*lev(s.a,s.b)/top,0,1);if(d)s.big=true}
  return out;
}

/* ---------- Auswahl: welcher Clip, welche Stelle? ---------- */
const lookAt=c=>{const m=M.get(c.id);return m.look||lookOfThumbs(m)};
// Alle möglichen Ausschnitte der Länge d mit Bildqualität, Bewegung, Anfangs- und Endbild
function shotsOf(d,rank){
  const out=[];
  for(const c of live()){
    const m=M.get(c.id),L=lookAt(c),max=Math.max(0,m.dur-d-.05),n=max?Math.min(48,Math.max(2,Math.ceil(max/.2)+1)):1;
    for(let i=0;i<n;i++){
      const at=n>1?max*i/(n-1):0;if((c.ban||[]).some(([a,b])=>at<b&&at+d>a))continue;
      let W=L.filter(x=>x.t>=at-.03&&x.t<=at+d+.03);if(!W.length)W=[L.reduce((a,x)=>Math.abs(x.t-at-d/2)<Math.abs(a.t-at-d/2)?x:a)];
      let q=0,mo=0,cut=0,sat=0;for(const x of W){q+=Math.min(1,x.score)/W.length;mo+=rank(x.mo)/W.length;sat+=x.sat/W.length;if(x.cut&&x.t>at+.08&&x.t<at+d-.08)cut=1}
      const low=W.map(x=>Math.min(1,x.score)).sort((a,b)=>a-b)[Math.floor(W.length*.15)];
      const A0=W[0],Z=W[W.length-1];out.push({c,at,d,q:.6*q+.4*low+.35*Math.min(1,sat*2),mo,cut,short:m.dur<d+.05,A0,Z,edge:(rank(A0.mo)+rank(Z.mo))/2});
    }
  }
  return out;
}
function ranker(){const a=live().flatMap(c=>lookAt(c).map(x=>x.mo)).filter(x=>x>=0).sort((x,y)=>x-y);if(a.length<8)return()=>.5;return x=>{if(x<0)return .5;let l=0,h=a.length;while(l<h){const m=(l+h)>>1;a[m]<x?l=m+1:h=m}return l/a.length}}
// Wie gut passt ein Ausschnitt hierher?
function fit(x,e,used,first,many){
  const prev=used[used.length-1],mine=used.filter(u=>u.clip===x.c.id),last=mine[mine.length-1];
  let s=x.q*(first||e>=1?1.7:1.1)-.5*Math.abs(x.mo-e)+.12*x.edge-.5*x.cut-.6*x.short-.3*mine.length;
  if(many&&prev){if(prev.clip===x.c.id)s-=1;else if(used.length>1&&used[used.length-2].clip===x.c.id)s-=.12}
  for(const u of mine){const o=Math.min(u.at+u.d,x.at+x.d)-Math.max(u.at,x.at);if(o>0)s-=1.2*o/x.d}
  if(last){const g=x.at-last.at-last.d;s+=g>=-.05?.22*Math.max(0,1-g/4):-.12} // die Geschichte im Clip geht weiter
  if(prev&&prev.Z&&prev.clip!==x.c.id){s-=.35*Math.max(0,same(prev.Z,x.A0)-.35);s-=.3*Math.abs(prev.Z.m-x.A0.m)} // neues Bild, aber kein Helligkeitssprung
  return s;
}
const asUsed=(x,d)=>({clip:x.c.id,at:x.at,d,Z:x.Z});
// Füllt alle Szenen ohne Clip. Probiert viele Schnittfassungen und nimmt die beste
function plan(out){
  const rank=ranker(),G=[],many=live().length>1;
  out.forEach((s,i)=>{const p=G[G.length-1];if(s.take&&p&&!s.clip&&!p.fix)p.s.push(s);else G.push({s:[s],fix:!!s.clip,i})});
  const memo={},shots=d=>memo[d.toFixed(2)]||(memo[d.toFixed(2)]=shotsOf(d,rank)),want=G.filter(g=>!g.fix);if(!want.length||!live().length)return;
  let size=0;for(const g of G){g.d=g.s[g.s.length-1].b-g.s[0].a;g.e=g.s[0].e??.6;if(!g.fix){g.x=shots(g.d);size+=g.x.length}}
  const tries=clamp(Math.round(250000/Math.max(1,size)),4,40);let best=null,top=-1e9;
  for(let t=0;t<tries;t++){
    const used=[],got=[];let sum=0;
    for(const g of G){
      if(g.fix){used.push({clip:g.s[0].clip,at:g.s[0].at,d:g.d});continue}
      const luck={};let b=null,bs=-1e9,bv=0;
      for(const x of g.x){const l=luck[x.c.id]??(luck[x.c.id]=Math.random()*.4),v=fit(x,g.e,used,!used.length||g===G[G.length-1],many);if(v+l>bs){bs=v+l;bv=v;b=x}}
      if(!b)b={c:live()[0],at:0,Z:null};used.push(asUsed(b,g.d));got.push(b);sum+=bv;
    }
    sum/=want.length;sum+=.3*new Set(used.map(u=>u.clip)).size/Math.min(G.length,live().length);
    if(sum>top){top=sum;best=got}
  }
  want.forEach((g,i)=>g.s.forEach(s=>{s.clip=best[i].c.id;s.at=best[i].at+(s.a-g.s[0].a)}));
}
// Eine einzelne Szene neu besetzen
function pick(d,prev,used,e=.6){
  const x=shotsOf(d,ranker()),U=used.filter(u=>u!==prev).concat(prev||[]).map(u=>({clip:u.clip,at:u.at,d:u.b?u.b-u.a:d}));let b=null,bs=-1e9;
  for(const s of x){const v=fit(s,e,U,false,live().length>1)+Math.random()*.35;if(v>bs){bs=v;b=s}}
  return b?{clip:b.c.id,at:b.at}:{clip:(live()[0]||{}).id||'',at:0};
}
// Läuft die Aufnahme der vorigen Szene hier ohne Sprung weiter?
const endOf=s=>{const m=M.get(s.clip);return m?clipT(s,s.b,m.dur):s.at};
const isTake=(s,p)=>!!(p&&s.take&&s.clip===p.clip&&Math.abs(s.at-endOf(p))<.12);
// Nach Tempo-Effekten den Anschluss wieder genau herstellen
function chain(L=S.scenes){L.forEach((s,i)=>{const p=L[i-1],m=M.get(s.clip);if(p&&m&&s.take&&!s.lock&&s.clip===p.clip)s.at=clamp(endOf(p),0,Math.max(0,m.dur-(s.b-s.a)-.05))})}

/* ---------- Mischungen: welche Effekte und Übergänge die Automatik nimmt (Name*Gewicht) ---------- */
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
// Auf dem Abschnittsanfang ein kräftiger Übergang, dazwischen wenige, die sich durchs Video ziehen
const ACCENT=['cflash','flash','burn','strobo','wipeglow','glowx','leak','glitch','spin'],BUSY=['triple','split','quad','grid4','grid9','clone','slice','mirror','prism','sort','strips','tiles','selfdouble','popart','diag','frame','radial','laser'];
const SOFT='push*3 pull*3 breathe*2 hand*2 glow*2 slowmo*2 dream trails leak',PUNCH='basszoom*3 snap*2 push*2 pump*2 rgb glow';
let palette=[];const trList=()=>S.trPool.length?S.trPool:(packOf()[3]||PACKS[0][3]).split(' ');
function newPalette(){const L=trList().filter(x=>!ACCENT.includes(x.split('*')[0])),o=[];while(L.length&&o.length<4){const x=drawLot(L,o);if(!x)break;o.push(x)}palette=o}
function autoTr(out,s){
  const p=out[out.length-1];if(!p||s&&isTake(s,p)||Math.random()>=S.trRate)return 'cut';
  if(!flowing()||S.trPool.length||!palette.length)return lot(trList(),out,'tr')||'cut';
  const hard=trList().filter(x=>ACCENT.includes(x.split('*')[0]));return s&&s.big&&hard.length?lot(hard,out,'tr'):drawLot(palette,[p.tr])||palette[0];
}
function autoFx(out,s){
  const own=S.pack==='own',L=own?S.pool:packOf()[2].split(' '),p=out[out.length-1];let fx='none';
  if(L.length&&flowing()&&s&&isTake(s,p))fx=S.fxRate>0&&!own?lot(PUNCH.split(' '),out,'fx'):'none'; // die Schläge vor dem nächsten Abschnitt
  else if(Math.random()<S.fxRate){const d=s?s.b-s.a:0,soft=s&&s.calm&&!own?SOFT.split(' '):L,free=d>2.2&&!own&&flowing()?soft.filter(x=>!BUSY.includes(x.split('*')[0])):soft;fx=lot(free.length?free:L,out,'fx')}
  return {fx:fx||'none'};
}
const retr=()=>{newPalette();S.scenes.forEach((s,i)=>{if(!s.lock)s.tr=autoTr(S.scenes.slice(0,i),s)})};
const refx=()=>{newPalette();S.scenes.forEach((s,i)=>{if(!s.lock)Object.assign(s,autoFx(S.scenes.slice(0,i),s));chain(S.scenes.slice(Math.max(0,i),i+2));if(!s.lock)s.tr=autoTr(S.scenes.slice(0,i),s)})};
// neu=true mischt alles außer gesperrten Szenen neu, sonst bleiben vorhandene Szenen erhalten
function cutScenes(neu){
  if(!A)return;const old=S.scenes;if(neu&&!old.some(s=>s.lock)||!S.seed)S.seed=1+Math.floor(Math.random()*1e9);
  if(neu||!palette.length)newPalette();
  const fresh=new Set(),B=bounds(),keep=new Map();
  // gesperrte Szenen bleiben an ihrer Stelle im Video, auch wenn der neue Schnitt mehr oder weniger Szenen hat
  if(neu)for(const o of old)if(o.lock){let k=0;B.forEach((n,i)=>{if(Math.abs(n.a-o.a)<Math.abs(B[k].a-o.a))k=i});if(!keep.has(k))keep.set(k,o)}
  const out=B.map((n,i)=>{const o=neu?keep.get(i):old[i],m=o&&live().some(c=>c.id===o.clip)&&M.get(o.clip);if(m&&(!neu||o.lock))return {...o,...n,at:clamp(o.at,0,Math.max(0,m.dur-(n.b-n.a)-.05))};const s={...n,clip:'',at:0,fx:'none',tr:'cut',lock:false};fresh.add(s);return s});
  plan(out);
  out.forEach((s,i)=>{const p=out[i-1],was=out.slice(0,i);if(fresh.has(s))Object.assign(s,autoFx(was,s));chain(out.slice(Math.max(0,i-1),i+1));if(!s.lock&&(fresh.has(s)||i&&s.tr==='cut'&&p.clip!==s.clip))s.tr=autoTr(was,s)});
  S.scenes=out;sel=clamp(sel,0,Math.max(0,out.length-1));
}
