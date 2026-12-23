/* Bild zeichnen: Vorschau und fertiges Video laufen durch dieselbe Funktion */
const W=1080,H=1920;
const FLASHY=['strobe','camflash','paparazzi','photo','flicker','cstrobe','negflash','xray','expo','grid9'];
function makeStage(cv){
  const w=cv.width,h=cv.height,raw=newCanvas(w,h);
  return {cv,w,h,k:w/W,c:cv.getContext('2d',{alpha:false}),raw,rc:raw.getContext('2d',{alpha:false}),raw2:null,bank:[],sk:'',hk:null,gl:makeGL(w,h),at:0};
}
/* Tempo-Effekte: welche Stelle im Clip gehört zur Videozeit t? */
const SPAN={slowmo:.45,fast:2.2,ramp:1.175};
function clipT(sc,t,dur){
  const d=sc.b-sc.a,a=clamp(t-sc.a,0,d),at=Math.max(0,Math.min(sc.at,dur-d*(SPAN[sc.fx]||1)-.05));
  const x=sc.fx==='slowmo'?a*.45:sc.fx==='fast'?a*2.2:sc.fx==='ramp'?(a<d/2?a*2:d+(a-d/2)*.35):a;return clamp(at+x,0,Math.max(0,dur-.05));
}
const clipRate=(sc,t)=>sc.fx==='slowmo'?.45:sc.fx==='fast'?2.2:sc.fx==='ramp'?(t-sc.a<(sc.b-sc.a)/2?2:.35):1;
// Effekt und Übergang einer Szene vorbereiten. true, wenn dabei etwas zu tun war
const fxId=s=>fxOf(s.fx)&&!HOLD.includes(s.fx)?s.fx:'none';
const warmScene=(g,sc)=>{if(!g.gl||g.gl.lost()||!sc)return false;try{const a=g.gl.warm('f',fxId(sc)),b=hasTr(sc)&&g.gl.warm('t',sc.tr);return a||b}catch(_){return false}};
/* Übergänge: Dauer, und wie die vorige Szene dabei weiterläuft */
const hasTr=sc=>!!(sc&&sc.a>.01&&sc.tr&&sc.tr!=='cut'&&trOf(sc.tr));
const trLen=(S,sc)=>Math.min((sc.b-sc.a)*.6,S.trLen||.3);
const outT=(sc,t,dur)=>clamp(clipT(sc,sc.b,dur)+(t-sc.b)*clipRate(sc,sc.b-.001),0,Math.max(0,dur-.05));
const outRuns=sc=>sc.fx!=='rewind'&&sc.fx!=='freeze';
// Standbilder, Ruckeln, Stottern und Zurückspulen. Gibt das Bild zurück, das wirklich gezeigt wird
function timeTrick(g,sc,age,d,beat,img){
  const f=sc?sc.fx:'none',take=()=>{if(img)cover(g.rc,img.src,img.w,img.h,g.w,g.h)},store=i=>{const o=g.bank[i]||(g.bank[i]={cv:newCanvas(g.w,g.h)});if(o.k!==g.sk&&img){o.cv.getContext('2d',{alpha:false}).drawImage(g.raw,0,0);o.k=g.sk}},from=i=>{const o=g.bank[i];return o&&o.k===g.sk?o.cv:null};
  if(f==='stutter'){const q=beat/4,i=Math.floor((age%q)/q*3);if(age<q||age>d*.7){take();if(age<q)store(i);return g.raw}const r=from(i);if(r)return r;take();return g.raw}
  if(f==='rewind'){const m=d/2,n=clamp(Math.round(m*14),4,PHONE?7:10);if(age<m){take();store(Math.min(n-1,Math.floor(age/m*n)));return g.raw}const r=from(clamp(n-1-Math.floor((age-m)/m*n),0,n-1));if(r)return r;take();return g.raw}
  const h=f==='stopmo'?Math.floor(age*7.5):f==='skip'?Math.floor(age/beat*2)*10+Math.floor((age/beat*2%1)*2.2):f==='freeze'&&age>d*.45?'x':null;
  if(img&&(h===null||h!==g.hk)){take();g.hk=h}return g.raw;
}
// img: {src,w,h} oder null (dann bleibt das letzte Bild stehen). live: Übergänge zeigen. out: {sc,img} vorige Szene im Übergang
function drawFrame(g,S,A,sc,t,img,live=true,out=null){
  const {w,h,k,c}=g,p=60/S.bpm,ts=t+S.start,bp=(ts-S.phase)/p,bi=Math.floor(bp+.001),ph=clamp(bp-bi,0,1),fx=S.fx,ev=fx.every||1;
  const kick=A&&A.kick[bi]&&(((bi-(A.bar||0))%ev)+ev)%ev===0?1:0,pulse=kick*Math.exp(-ph*5.5),age=sc?Math.max(0,t-sc.a):1,d=sc?Math.max(.05,sc.b-sc.a):1,u=clamp(age/d,0,1);
  const key=sc?sc.clip+'|'+sc.a.toFixed(3)+'|'+sc.at.toFixed(2):'';
  if(g.gl&&g.gl.lost()){g.gl=null;g.retry=performance.now()+1500}
  if(!g.gl&&g.retry&&performance.now()>g.retry){g.retry=0;g.gl=makeGL(w,h)}
  if(key!==g.sk){g.sk=key;g.hk=null;if(g.gl)g.gl.cut()}
  const src=timeTrick(g,sc,age,d,p,img);
  let white=0;
  if(kick&&fx.strobe>0&&ph<.3){const m=sc&&M.get(sc.clip),lum=m?thumbAt(m,sc.at+u*d).m||0:0;white=.8*fx.strobe*clamp(1.3-lum*1.5,.3,1)*(1-ph/.3)**1.6} // helle Szenen blitzen schwächer
  const z=(1+.13*fx.zoom*pulse)*(fx.shake>0&&pulse>.05?1+.03*fx.shake:1),q=Math.floor(t*30),sh=fx.shake>0&&pulse>.05?fx.shake*pulse:0,dx=(rnd(q)-.5)*.045*sh,dy=(rnd(q,5)-.5)*.028*sh;
  const tl=sc?trLen(S,sc):1,tr=live&&hasTr(sc)&&age<tl?sc.tr:'cut',x=tr==='cut'?1:clamp(1-(1-age/tl)**1.6,0,.999); // springt mit dem Kick los und läuft weich aus
  const uni=(s,a,d)=>({t:ts%600,u:clamp(a/d,0,1),a,d,p:pulse,b:ph,n:Math.max(0,bi-Math.floor((S.start+s.a-S.phase)/p+.02)),k:s.k!=null?s.k:1,s:s.a*7.31%10});
  let old=null;if(tr!=='cut'&&out&&out.img){old=g.raw2||(g.raw2=newCanvas(w,h));cover(old.getContext('2d',{alpha:false}),out.img.src,out.img.w,out.img.h,w,h)}
  let ok=false;
  if(g.gl)try{
    const lk=lookOf(S.look),ov=S.ov||{};
    if(old)g.gl.old(old,fxId(out.sc),uni(out.sc,t-out.sc.a,out.sc.b-out.sc.a));
    g.gl.load(src);
    g.gl.draw(sc?fxId(sc):'none',tr,sc?uni(sc,age,d):uni({a:t},0,1),
      {x,M:[z,dx,dy,kick&&ph<.2?.95*(fx.black||0):0],K1:[white,.022*fx.rgb*pulse,(fx.blur||0)*pulse,(fx.glitch||0)*pulse],K2:[.13*(fx.roll||0)*pulse*(bi%2?1:-1),(fx.stretch||0)*pulse,(fx.wave||0)*pulse,.75*(fx.color||0)*kick*Math.exp(-ph*6)],
       K3:[kick&&ph<.24?fx.invert||0:0,(fx.punch||0)*pulse,(fx.grey||0)*pulse,(fx.dim||0)*pulse],O1:[ov.grain||0,ov.vig||0,ov.leak||0,ov.dust||0],O2:[ov.glow||0,ov.scan||0,ov.bars||0,2**(S.bright*.95)],
       g1:lk[2],g2:lk[3],g3:[lk[4]*(1+(S.sat||0)),lk[5]*(1+.6*(S.con||0)),lk[6]],CF:hex(S.flash||'#a24dff').map(v=>v/255)});
    c.globalAlpha=1;c.globalCompositeOperation='source-over';c.drawImage(g.gl.cv,0,0);ok=true;
  }catch(e){console.error(e);g.gl=null}
  if(!ok)flat(g,S,src,z,dx*w,dy*h,white,old,x);
  c.save();c.scale(k,k);if(S.showText)drawText(c,S,ts,k,pulse);c.restore();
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
