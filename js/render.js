/* Bild zeichnen: Vorschau und fertiges Video laufen durch dieselbe Funktion */
const W=1080,H=1920;
const FLASHY=['strobe','camflash','paparazzi','photo','flicker','cstrobe','negflash','xray','expo','grid9'];
function makeStage(cv){
  const w=cv.width,h=cv.height,raw=newCanvas(w,h);
  return {cv,w,h,k:w/W,c:cv.getContext('2d',{alpha:false}),raw,rc:raw.getContext('2d',{alpha:false}),raw2:null,bank:[],sk:'',hk:null,gl:makeGL(w,h),at:0};
}
/* Tempo-Effekte: welche Stelle im Clip gehört zur Videozeit t? */
const SPAN={slowmo:.45,fast:2.2,ramp:1.175};
/* Velocity: kommt mit Schwung aus dem Schnitt, bremst auf dem Schlag ab und zieht zum nächsten Schnitt wieder an.
   Tempo r(a)=lo+k1*e^(-a/T)+k2*e^(-(d-a)/T), dazu die Stelle im Clip als Integral */
const VEL={hit:[.72,1.5,1.9],soft:[.7,.5,.5]},VT=.15;
const velOf=sc=>!SPAN[sc.fx]&&!['stopmo','skip','stutter','rewind','freeze'].includes(sc.fx)&&VEL[sc.v]||null;
const velX=([lo,p,q],a,d)=>lo*a+p*VT*(1-Math.exp(-a/VT))+q*VT*(Math.exp((a-d)/VT)-Math.exp(-d/VT));
const spanOf=sc=>{const d=sc.b-sc.a,v=velOf(sc);return v?velX(v,d,d):d*(SPAN[sc.fx]||1)};
function clipT(sc,t,dur){
  const d=sc.b-sc.a,a=clamp(t-sc.a,0,d),at=Math.max(0,Math.min(sc.at,dur-spanOf(sc)-.05)),v=velOf(sc),pre=Math.min(0,t-sc.a)*clipRate(sc,sc.a); // im Übergang läuft die neue Szene schon vor ihrem Schlag an
  const x=v?velX(v,a,d):sc.fx==='slowmo'?a*.45:sc.fx==='fast'?a*2.2:sc.fx==='ramp'?(a<d/2?a*2:d+(a-d/2)*.35):a;return clamp(at+x+pre,0,Math.max(0,dur-.05));
}
function clipRate(sc,t){const v=velOf(sc),d=sc.b-sc.a,a=clamp(t-sc.a,0,d);return v?v[0]+v[1]*Math.exp(-a/VT)+v[2]*Math.exp((a-d)/VT):sc.fx==='slowmo'?.45:sc.fx==='fast'?2.2:sc.fx==='ramp'?(a<d/2?2:.35):1}
// Effekt und Übergang einer Szene vorbereiten. true, wenn dabei etwas zu tun war
const fxId=s=>fxOf(s.fx)&&!HOLD.includes(s.fx)?s.fx:'none';
const warmScene=(g,sc)=>{if(!g.gl||g.gl.lost()||!sc)return false;try{if(S.black&&S.black.n&&trOf(S.black.in))g.gl.warm('t',S.black.in);const a=g.gl.warm('f',fxId(sc)),b=hasTr(sc)&&g.gl.warm('t',sc.tr);return a||b}catch(_){return false}};
/* Übergänge: Dauer, und wie die vorige Szene dabei weiterläuft */
const hasTr=sc=>!!(sc&&sc.a>.01&&sc.tr&&sc.tr!=='cut'&&trOf(sc.tr));
const TRLONG=['tear','fetzen','shards','hole','slash','claw','crumple','shred','peel','zip','burnhole','kachel3d'];
// Der Übergang holt vor dem Schlag Schwung, der Bildwechsel sitzt genau auf dem Schlag, danach läuft er aus
const trLen=(S,sc)=>Math.min((sc.b-sc.a)*.6,(S.trLen||.36)*(sc.big?1.25:1)*(TRLONG.includes(sc.tr)?1.85:1)); // Reißen und Splittern braucht etwas länger, um zu wirken
const trPre=(S,sc,p)=>hasTr(sc)?Math.min(trLen(S,sc)*(TRLONG.includes(sc.tr)?.36:.45),p?(p.b-p.a)*.4:9):0;
const TRHIT={flash:.3,cflash:.3,shake:.35,tv:.35,luma:.4,burn:.45,tear:.42,fetzen:.45,shards:.4,hole:.42,slash:.42,claw:.45,crumple:.5,shred:.42,zip:.42,burnhole:.45,kachel3d:.5},TRSOFT=['fade','blur','leak','dissolve','luma','glowx','black','burn','liquid'];
function trX(S,sc,t,p){
  if(!hasTr(sc))return null;const L=trLen(S,sc),v=trPre(S,sc,p),q=t-sc.a;if(q<-v-1e-6||q>=L-v)return null;
  const h=TRHIT[sc.tr]||.5,z=TRSOFT.includes(sc.tr)?1.25:1.9;return clamp(q<-1e-6?h*Math.max(0,1+q/v)**z:h+(1-h)*(1-(1-q/(L-v))**(TRLONG.includes(sc.tr)?1.15:z)),0,.999);
}
// Welche Szene ist bei t zu sehen? Beim Abspielen gehört der Anlauf eines Übergangs schon zur neuen Szene
function sceneAt(t,live){const L=S.scenes;let i=L.findIndex(s=>t<s.b-1e-6);if(i<0)i=L.length-1;const n=L[i+1];return live&&n&&t>=n.a-trPre(S,n,L[i])-1e-6?i+1:i}
/* Kamera im Takt: Zoom, Verschiebung und Drehung, die auf den Schlägen des Songs sitzen */
const CAMS=['punch','steps','sway','bounce','drift','away'];
function camAt(S,A,sc,t){
  const o=[1,0,0,0],k=S.cam??.8;if(!sc||!sc.cam||!k||!A)return o;
  const p=60/S.bpm,g=(t+S.start-S.phase)/p,b=Math.floor(g+.001),f=clamp(g-b,0,1)*p,n=Math.max(0,b-Math.round((sc.a+S.start-S.phase)/p)),d=sc.b-sc.a,u=clamp((t-sc.a)/d,0,1),w=k*(.45+.55*(A.pw?A.pw[b]||0:1));
  const go=Math.exp(-f/.045),sp=Math.exp(-f/.11)*Math.cos(f*17),odd=n%2?1:-1; // go: schnell hin, sp: federt nach
  switch(sc.cam){
    case 'punch':{const a=n%2,c=a?1-go:n?go:0;o[0]=1.01+.17*w*c+.02*u;break}
    case 'steps':{const i=n+(sc.n0||0),m=Math.min(i,4),r=Math.min(Math.max(0,i-1),4);o[0]=1.01+.085*k*(i?r+(m-r)*(1-sp*.9):0);break} // n0: Salve läuft über mehrere Szenen weiter
    case 'sway':{const a=n?-odd*sp:0;o[0]=1.1;o[3]=.036*w*(odd*(n?1:u)+a*2*(n?1:0));o[1]=.022*w*odd*(1-(n?sp:1));break}
    case 'bounce':{const s=n||t-sc.a<p?Math.exp(-f/.12):0;o[0]=1.05+.05*w*s;o[2]=.03*w*s*Math.cos(f*13);break}
    case 'drift':o[0]=1.01+.13*k*u*u*(3-2*u);break;
    case 'away':o[0]=1.01+.13*k*(1-u)**2;break;
  }
  return o;
}
const outT=(sc,t,dur)=>clamp(clipT(sc,sc.b,dur)+(t-sc.b)*clipRate(sc,sc.b-.001),0,Math.max(0,dur-.05));
const oldT=(sc,t,dur)=>t<sc.b?clipT(sc,t,dur):outT(sc,t,dur);
const outRuns=sc=>sc.fx!=='rewind'&&sc.fx!=='freeze';
// Standbilder, Ruckeln, Stottern und Zurückspulen. Gibt das Bild zurück, das wirklich gezeigt wird
function timeTrick(g,sc,age,d,beat,img){
  const f=sc?sc.fx:'none',take=()=>{if(img)cover(g.rc,img.src,img.w,img.h,g.w,g.h)},store=i=>{const o=g.bank[i]||(g.bank[i]={cv:newCanvas(g.w,g.h)});if(o.k!==g.sk&&img){o.cv.getContext('2d',{alpha:false}).drawImage(g.raw,0,0);o.k=g.sk}},from=i=>{const o=g.bank[i];return o&&o.k===g.sk?o.cv:null};
  if(f==='stutter'){const q=beat/4,i=Math.floor((age%q)/q*3);if(age<q||age>d*.7){take();if(age<q)store(i);return g.raw}const r=from(i);if(r)return r;take();return g.raw}
  if(f==='rewind'){const m=d/2,n=clamp(Math.round(m*14),4,PHONE?7:10);if(age<m){take();store(Math.min(n-1,Math.floor(age/m*n)));return g.raw}const r=from(clamp(n-1-Math.floor((age-m)/m*n),0,n-1));if(r)return r;take();return g.raw}
  const h=f==='stopmo'?Math.floor(age*7.5):f==='skip'?Math.floor(age/beat*2)*10+Math.floor((age/beat*2%1)*2.2):f==='freeze'&&age>d*.45?'x':null;
  if(img&&(h===null||h!==g.hk)){take();g.hk=h}return g.raw;
}
/* Drop-Moment: vorher wird es schwarz, genau auf dem Drop kommt das Bild mit einem Effekt zurück.
   S.black={n: Schläge schwarz (0 = aus), in: Effekt, at: Stelle im Song oder null für den erkannten Drop, text: Songtext im Schwarz zeigen} */
