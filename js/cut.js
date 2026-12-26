/* Schnitt: Clips ansehen, dem Aufbau des Songs folgen und daraus eine fließende Schnittfolge machen.
   Grundsätze: Einstellungen stehen lange genug, dass man die Bewegung sieht. Kommt ein Clip wieder, läuft er weiter statt zu springen.
   Schnelle Schläge entstehen durch Effekte auf derselben laufenden Aufnahme, nicht durch noch mehr Clips. */

/* ---------- Clips ansehen: wie gut, wie bewegt, welches Bild ---------- */
const LW=36,LH=64;
// Kleines Graubild ohne Helligkeit und Kontrast, damit Lichtblitze nicht als Bewegung zählen
function glance(img,iw,ih,t,cv){
  const c=cv.getContext('2d',{willReadFrequently:true});cover(c,img,iw,ih,LW,LH);const d=c.getImageData(0,0,LW,LH).data,g=new Float32Array(144),f=new Float32Array(LW*LH);let r=0,b=0,sat=0;
  for(let y=0;y<LH;y++)for(let x=0;x<LW;x++){const i=(y*LW+x)*4;const l=(d[i]*.3+d[i+1]*.59+d[i+2]*.11)/255;f[y*LW+x]=l;g[(y>>2)*9+(x>>2)]+=l/16;r+=d[i];b+=d[i+2];sat+=Math.max(d[i],d[i+1],d[i+2])-Math.min(d[i],d[i+1],d[i+2])}
  let m=0,v=0;for(const x of g)m+=x/144;for(const x of g)v+=(x-m)**2/144;const sd=Math.sqrt(v);for(let i=0;i<144;i++)g[i]=(g[i]-m)/Math.max(.02,sd);
  return {t,g,m,sd,sat:sat/(LW*LH*255),score:gradeOf(d),mo:0,cut:false,f};
}
// Wohin schwenkt das Bild? Verschiebung zwischen zwei Graubildern, in Bildbreiten je Sekunde
function drift(a,b,dt){
  const R=4,Y=[];let best=-2,bx=0,by=0;const co=(dx,dy)=>{let s=0,aa=0,bb=0,ma=0,mb=0,n=0;for(let y=R;y<LH-R;y+=2)for(let x=R;x<LW-R;x+=2){const p=a[y*LW+x],q=b[(y+dy)*LW+x+dx];ma+=p;mb+=q;aa+=p*p;bb+=q*q;s+=p*q;n++}return (s-ma*mb/n)/Math.sqrt(Math.max(1e-6,(aa-ma*ma/n)*(bb-mb*mb/n)))};
  const zero=co(0,0);for(let dy=-R;dy<=R;dy++)for(let dx=-R;dx<=R;dx++){const c=co(dx,dy);if(c>best){best=c;bx=dx;by=dy}}
  return best>.6&&best>zero+.03?[bx/LW/dt,by/LW/dt]:[0,0];
}
const same=(a,b)=>{let s=0;for(let i=0;i<144;i++)s+=a.g[i]*b.g[i];return clamp(s/144,-1,1)};
// Bewegung je Zehntelsekunde und harte Schnitte im Clip selbst
function motion(L){
  for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],dt=Math.max(.03,b.t-a.t),dark=a.m<.05||b.m<.05||a.sd<.03||b.sd<.03,s=same(a,b);b.mo=dark?0:clamp((1-s)/dt*.1,0,1);
    if(!dark&&dt<.5&&s<.3&&(i<2||same(L[Math.max(0,i-2)],a)>.7)&&(i+1>=L.length||same(b,L[i+1])>.7)){b.cut=true;b.mo=0}
    [b.vx,b.vy]=dark||b.cut||dt>.5?[0,0]:drift(a.f,b.f,dt)}
  for(const x of L)delete x.f;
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
function lookOfThumbs(m){const cv=newCanvas(LW,LH);return m.look=m.thumbs.map(x=>({...glance(x.cv,TW,TH,x.t,cv),f:null,mo:-1}))}

/* ---------- Aufbau: wo wird geschnitten? ---------- */
// Tempo der Automatik: wie lange eine Einstellung im Mittel steht (Faktor), wie oft kurze Salven kommen
const FLOW={flow:[1,.3],ruhig:[1.7,0],flott:[.72,.6]};
const flowing=()=>!!FLOW[S.cut];
const dice=n=>()=>{n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const live=()=>S.clips.filter(c=>!c.off&&M.has(c.id));
/* Sucht die beste Folge von Schnitten für genau diesen Song (dynamische Programmierung).
   Punkte gibt es für betonte Schläge, Taktanfänge, Abschnittswechsel, Drops und neue Songzeilen.
   Abzug gibt es, wenn eine Einstellung nicht zur Energie der Stelle passt. */
function songCuts(){
  const p=beat(),rnd=dice((S.seed||1)|0),[len,burst]=FLOW[S.cut],k=p*4>2.4?.5:p*4<1.2?2:1,D=A.drops||[],ref=A.ref||0,mod=(x,n)=>((x%n)+n)%n;
  const h0=Math.ceil((S.start-S.phase)/p*2-.04),h1=Math.floor((S.start+S.len-S.phase)/p*2),at=h=>S.phase+h*p/2-S.start,N=h1-h0+1;if(N<3||!A.acc)return [];
  const top=Math.max(.05,...A.nov.slice(Math.max(0,h0>>1),(h1>>1)+1)),near=[...A.acc.slice(Math.max(0,h0*2),h1*2+1)],mid=near.length?near.reduce((a,x)=>a+x,0)/near.length:.3;
  const lines=S.lines.filter(l=>l.t!=null).map(l=>l.t-S.start),salve=[];
  // Salven: die letzten Schläge vor einem Drop, manchmal auch vor einem neuen Achttakter
  for(let b=Math.floor(h0/2);b<=h1/2+4;b++){const drop=D.includes(b);if(drop?S.cut!=='ruhig'&&A.en[b-1]!=null:mod(b-ref,16)===0&&rnd()<burst){const n=(drop?4:2)*(k>1?2:1);salve.push([b-n,b])}}
  const inSalve=b=>salve.some(([a,z])=>b>=a&&b<z);
  // Jeder Achttakter erzählt etwas: lang anfangen und zum Ende dichter werden, mal mehr, mal weniger
  const SH=[[1.35,1,.85,.5],[1.8,1.8,1,.5],[1,1,.55,.55],[1.3,.6,1.3,.6],[1.1,1.1,1.1,1.1]],shape=Array.from({length:7},()=>SH[Math.floor(rnd()*SH.length)]);
  const val=[],want=[],jit=[];
  for(let i=0;i<N;i++){
    const h=h0+i,b=h/2,half=h%2!==0,q=Math.floor(b),acc=A.acc[Math.round(h*2)]||0,m=mod(b-ref,16);
    let v=1.5*(acc-mid)/Math.max(.1,mid)*.5;
    v+=half?-1.3:m===0?1.5:m===8?1:m%4===0?.65:m%2===0?.15:-.45;
    if(!half){v+=1.2*(A.nov[q]||0)/top*(m%4===0?1:.3);if(D.includes(b))v+=8}
    if(lines.some(t=>Math.abs(t-at(h))<p*.3))v+=.5;
    if(inSalve(b))v+=half?-.6:1.4;if(salve.some(([a])=>a===b))v+=1.2;
    val.push(v);jit.push((rnd()-.5)*.7);
    const e=A.en[q]??.6;want.push(inSalve(b)?1:(e<.3?8:e<.55?6:e<.8?4.6:3.6)*len*k*(D.includes(b)?1.2:1)*shape[Math.floor((b-ref)/16+99)%shape.length][Math.floor(m/4)]);
  }
  const first=at(h0)<.05?0:-1,best=Array(N).fill(-1e9),from=Array(N).fill(-1),L=(i,j)=>i<0?(at(h0+j)/p):(j-i)/2,pen=(l,w)=>1.5*Math.log2(l/w)**2;
  for(let j=0;j<N;j++){
    if(at(h0+j)<Math.min(.6,p*1.5)||at(h0+j)>S.len-Math.min(.9,p*2-.05))continue;
    for(let i=-1;i<j;i++){
      if(i>=0&&best[i]<-1e8)continue;const l=L(i,j);if(l>20*k)continue;if(i>=0&&l<1)continue;
      const w=i<0?want[0]:want[i],s=(i<0?0:best[i])+val[j]+jit[j]-pen(l,w);if(s>best[j]){best[j]=s;from[j]=i}
    }
  }
  let end=-1,top2=-pen(S.len/p,want[0]);for(let i=0;i<N;i++)if(best[i]>-1e8){const s=best[i]-pen(Math.max(.5,(S.len-at(h0+i))/p),want[i])*.6;if(s>top2){top2=s;end=i}}
  const out=[];for(let i=end;i>=0;i=from[i]){const h=h0+i,b=h/2,m=mod(b-ref,16);out.unshift({t:at(h),take:salve.some(([a,z])=>b>a&&b<z),drop:D.includes(b),big:D.includes(b)||m===0||(A.nov[Math.floor(b)]||0)/top>.75&&m%4===0,calm:(A.en[Math.floor(b)]??1)<.3,e:A.en[Math.floor(b)]})}
  return out;
}
// Liste der Szenen: a, b, take (Aufnahme läuft weiter), big (Anfang eines Abschnitts), drop, e (Energie 0 bis 1)
function bounds(){
  const p=beat(),b0=Math.ceil((S.start-S.phase)/p-.02),at=b=>S.phase+b*p-S.start,add=(b,x)=>{const t=at(b);if(t>.25&&t<S.len-.2)cuts.push({t,...x})},q0=Math.max(0,Math.round((S.start-S.phase)/p));
  const cuts=[{t:0,big:true,drop:(A.drops||[]).includes(q0)&&Math.abs(at(q0))<p*.5,e:(A.en||[])[q0],calm:((A.en||[])[q0]??1)<.3}];
  if(flowing())cuts.push(...songCuts());
  else if(S.cut==='mix'){for(let b=b0,i=0;at(b)<S.len;b+=[2,2,1,1,2,4,2,1,1][i++%9])add(b,{})} // nur noch für ältere Projekte
  else for(let b=b0;at(b)<S.len;b++)if((((b-A.bar)%S.cut)+S.cut)%S.cut===0)add(b,{big:(((b-A.bar)%16)+16)%16===0});
  // Kein Clip ist lang genug? Dann die Szene auf einem Schlag teilen
  const longest=Math.max(p,...live().map(c=>M.get(c.id).dur-.1)),out=[];
  cuts.forEach((c,i)=>{const e=i+1<cuts.length?cuts[i+1].t:S.len,parts=Math.max(1,Math.ceil((e-c.t)/longest-.01));let a=c.t;
    for(let j=1;j<=parts;j++){let z=j===parts?e:c.t+(e-c.t)*j/parts;if(j<parts){const s=at(Math.round((z+S.start-S.phase)/p));if(s-a>.2&&s<e-.2)z=s}out.push({a,b:z,take:j===1&&!!c.take,big:j===1&&!!c.big,drop:j===1&&!!c.drop,calm:!!c.calm,e:c.e});a=z}});
  for(const s of out){if(s.e==null)s.e=(A.en||[])[Math.round((s.a+S.start-S.phase)/p)]??.6;s.e=s.drop?1:clamp(.2+.65*s.e,0,.9)}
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
      const lead=Math.min(.2,max),at=n>1?lead+(max-lead)*i/(n-1):0;if((c.ban||[]).some(([a,b])=>at<b&&at+d>a))continue;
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
  want.forEach((g,i)=>{g.s.forEach(s=>{s.clip=best[i].c.id;s.at=best[i].at+(s.a-g.s[0].a)});g.s[0].solo=g.s.length===1});
}
// Eine einzelne Szene neu besetzen
function pick(d,prev,used,e=.6){
  const x=shotsOf(d,ranker()),U=used.filter(u=>u!==prev).concat(prev||[]).map(u=>({clip:u.clip,at:u.at,d:u.b?u.b-u.a:d}));let b=null,bs=-1e9;
  for(const s of x){const v=fit(s,e,U,false,live().length>1)+Math.random()*.35;if(v>bs){bs=v;b=s}}
  return b?{clip:b.c.id,at:b.at}:{clip:(live()[0]||{}).id||'',at:0};
}
// Verschiebt die Stelle im Clip ein wenig, bis die Bewegungen (Hand hoch, Kopfnicken, Schwenk) auf den betonten Schlägen landen
function onBeat(L){
  const s=L[0],m=M.get(s.clip);if(!m||!m.look||!A.acc)return;
  const K=m.look.filter(x=>x.mo>=0),p=beat(),end=L[L.length-1].b,B=[];if(K.length<6)return;
  for(let b=Math.ceil((s.a+S.start-S.phase)/p-.05);;b++){const t=S.phase+b*p-S.start;if(t>end-.05)break;if(t>=s.a-.02)B.push([t,(A.acc[b*4]||.1)*(t<s.a+.05?1.4:1)])}
  const mo=x=>{let i=K.findIndex(k=>k.t>=x);if(i<0)i=K.length-1;const a=K[Math.max(0,i-1)],b=K[i],f=b.t>a.t?clamp((x-a.t)/(b.t-a.t),0,1):0;return a.mo+(b.mo-a.mo)*f},top=Math.max(.02,...K.map(k=>k.mo)),c=S.clips.find(c=>c.id===s.clip)||{},len=end-s.a,at0=s.at,max=Math.max(0,m.dur-spanOf(s)-(len-(s.b-s.a))-.05);
  let best=-1e9,to=at0;
  for(let d=-.4;d<=.401;d+=.04){const at=at0+d;if(at<0||at>max||(c.ban||[]).some(([a,b])=>at<b&&at+len>a))continue;const x={...s,at};let v=-.25*Math.abs(d);
    for(const [t,w] of B){const y=t<=s.b?clipT(x,t,m.dur):clipT(x,s.b,m.dur)+t-s.b;v+=w*(mo(y)-.5*mo(y-.17)-.5*mo(y+.17))/top}
    if(v>best){best=v;to=at}}
  L.forEach(q=>q.at=to+(q.at-at0));
}
// Läuft die Aufnahme der vorigen Szene hier ohne Sprung weiter?
const endOf=s=>{const m=M.get(s.clip);return m?clipT(s,s.b,m.dur):s.at};
const isTake=(s,p)=>!!(p&&s.take&&s.clip===p.clip&&Math.abs(s.at-endOf(p))<.12);
// Nach Tempo-Effekten den Anschluss wieder genau herstellen
function chain(L=S.scenes){L.forEach((s,i)=>{const p=L[i-1],m=M.get(s.clip);if(p&&m&&s.take&&!s.lock&&s.clip===p.clip)s.at=clamp(endOf(p),0,Math.max(0,m.dur-(s.b-s.a)-.05))})}

/* ---------- Mischungen: welche Effekte und Übergänge die Automatik nimmt (Name*Gewicht) ---------- */
const PACKS=[
  ['mix','Bunt gemischt','basszoom*4 push*3 pull*2 pump*2 shake*2 rgb*2 chroma*2 glitch*2 glow*2 trails*2 mirror triple split prism laser aura outline duo fisheye echo radial vhs orbit snap*2 clone leak edges sort slice hand*2 stretch','whipl*2 whipr*2 whipu*2 whipd zoomin*3 zoomout*2 cflash*2 flash glitch*2 rgbslide*2 spin*2 burn*2 slidel slideu split shake*2 cover turn mirror wipeglow*2 blur roll luma rip punchin*3 lens*3 whipspin*2 swing*2 cube shutter*2 flashzoom*3 shock*2 ghostx throw*2 dreher leak glowx tear*3 fetzen*2 shards*3 hole*2 slash*3 claw*2 crumple shred peel zip burnhole*2 kachel3d'],
  ['club','Club','basszoom*4 pump*3 push*2 laser*2 lighttunnel*2 aura*2 glow*3 trails*2 disco cstrobe duo*2 duopink camflash radial*2 spot rays prism mirror quad outline*2 colorburn','cflash*3 zoomin*3 zoomout*2 whipl*2 whipr*2 whipu*2 glowx*2 wipeglow*3 rgbslide*2 flash spin luma mirror*2 circle leak punchin*3 lens*3 flashzoom*4 shock*3 swing whipspin*2 ghostx throw shards*3 slash*3 hole*2 tear*2 kachel3d*2 burnhole'],
  ['hart','Hart','shake*3 vib*2 snap*3 glitch*3 blocks*2 datamosh*2 channel*2 chroma*2 roll*2 bulge*2 stretch*2 negflash xray sort signal silhouette slice*2 shift shatter spinblur strobe','glitch*3 shake*3 strobo*2 blocks*2 rgbslide*2 tv mosh*2 flash whipd*2 whipl whipr zoomin*2 split*2 tiles punchin*3 shutter*3 flashzoom*3 shock*3 whipspin*2 throw*2 lens tear*4 shards*4 claw*4 hole*3 slash*3 fetzen*3 burnhole*2 shred crumple'],
  ['traum','Weich','breathe*3 dream*3 glow*2 leak*2 ghost*2 echo double*2 sweep*2 push*2 pull*2 hand*2 shutter orbit anamorph liquid tiltshift selfdouble slowmo*2','fade*3 blur*3 leak*2 luma*2 dissolve*2 liquid*2 glowx*2 zoomin circle ghostx*3 lens'],
  ['retro','Retro','vhs*3 crt*2 film8*3 dust*2 camcorder*2 digicam*2 tvon misprint*2 projector strip polaroid leak filmburn rgb hand*2','tv*2 burn*3 roll*3 flash pixel*2 leak*2 fade black slidel whipu burnhole*3 peel*2 tear*2 crumple zip'],
  ['grafik','Grafik','newsprint*3 edges*2 comic*2 sketch copy*2 paperrip*2 lines topo duo*2 duoice popart*2 frame split*2 triple grid4 chalk diag strips outline','rip*3 split*2 tiles wipeglow bars*2 cover*2 blinds clock tear*3 fetzen*4 crumple*2 peel*2 shred*2 zip*2 hole*2'],
  ['tempo','Tempo','ramp*3 stutter*3 rewind*2 stopmo*2 skip*2 slowmo*2 fast*2 basszoom*2 snap push motion*2','whipl*2 whipr*2 whipu*2 whipd*2 zoomin*2 zoomout*2 spin*2 warp shake roll punchin*3 lens*3 whipspin*3 swing*2 cube*2 shutter*2 throw*2 dreher slash*3 shards*2 tear*2 kachel3d*2 claw'],
  ['clean','Schlicht','push*3 pull*3 basszoom pump hand*2 breathe*2','fade*3 blur*2 slidel slideu zoomin cover wipe'],
  ['own','Eigene Auswahl','','']];
const drawLot=(list,not)=>{const o=list.map(x=>x.split('*')).map(([i,w])=>[i,+w||1]).filter(x=>!not.includes(x[0]));let r=Math.random()*o.reduce((a,x)=>a+x[1],0);for(const x of o)if((r-=x[1])<0)return x[0];return null};
const lot=(L,out,k)=>drawLot(L,L.length>1?out.map(x=>x[k]).filter(v=>v&&v!=='none'&&v!=='cut').slice(-Math.min(9,Math.ceil(L.length*.45))):[]); // nicht so schnell wiederholen
const packOf=()=>PACKS.find(x=>x[0]===S.pack)||PACKS[0];
/* Übergänge nach Anlass: am Drop der härteste, am Abschnittsanfang ein kräftiger, sonst in Richtung der Bewegung im Bild.
   Dazwischen ziehen sich wenige Motive durchs Video, damit es wie aus einem Guss wirkt. */
const DROPTR=['shards','tear','hole','flashzoom','punchin','shock','lens','glitch','strobo'],BIGTR=['tear','fetzen','shards','slash','claw','hole','burnhole','crumple','kachel3d','lens','swing','whipspin','cube','flashzoom','shutter','punchin','spin','burn','cflash','wipeglow'],CALMTR=['blur','glowx','leak','luma','ghostx','fade','dissolve'],BRIGHTTR=['luma','glowx','flash','cflash','flashzoom'];
const BUSY=['triple','split','quad','grid4','grid9','clone','slice','mirror','prism','sort','strips','tiles','selfdouble','popart','diag','frame','radial','laser'];
const MOVEFX=['push','pull','pump','basszoom','snap','hand','orbit','breathe','spinblur','shake','vib','stretch','bulge','roll','fisheye','anamorph',...BUSY];
const SOFT='push*3 pull*3 breathe*2 hand*2 glow*2 dream trails leak',PUNCH='rgb*3 glow*2 chroma*2 none*4 trails';
let palette=[],fxPal=[];const trList=()=>S.trPool.length?S.trPool:(packOf()[3]||PACKS[0][3]).split(' '),nam=x=>x.split('*')[0];
const deal=(L,n)=>{const o=[];while(o.length<n){const x=drawLot(L,o);if(!x)break;o.push(x)}return o};
function newPalette(){const L=trList().filter(x=>!DROPTR.includes(nam(x))&&!/^whip[lrud]$/.test(nam(x)));palette=deal(L.length>1?L:trList(),6);const F=S.pack==='own'?S.pool:(packOf()[2]||'').split(' ').filter(Boolean);fxPal=deal(F.filter(x=>!BUSY.includes(nam(x))),7).concat(deal(F.filter(x=>BUSY.includes(nam(x))),1))}
// Schwenk und Helligkeit im Clip rund um eine Stelle
function motionAt(s,t){const m=M.get(s.clip);if(!m||!m.look)return null;const x=clipT(s,t,m.dur),L=m.look.filter(k=>Math.abs(k.t-x)<.4);if(!L.length)return null;const v=k=>L.reduce((a,q)=>a+(q[k]||0),0)/L.length;return {x:v('vx'),y:v('vy'),m:v('m')}}
function autoTr(out,s){
  const p=out[out.length-1];if(!p||s&&isTake(s,p)||Math.random()>=S.trRate)return 'cut';
  if(!flowing()||S.trPool.length||!s)return lot(trList(),out,'tr')||'cut';
  if(!palette.length)newPalette();
  const have=trList(),not=out.map(x=>x.tr).filter(x=>x&&x!=='cut').slice(-5),from=L=>{const h=have.filter(x=>L.includes(nam(x)));return drawLot(h,not)};let x=null;
  if(s.drop)x=from(DROPTR);
  if(!x&&s.big)x=from(BIGTR);
  if(!x&&s.calm)x=from(CALMTR);
  if(!x){const a=motionAt(p,p.b-.1),b=motionAt(s,s.a+.1),vx=(a?a.x:0)+.6*(b?b.x:0),vy=(a?a.y:0)+.6*(b?b.y:0);
    if(Math.hypot(vx,vy)>.25&&!/^whip/.test(p.tr||'')){const id=Math.abs(vx)>Math.abs(vy)?(vx<0?'whipl':'whipr'):(vy<0?'whipu':'whipd');if(have.some(h=>nam(h)===id)&&p.tr!==id)x=id}
    if(!x&&a&&b&&Math.max(a.m,b.m)>.62)x=from(BRIGHTTR)}
  return x||drawLot(palette,not)||drawLot(palette,[p.tr])||palette[0]||'cut';
}
// Bildeffekt, Kamera und Tempo einer Szene. Es arbeitet immer nur eins davon mit starker Bewegung
function autoFx(out,s){
  const own=S.pack==='own',L=own?S.pool:packOf()[2].split(' '),p=out[out.length-1],flow=flowing()&&s,take=s&&isTake(s,p),last=k=>out.slice(-2).map(x=>x[k]);let fx='none';
  if(L.length&&flow&&take)fx=S.fxRate>0&&!own?lot(PUNCH.split(' '),out,'fx'):'none'; // die Schläge vor dem nächsten Abschnitt
  else if(Math.random()<S.fxRate*(flow&&!own?s.drop?1.5:.8:1)){const d=s?s.b-s.a:0;if(flow&&!fxPal.length)newPalette();const soft=s&&s.calm&&!own?SOFT.split(' '):flow&&fxPal.length?fxPal:L,free=!own&&flow&&(d>2.2||s.drop||s.big||out.slice(-10).some(x=>BUSY.includes(x.fx)))?soft.filter(x=>!BUSY.includes(nam(x))):soft;fx=flow&&!s.calm?drawLot(free,last('fx'))||drawLot(free,[]):lot(free.length?free:L,out,'fx')}
  fx=fx||'none';if(!flow)return {fx,cam:'',v:''};
  const d=s.b-s.a,still=MOVEFX.includes(fx)||SPAN[fx],beats=d/beat();
  const cam=still?'':take||s.solo===false?'steps':s.calm?drawLot(['drift*3','away*2'],[]):drawLot(s.drop?['punch*3','bounce*2','sway']:beats>=3?['punch*3','sway*3','bounce*2','steps*2','drift*2','away']:['away*2','drift*2','bounce'],last('cam'));
  const v=take||s.solo===false||SPAN[fx]||d<beat()*2.6||d<.9?'':s.calm?'soft':Math.random()<(s.drop?.95:.7)?'hit':'';
  return {fx,cam:cam||'',v,n0:take?(p.n0||0)+1:0};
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
  out.forEach((s,i)=>{const p=out[i-1],was=out.slice(0,i);if(fresh.has(s)){Object.assign(s,autoFx(was,s));if(flowing()&&!isTake(s,p)){const g=[s];for(let j=i+1;j<out.length&&out[j].take&&fresh.has(out[j])&&out[j].clip===s.clip;j++)g.push(out[j]);onBeat(g)}}chain(out.slice(Math.max(0,i-1),i+1));if(!s.lock&&(fresh.has(s)||i&&s.tr==='cut'&&p.clip!==s.clip))s.tr=autoTr(was,s)});
  S.scenes=out;sel=clamp(sel,0,Math.max(0,out.length-1));
}