const DROPIN=[['dreh','Reindrehen',.6],['dreher','Strudel',.5,.5],['punchin','Zoom-Punch',.5,.5],['shards','Splittern',.7,.12],['tear','Aufreißen',.7,.12],['hart','Harter Schlag',.6]];
const dropsIn=(S,A)=>(A&&A.drops||[]).map(d=>S.phase+d*60/S.bpm-S.start).filter(t=>t>.3&&t<S.len-.2);
function dropAt(S,A){const b=S.black;if(!b)return null;if(b.at!=null){const t=b.at-S.start;return t>.3&&t<S.len-.2?t:null}return dropsIn(S,A)[0]??null}
// null, {schwarz:true} oder {id,v}: v läuft nach dem Drop von 0 bis 1
function dropNow(S,A,t){
  if(!S.black||!S.black.n)return null;const D=dropAt(S,A);if(D===null)return null;const q=t-D;
  if(q<-1e-6)return q>=-S.black.n*60/S.bpm-1e-6?{schwarz:true}:null;
  const e=DROPIN.find(x=>x[0]===S.black.in)||DROPIN[0];return q<e[2]?{id:e[0],v:clamp(q/e[2],0,1),L:e[2],von:e[3]}:null;
}
// Das fertige Bild dreht sich aus der Mitte herein, mit Bewegungsunschärfe
function reindrehen(g,d){
  const {c,w,h}=g,o=g.dreh||(g.dreh=newCanvas(w,h)),n=PHONE?10:22;o.getContext('2d',{alpha:false}).drawImage(g.cv,0,0);
  c.globalCompositeOperation='source-over';c.globalAlpha=1;c.fillStyle='#000';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';c.globalAlpha=1/n;
  for(let i=0;i<n;i++){const v=clamp(d.v-(n-1-i)/n*.03/d.L,0,1),e=1-(1-v)**3,a=-(1-e)*Math.PI*2.5,z=(.24+.76*e)*(Math.abs(Math.cos(a))+h/w*Math.abs(Math.sin(a))*e)*(1+.12*Math.sin(Math.PI*e));
    c.save();c.translate(w/2,h/2);c.rotate(a);c.scale(z,z);c.drawImage(o,-w/2,-h/2);c.restore()}
  c.globalAlpha=1;c.globalCompositeOperation='source-over';
}
// img: {src,w,h} oder null (dann bleibt das letzte Bild stehen). live: Übergänge zeigen. out: {sc,img} vorige Szene im Übergang
function drawFrame(g,S,A,sc,t,img,live=true,out=null,before=null){
  const {w,h,k,c}=g,p=60/S.bpm,ts=t+S.start,bp=(ts-S.phase)/p,bi=Math.floor(bp+.001),ph=clamp(bp-bi,0,1),fx=S.fx,ev=fx.every||1;
  const kick=A&&A.kick[bi]&&(((bi-(A.bar||0))%ev)+ev)%ev===0?1:0,pow=A&&A.pw?.4+.6*(A.pw[bi]||0):1,pulse=kick*pow*Math.exp(-ph*5.5),age=sc?Math.max(0,t-sc.a):1,d=sc?Math.max(.05,sc.b-sc.a):1,u=clamp(age/d,0,1);
  const key=sc?sc.clip+'|'+sc.a.toFixed(3)+'|'+sc.at.toFixed(2):'';
  if(g.gl&&g.gl.lost()){g.gl=null;g.retry=performance.now()+1500}
  if(!g.gl&&g.retry&&performance.now()>g.retry){g.retry=0;g.gl=makeGL(w,h)}
  if(key!==g.sk){g.sk=key;g.hk=null;if(g.gl)g.gl.cut()}
  const src=timeTrick(g,sc,age,d,p,img);
  let white=0;
  if(kick&&fx.strobe>0&&ph<.3){const m=sc&&M.get(sc.clip),lum=m?thumbAt(m,sc.at+u*d).m||0:0;white=.8*pow*fx.strobe*clamp(1.3-lum*1.5,.3,1)*(1-ph/.3)**1.6} // helle Szenen blitzen schwächer
  const cam=camAt(S,A,sc,t),z=cam[0]*(1+.13*fx.zoom*pulse*(sc&&sc.cam==='punch'?.4:1))*(fx.shake>0&&pulse>.05?1+.03*fx.shake:1),q=Math.floor(t*30),sh=fx.shake>0&&pulse>.05?fx.shake*pulse:0,dx=cam[1]+(rnd(q)-.5)*.045*sh,dy=cam[2]+(rnd(q,5)-.5)*.028*sh;
  const dn=live?dropNow(S,A,t):null,dg=dn&&dn.von!=null&&g.gl;if(dg&&dn.von<.5)white=0; // sonst wird das Schwarz im Blitz grau
  const tx=dn?null:live&&sc?trX(S,sc,t,before||(out&&out.sc)):null,tr=dg?dn.id:tx===null?'cut':sc.tr,x=dg?Math.min(.999,dn.von+(1-dn.von)*(1-(1-dn.v)**1.6)):tx===null?1:tx;
  const uni=(s,a,d)=>({t:ts%600,u:clamp(a/d,0,1),a,d,p:pulse,b:ph,n:Math.max(0,bi-Math.floor((S.start+s.a-S.phase)/p+.02)),k:s.k!=null?s.k:1,s:s.a*7.31%10});
  let old=null;if(dg){old=g.raw2||(g.raw2=newCanvas(w,h));const o=old.getContext('2d',{alpha:false});o.fillStyle='#000';o.fillRect(0,0,w,h)}else if(tr!=='cut'&&out&&out.img){old=g.raw2||(g.raw2=newCanvas(w,h));cover(old.getContext('2d',{alpha:false}),out.img.src,out.img.w,out.img.h,w,h)}
  let ok=false;
  if(g.gl)try{
    const lk=lookOf(S.look),ov=S.ov||{};
    if(old)dg?g.gl.old(old,'none',uni({a:t},0,1)):g.gl.old(old,fxId(out.sc),uni(out.sc,t-out.sc.a,out.sc.b-out.sc.a));
    g.gl.load(src);
    g.gl.draw(sc?fxId(sc):'none',tr,sc?uni(sc,age,d):uni({a:t},0,1),
      {x,M:[z,dx,dy,kick&&ph<.2?.95*(fx.black||0):0],K1:[white,.022*fx.rgb*pulse,(fx.blur||0)*pulse,(fx.glitch||0)*pulse],K2:[cam[3]+.13*(fx.roll||0)*pulse*(bi%2?1:-1),(fx.stretch||0)*pulse,(fx.wave||0)*pulse,.75*(fx.color||0)*kick*Math.exp(-ph*6)],
       K3:[kick&&ph<.24?fx.invert||0:0,(fx.punch||0)*pulse,(fx.grey||0)*pulse,(fx.dim||0)*pulse],O1:[ov.grain||0,ov.vig||0,ov.leak||0,ov.dust||0],O2:[ov.glow||0,ov.scan||0,ov.bars||0,2**(S.bright*.95)],
       g1:lk[2],g2:lk[3],g3:[lk[4]*(1+(S.sat||0)),lk[5]*(1+.6*(S.con||0)),lk[6]],CF:hex(S.flash||'#a24dff').map(v=>v/255)});
    c.globalAlpha=1;c.globalCompositeOperation='source-over';c.drawImage(g.gl.cv,0,0);ok=true;
  }catch(e){console.error(e);g.gl=null}
  if(!ok)flat(g,S,src,z,dx*w,dy*h,white,old,x);
  if(dn){if(dn.schwarz){c.globalAlpha=1;c.globalCompositeOperation='source-over';c.fillStyle='#000';c.fillRect(0,0,w,h)}else if(dn.id==='dreh')reindrehen(g,dn)}
  c.save();c.scale(k,k);if(S.showText&&!(dn&&dn.schwarz&&!S.black.text))drawText(c,S,ts,k,pulse);c.restore();
}
// Einfache Fassung für Geräte ohne Grafikbeschleunigung: Schnitt, Zoom, Strobo und Farbe
function flat(g,S,src,z,dx,dy,white,old,x){
  const {c,w,h}=g,wash=(op,col,al)=>{c.globalCompositeOperation=op;c.globalAlpha=al;c.fillStyle=col;c.fillRect(0,0,w,h)},lk=lookOf(S.look);
  c.globalAlpha=1;c.globalCompositeOperation='source-over';cover(c,src,w,h,w,h,z,dx,dy);
  if(old){c.globalAlpha=1-x;c.drawImage(old,0,0);c.globalAlpha=1}
  if(lk[0]!=='orig'){wash('multiply',`rgb(${lk[2].map(v=>Math.min(255,v*225)|0)})`,1);if(lk[4]<.3)wash('saturation','#808080',1-lk[4])}
  if(S.bright)wash(S.bright>0?'soft-light':'multiply',S.bright>0?'#fff':'#000',Math.abs(S.bright)*.6);
  if(white)wash('source-over','#fff',white);c.globalAlpha=1;c.globalCompositeOperation='source-over';
}
