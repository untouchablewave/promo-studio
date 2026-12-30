/* Schrift: fertige Stile, jede Farbe möglich, viele Bewegungen */
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const clr=(a,b,t)=>{const p=hex(a),q=hex(b);return '#'+p.map((v,i)=>Math.round(v+(q[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const lumi=c=>{const [r,g,b]=hex(c);return r*.3+g*.59+b*.11};
const rnd=(a,b=0)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)};
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const shadow=(c,k,b,y=0,x=0)=>{const z=c.getTransform().a;c.shadowColor=k;c.shadowBlur=b*z;c.shadowOffsetY=y*z;c.shadowOffsetX=x*z};
const noShadow=c=>{c.shadowColor='transparent';c.shadowBlur=c.shadowOffsetY=c.shadowOffsetX=0};
const gradX=(c,x0,x1,st)=>{const g=c.createLinearGradient(x0,0,x1,0);st.forEach((k,i)=>g.addColorStop(i/(st.length-1),k));return g};
const gradY=(c,y0,y1,st)=>{const g=c.createLinearGradient(0,y0,0,y1);st.forEach((k,i)=>g.addColorStop(i/(st.length-1),k));return g};

/* ---------- Schriftdateien laden ---------- */
const famOf=id=>'ps-'+id,fontJobs=new Map(),fontReady=new Set(),caps=new Map();
function needFont(id){
  if(!fontJobs.has(id))fontJobs.set(id,(async()=>{const f=new FontFace(famOf(id),`url(fonts/${id}.woff2)`);await f.load();document.fonts.add(f);fontReady.add(id)})().catch(e=>{fontJobs.delete(id);throw e}));
  return fontJobs.get(id);
}
const fontsOf=id=>{const s=styleOf(id);return [s.f,...(s.mix||[])]},needStyle=id=>Promise.all(fontsOf(id).map(needFont));
const fnt=(id,px)=>`400 ${px}px "${famOf(id)}",Archivo,Impact,sans-serif`;
const meter=newCanvas(8,8).getContext('2d');
// Alle Schriften gleich hoch: Großbuchstaben sind immer 72 % der eingestellten Größe
function capOf(id){
  if(!fontReady.has(id))return 1;
  if(!caps.has(id)){meter.font=fnt(id,200);const m=meter.measureText('HEN');caps.set(id,clamp(.72*200/(m.actualBoundingBoxAscent||144),.55,1.9))}
  return caps.get(id);
}

/* ---------- Werkzeuge ---------- */
const G=(o,fn,c=o.c)=>{for(const g of o.g){c.font=g.f;if(g.r||g.y){c.save();c.translate(o.x+g.x+g.w/2,o.y+(g.y||0)-o.s*.36);c.rotate(g.r||0);fn(g.ch,-g.w/2,o.s*.36,g);c.restore()}else fn(g.ch,o.x+g.x,o.y,g)}};
const OUT=(o,lw,st,dx=0,dy=0,c=o.c)=>{c.lineWidth=o.s*lw;c.strokeStyle=st;G(o,(a,x,y)=>c.strokeText(a,x+dx*o.s,y+dy*o.s),c)};
const INK=(o,fs,dx=0,dy=0,c=o.c)=>{c.fillStyle=fs;G(o,(a,x,y)=>c.fillText(a,x+dx*o.s,y+dy*o.s),c)};
const layer=o=>{const v=o.c.canvas,q=newCanvas(v.width,v.height).getContext('2d',{willReadFrequently:true});q.setTransform(o.c.getTransform());q.lineJoin=q.lineCap='round';return q};
const put=(o,q)=>{const c=o.c;c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(q.canvas,0,0);c.restore()};
const fill=(o,q,fs)=>{q.fillStyle=fs;q.fillRect(o.x-o.s*2,o.y-o.s*2,o.w+o.s*4,o.s*4)};
const MASK=(o,fn,cut)=>{const q=layer(o);INK(o,'#fff',0,0,q);q.globalCompositeOperation='source-atop';fn(q);if(cut){q.globalCompositeOperation='destination-out';q.fillStyle=q.strokeStyle='#000';cut(q)}put(o,q);return q};
const box=(c,x,y,w,h,r)=>{c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.fill()};
// Stellen, an denen ein Buchstabe unten auf der Linie steht (für Zapfen und Tropfen)
function feet(o,n,seed){
  const q=layer(o);INK(o,'#fff',0,0,q);const t=q.getTransform(),y=Math.round((o.y-o.s*.05)*t.d+t.f),d=q.getImageData(0,clamp(y,0,q.canvas.height-1),q.canvas.width,1).data,r=[];
  for(let i=0;i<n;i++){const x=o.x+o.w*(i+.15+rnd(i,seed)*.7)/n,p=Math.round(x*t.a+t.e);if(d[p*4+3]>200)r.push([x,rnd(i,seed+4)])}return r;
}
function boxBlur(src,w,h,r){
  r=Math.max(1,Math.round(r));let a=src,b=new Float32Array(w*h);const k=1/(2*r+1);
  for(let n=0;n<2;n++){
    for(let y=0;y<h;y++){let s=0,i=y*w;for(let x=0;x<=r&&x<w;x++)s+=a[i+x];for(let x=0;x<w;x++){b[i+x]=s*k;s+=(x+r+1<w?a[i+x+r+1]:0)-(x-r>=0?a[i+x-r]:0)}}
    const c=new Float32Array(w*h);
    for(let x=0;x<w;x++){let s=0;for(let y=0;y<=r&&y<h;y++)s+=b[y*w+x];for(let y=0;y<h;y++){c[y*w+x]=s*k;s+=(y+r+1<h?b[(y+r+1)*w+x]:0)-(y-r>=0?b[(y-r)*w+x]:0)}}
    a=c;
  }
  return a;
}
// Kachelbare Muster: Rauschen und Risse
const TL=256;let TX=null;
function tiles(){
  if(TX)return TX;const no=new Float32Array(TL*TL),cr=new Float32Array(TL*TL),id=new Float32Array(TL*TL);
  for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){let v=0,am=.5;for(const n of[8,16,32,64]){const fx=x/TL*n,fy=y/TL*n,X=Math.floor(fx),Y=Math.floor(fy),u=fx-X,w=fy-Y,a=u*u*(3-2*u),b=w*w*(3-2*w),q=(i,j)=>rnd((X+i)%n+n,(Y+j)%n+n*3);v+=am*((q(0,0)*(1-a)+q(1,0)*a)*(1-b)+(q(0,1)*(1-a)+q(1,1)*a)*b);am/=2}no[y*TL+x]=v/.9375;
    const N=6,fx=x/TL*N,fy=y/TL*N,X=Math.floor(fx),Y=Math.floor(fy);let d1=9,d2=9,c=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const cx=(X+i+N)%N,cy=(Y+j+N)%N,px=X+i+rnd(cx,cy+40),py=Y+j+rnd(cx+50,cy),e=Math.hypot(px-fx,py-fy);if(e<d1){d2=d1;d1=e;c=rnd(cx+7,cy+9)}else if(e<d2)d2=e}cr[y*TL+x]=d2-d1;id[y*TL+x]=c}
  return TX={no,cr,id};
}
const lut=st=>{const n=st.length-1,a=st.map(([p,c])=>[p,...hex(c)]),r=new Float32Array(257*3);for(let i=0;i<=256;i++){const t=i/256;let j=0;while(j<n-1&&t>a[j+1][0])j++;const f=clamp((t-a[j][0])/(a[j+1][0]-a[j][0]),0,1);for(let k=0;k<3;k++)r[i*3+k]=a[j][k+1]+(a[j+1][k+1]-a[j][k+1])*f}return r};
// Licht und Material Pixel für Pixel. mat(p,C) bekommt Neigung, Randnähe und Lage und schreibt Farbe in C
function RELIEF(o,mat,{edge=.035,dome=.1,shape,flat=.55}={}){
  const q=layer(o);INK(o,'#fff',0,0,q);if(shape)shape(q);
  const w=q.canvas.width,h=q.canvas.height,im=q.getImageData(0,0,w,h),d=im.data,m=new Float32Array(w*h),R=q.getTransform().a,px=o.s*R;for(let i=0;i<m.length;i++)m[i]=d[i*4+3]/255;
  const r1=Math.max(1,edge*px),r2=Math.max(1,dome*px),a=boxBlur(m,w,h,r1),b=boxBlur(m,w,h,r2),C=[0,0,0,1],p={},T=tiles(),x0=o.x*R,y0=o.y*R;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(m[i]<.004){d[i*4+3]=0;continue}
    let nx=-((a[i+1]-a[i-1])*r1+(b[i+1]-b[i-1])*r2*1.2),ny=-((a[i+w]-a[i-w])*r1+(b[i+w]-b[i-w])*r2*1.2);
    const u=(x-x0)/px,v=(y-y0)/px;p.u=u;p.v=v;p.T=T;p.at=(t,z,ox=0)=>t[(((v*z*TL|0)%TL+TL)%TL)*TL+(((u*z*TL+ox*TL|0)%TL+TL)%TL)];
    const l=1/Math.sqrt(nx*nx+ny*ny+flat*flat);p.x=nx*l;p.y=ny*l;p.z=flat*l;p.e=clamp((1-b[i])*2,0,1);p.r=clamp((1-a[i])*2,0,1);p.h=b[i];C[3]=1;mat(p,C);
    const j=i*4;d[j]=C[0];d[j+1]=C[1];d[j+2]=C[2];d[j+3]=255*m[i]*C[3]}
  q.putImageData(im,0,0);put(o,q);return q;
}
const spec=(p,x,y,z,n)=>Math.max(0,p.x*x+p.y*y+p.z*z)**n;
const STEEL=lut([[0,'#ffffff'],[.16,'#e6edf7'],[.33,'#8a96aa'],[.45,'#171a24'],[.52,'#2b3140'],[.58,'#f4f8ff'],[.74,'#a7b2c4'],[.88,'#3d4554'],[1,'#8b97aa']]);
const SILVER=lut([[0,'#ffffff'],[.2,'#f4f7fc'],[.36,'#aab4c4'],[.47,'#3a4150'],[.54,'#6b7587'],[.62,'#ffffff'],[.78,'#c3ccda'],[.9,'#5d6779'],[1,'#c9d2e0']]);
const metal=(p,C,tint,amt,wob=0,METAL=SILVER)=>{const t=clamp(.5+.62*(p.y+.22*p.x)+wob,0,1)*256|0,s=spec(p,-.42,-.72,.55,38)*230;for(let k=0;k<3;k++)C[k]=METAL[t*3+k]*(1-amt+amt*tint[k]/255*1.25)+s};

// Farbton drehen, damit bunte Stile zur gewählten Farbe passen. Ohne Farbton (Weiß, Schwarz) gilt b
const hue=(c,d,b='#ff3fa4')=>{let [r,g,l]=hex(c).map(v=>v/255),a=Math.max(r,g,l),i=Math.min(r,g,l);if(a-i<.12){[r,g,l]=hex(b).map(v=>v/255);a=Math.max(r,g,l);i=Math.min(r,g,l)}const D=a-i;let h=a===r?(g-l)/D:a===g?2+(l-r)/D:4+(r-g)/D;h=(h*60+d+720)%360;const S=Math.max(.8,D/a),f=n=>{const k=(n+h/60)%6;return Math.round(255*(1-S*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0')};return '#'+f(5)+f(3)+f(1)};
// Leuchtröhre: dunkler Grund, weiter Schein, farbiges Rohr. col ist eine Farbe oder eine Farbe je Buchstabe, hollow lässt das Innere frei
function LED(o,col,lw,{hollow,core=.75,glow=[.5,.27,.11],line=0}={}){
  const c=o.c,s=o.s,k=typeof col==='function'?col:()=>col;shadow(c,'rgba(0,0,0,.75)',s*.16);OUT(o,lw+.05,'rgba(6,2,14,.4)');noShadow(c);
  for(const b of glow)G(o,(a,x,y,g)=>{const h=k(g);shadow(c,h,s*b);c.lineWidth=s*lw;c.strokeStyle=h;c.strokeText(a,x,y)});noShadow(c);
  if(hollow){c.save();c.globalCompositeOperation='destination-out';INK(o,`rgba(0,0,0,${hollow})`);c.restore();G(o,(a,x,y,g)=>{c.lineWidth=s*lw;c.strokeStyle=k(g);c.strokeText(a,x,y)});OUT(o,line||lw*.42,'rgba(255,255,255,.92)')}
  else{G(o,(a,x,y,g)=>{c.lineWidth=s*lw;c.strokeStyle=k(g);c.strokeText(a,x,y)});G(o,(a,x,y,g)=>{c.fillStyle=clr(k(g),'#ffffff',core);c.fillText(a,x,y)})}
}
// Papierstück mit gerissenem Rand (rag) oder sauber geschnitten
function SCRAP(c,a,y0,b,y1,s,seed,rag,m=0){
  const P=[],nx=Math.max(4,Math.round((b-a)/s*9)),j=i=>(rnd(i,seed)-.5)*s*rag;
  for(let i=0;i<=nx;i++)P.push([a-m+(b-a+2*m)*i/nx,y0-m+j(i)]);for(let i=1;i<8;i++)P.push([b+m+j(i+90),y0-m+(y1-y0+2*m)*i/8]);
  for(let i=nx;i>=0;i--)P.push([a-m+(b-a+2*m)*i/nx,y1+m+j(i+200)]);for(let i=7;i>0;i--)P.push([a-m+j(i+300),y0-m+(y1-y0+2*m)*i/8]);
  c.beginPath();P.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.closePath();
}
const grain=(c,a,y0,b,y1,s,seed,n=40)=>{for(let i=0;i<n;i++){c.fillStyle=rnd(i,seed)>.5?'rgba(255,255,255,.14)':'rgba(50,38,20,.12)';c.fillRect(a+rnd(i,seed+1)*(b-a),y0+rnd(i,seed+2)*(y1-y0),s*.1*rnd(i,seed+3),s*.012)}};

/* ---------- Die Stile ---------- */
// f Schrift, k Farbe ab Werk, sp Buchstabenabstand, lg Zeilenabstand, wg Wortabstand, mw größte Breite, bl jede Zeile gleich breit, sl Schräglage
// low: ab Werk wie getippt statt groß, tc: nie ganz in Großbuchstaben, weil Frakturschrift so nicht lesbar ist
const STYLES=[
  {id:'zeitung',n:'Zeitung',f:'abril-fatface',mix:['abril-fatface','rozha-one','playfair-display','alfa-slab-one','abril-fatface','special-elite'],k:'#a86bff',lg:.42,wg:.34,p(o){
    const c=o.c,s=o.s;for(const g of o.g){const r=i=>rnd(g.i*3.7+i,o.seed),v=(g.i+Math.floor(o.seed*7))%5,t=v===1||(v===3&&r(1)>.55)?2:r(2)>.8?1:0,pap=[clr('#f3eee2','#d9d0bd',r(3)),'#17151a',o.k][t],ink=t===0?(r(4)>.86&&lumi(o.k)<190?clr(o.k,'#000000',.1):'#131116'):t===1?'#f3eee2':lumi(o.k)>150?'#131116':'#fbf8f0';
      const a=-g.w/2-s*(.07+r(5)*.05),b=g.w/2+s*(.07+r(6)*.05),y0=-g.h-s*(.08+r(7)*.08),y1=g.d+s*(.07+r(8)*.08),edge=(m,z)=>{const P=[],n=9,j=i=>(rnd(i+z*31,o.seed+g.i)-.5)*s*.045;for(let i=0;i<=n;i++)P.push([a-m+(b-a+2*m)*i/n+j(i)*.4,y0-m+j(i+20)]);for(let i=1;i<=n;i++)P.push([b+m+j(i+40),y0-m+(y1-y0+2*m)*i/n]);for(let i=1;i<=n;i++)P.push([b+m-(b-a+2*m)*i/n,y1+m+j(i+60)]);for(let i=1;i<n;i++)P.push([a-m+j(i+80),y1+m-(y1-y0+2*m)*i/n]);c.beginPath();P.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath()};
      c.save();c.translate(o.x+g.x+g.w/2,o.y+(r(9)-.5)*s*.09);c.rotate((r(10)-.5)*.15);shadow(c,'rgba(0,0,0,.6)',s*.07,s*.035,s*.02);edge(s*.016,1);c.fillStyle=t===1?'#b9b2a4':'#fffdf6';c.fill();noShadow(c);edge(0,2);c.fillStyle=pap;c.fill();c.save();c.clip();
      if(t===0&&r(11)>.45){c.fillStyle='rgba(40,34,28,.4)';for(let y=y0;y<y1;y+=s*.05){let x=a+s*.02;while(x<b){const q=s*(.03+rnd(x,y)*.07);c.fillRect(x,y,q,s*.017);x+=q+s*.018}}c.fillStyle=pap;c.globalAlpha=.55;c.fillRect(a,y0,b-a,y1-y0);c.globalAlpha=1}
      for(let i=0;i<26;i++){c.fillStyle=r(i+30)>.5?'rgba(255,255,255,.16)':'rgba(60,45,25,.13)';c.fillRect(a+r(i+60)*(b-a),y0+r(i+90)*(y1-y0),s*.09*r(i+120),s*.012)}
      c.fillStyle=gradY(c,y0,y1,['rgba(255,255,255,.18)','rgba(0,0,0,.14)']);c.fillRect(a,y0,b-a,y1-y0);c.restore();c.font=g.f;c.fillStyle=ink;c.fillText(g.ch,-g.w/2,0);c.restore()}}},
  {id:'kasten',n:'Kasten',f:'anton',k:'#ffffff',sp:.02,lg:.4,wg:.34,one:1,p(o){const c=o.c,s=o.s;if(!o.hot){shadow(c,'rgba(0,0,0,.65)',s*.1,s*.05);OUT(o,.16,'#050407');noShadow(c);return INK(o,'#fff')}
    shadow(c,'rgba(0,0,0,.45)',s*.13,s*.04);c.fillStyle=o.k;box(c,o.x-s*.15,o.y-o.asc-s*.13,o.w+s*.3,o.asc+o.dsc+s*.26,s*.09);noShadow(c);INK(o,lumi(o.k)<140?'#fff':'#0b0910')}},
  {id:'bold',n:'Bold',f:'anton',k:'#ffffff',sp:.012,lg:.17,p(o){shadow(o.c,'rgba(0,0,0,.55)',o.s*.13,o.s*.03);INK(o,o.k);noShadow(o.c);INK(o,o.k)}},
  {id:'tag',n:'Graffiti Tag',f:'sedgwick-ave-display',k:'#ffffff',sp:.035,lg:.3,wg:.28,rot:-.06,p(o){const c=o.c,s=o.s,d=clr(o.k,'#000000',lumi(o.k)>120?0:.0);
    shadow(c,'rgba(0,0,0,.8)',s*.12,s*.02);OUT(o,.1,'rgba(0,0,0,.35)');noShadow(c);c.globalAlpha=.2;shadow(c,d,s*.16);OUT(o,.05,d);noShadow(c);c.globalAlpha=1;OUT(o,.035,d);INK(o,d);
    c.fillStyle=d;for(let i=0;i<o.w/s*70;i++){const r=rnd(i,o.seed),a=rnd(i,o.seed+2)*o.w,b=-.36+(rnd(i,o.seed+3)-.5)*1.25;c.globalAlpha=.5*rnd(i,5);c.beginPath();c.arc(o.x+a,o.y+b*s,s*.011*r*r+.6,0,7);c.fill()}c.globalAlpha=1;
    for(const [x,r] of feet(o,Math.ceil(o.w/s*4),o.seed)){if(r<.45)continue;const l=s*(.08+(r-.45)*.75),w=s*.013;c.beginPath();c.moveTo(x-w*1.5,o.y-s*.06);c.quadraticCurveTo(x-w*.8,o.y,x-w*.8,o.y+l);c.arc(x,o.y+l,w*1.25,Math.PI,0,true);c.quadraticCurveTo(x+w*.8,o.y,x+w*1.5,o.y-s*.06);c.fill()}}},
  {id:'bombe',n:'Graffiti Bombe',f:'bagel-fat-one',k:'#a86bff',sp:.075,lg:.42,wg:.4,wild:.13,p(o){const c=o.c,s=o.s,dk=clr(o.k,'#07020f',.86);
    for(let i=8;i>=0;i--)OUT(o,.24,i?dk:'#ffffff',i*.013,i*.015);OUT(o,.15,dk);INK(o,dk);
    MASK(o,q=>{fill(o,q,gradY(q,o.y-s*.76,o.y+s*.02,[clr(o.k,'#ffffff',.62),clr(o.k,'#ffffff',.12),o.k,clr(o.k,'#0b0030',.45)]));q.fillStyle=clr(o.k,'#ffffff',.3);for(let i=0;i<o.w/s*7;i++){q.globalAlpha=.5;q.beginPath();q.arc(o.x+rnd(i,o.seed)*o.w,o.y-s*rnd(i,o.seed+1)*.3,s*(.02+.05*rnd(i,3)),0,7);q.fill()}q.globalAlpha=1;OUT(o,.05,'rgba(255,255,255,.75)',.022,.026,q);OUT(o,.05,clr(o.k,'#0b0030',.35),-.02,-.024,q)});
    c.strokeStyle=c.fillStyle='#fff';c.lineWidth=s*.035;for(const g of o.g){const x=o.x+g.x+g.w*.24,y=o.y+(g.y||0)-s*.6;c.beginPath();c.moveTo(x,y+s*.08);c.quadraticCurveTo(x,y,x+s*.09,y-s*.005);c.stroke()}}},
  {id:'schablone',n:'Schablone',f:'black-ops-one',k:'#ffffff',sp:.03,lg:.24,p(o){const T=tiles(),k=hex(o.k);shadow(o.c,'rgba(0,0,0,.8)',o.s*.14);INK(o,'rgba(0,0,0,.25)');noShadow(o.c);
    RELIEF(o,(p,C)=>{const g=rnd(Math.floor(p.u*210),Math.floor(p.v*210)),n=p.at(T.no,.7),a=1-p.e*.75*g-smooth(.56,.75,n)*.85*(.3+g*.7);C[0]=k[0];C[1]=k[1];C[2]=k[2];C[3]=clamp(a*1.25,0,1)},{edge:.02,dome:.045});
    o.c.fillStyle=o.k;for(let i=0;i<o.w/o.s*170;i++){const g=o.g[Math.floor(rnd(i,o.seed)*o.g.length)],a=rnd(i,7)*6.28,r=(rnd(i,8)+rnd(i,9))*.5;o.c.globalAlpha=.5*(1-r);o.c.fillRect(o.x+g.x+g.w/2+Math.cos(a)*r*(g.w*.6+o.s*.2),o.y-o.s*.36+Math.sin(a)*r*o.s*.72,o.s*.012,o.s*.012)}o.c.globalAlpha=1}},
  {id:'grunge',n:'Grunge',f:'protest-revolution',k:'#ffffff',sp:.07,lg:.2,sl:.12,p(o){const c=o.c,s=o.s,T=tiles(),k=hex(o.k);shadow(c,'rgba(0,0,0,.75)',s*.12);OUT(o,.05,'rgba(0,0,0,.3)');noShadow(c);
    const q=layer(o);OUT(o,.03,'#fff',0,0,q);INK(o,'#fff',0,0,q);const w=q.canvas.width,h=q.canvas.height,im=q.getImageData(0,0,w,h),d=im.data,R=q.getTransform().a,px=s*R,m=new Float32Array(w*h);for(let i=0;i<m.length;i++)m[i]=d[i*4+3]/255;const b=boxBlur(m,w,h,px*.022);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,u=x/px,v=y/px,a=u+v*.55,e=v-u*.32,z=T.no[((e*2.6*TL|0)%TL+TL)%TL*TL+((a*.16*TL|0)%TL+TL)%TL],f=T.no[((v*1.1*TL|0)%TL+TL)%TL*TL+((u*1.1*TL|0)%TL+TL)%TL],l=b[i]+(z-.5)*1.25+(f-.5)*.3,t=smooth(.4,.52,l);d[i*4]=k[0];d[i*4+1]=k[1];d[i*4+2]=k[2];d[i*4+3]=255*t*(b[i]>.02?1:0)}q.putImageData(im,0,0);put(o,q);
    c.fillStyle=o.k;for(let i=0;i<o.w/s*26;i++){const a=rnd(i,o.seed)*o.w,v=rnd(i,o.seed+1)>.5?-.78-rnd(i,3)*.2:.02+rnd(i,3)*.2,r=s*(.004+.022*rnd(i,4)**4);c.beginPath();c.ellipse(o.x+a,o.y+v*s,r*1.5,r,-.6,0,7);c.fill()}}},
  {id:'sticker',n:'Sticker',f:'chewy',k:'#a86bff',sp:.06,lg:.42,wg:.4,rot:-.045,p(o){const c=o.c,s=o.s;shadow(c,'rgba(0,0,0,.45)',s*.12,s*.05);OUT(o,.42,o.k,.035,.06);noShadow(c);OUT(o,.42,o.k,.018,.03);OUT(o,.42,'#fff');OUT(o,.07,'#0b0910');INK(o,'#0b0910')}},
  {id:'eis',n:'Eis',f:'fredoka',k:'#4db4f5',sp:.075,lg:.44,p(o){const c=o.c,s=o.s,T=tiles(),k=hex(o.k),dk=hex(clr(o.k,'#03163a',.55)),lt=hex(clr(o.k,'#ffffff',.72)),z=feet(o,Math.ceil(o.w/s*6),o.seed);
    shadow(c,o.k,s*.2);OUT(o,.1,clr(o.k,'#020a1c',.86));noShadow(c);
    RELIEF(o,(p,C)=>{const i=p.at(T.id,.55),r=p.at(T.cr,.55),n=p.at(T.no,1.2),t=clamp(.28+i*.42+n*.28-p.y*.42-.12*p.v,0,1),f=p.e**1.7*.75+smooth(.05,.0,r)*.55,sp=spec(p,-.38,-.74,.55,26)*200+spec(p,.5,.6,.62,14)*50;for(let j=0;j<3;j++){const v=t<.5?dk[j]+(k[j]-dk[j])*t*2:k[j]+(lt[j]-k[j])*(t*2-1);C[j]=v+(255-v)*clamp(f,0,1)*.85+sp}C[3]=.9+.1*p.e},{edge:.03,dome:.085,shape(q){OUT(o,.045,'#fff',0,0,q);q.fillStyle='#fff';for(const [x,r] of z){const l=s*(.06+r*r*.3),w=s*(.018+r*.02);q.beginPath();q.moveTo(x-w*1.6,o.y-s*.06);q.quadraticCurveTo(x-w*.5,o.y+l*.3,x,o.y+l);q.quadraticCurveTo(x+w*.5,o.y+l*.3,x+w*1.6,o.y-s*.06);q.fill()}}})}},
  {id:'glas',n:'Glas',f:'fredoka',k:'#ff6be6',sp:.06,lg:.3,p(o){const c=o.c,s=o.s,k=hex(o.k),l=hex(clr(o.k,'#ffffff',.75));shadow(c,o.k,s*.16);OUT(o,.045,clr(o.k,'#ffffff',.35));noShadow(c);
    const q=layer(o);q.globalCompositeOperation='source-over';INK(o,'#000',0,0,c);c.save();c.globalCompositeOperation='destination-out';INK(o,'#000');c.restore();
    RELIEF(o,(p,C)=>{const r=p.r**1.6,sp=spec(p,-.4,-.72,.56,30),bk=spec(p,.45,.62,.6,12),t=smooth(.1,.55,p.e)*(1-smooth(.55,.9,p.e));for(let j=0;j<3;j++)C[j]=(40+k[j]*.35)*(1-r)+l[j]*r+sp*255+bk*k[j]*.7;C[3]=clamp(.3+t*.22+r*.75+sp+bk*.5,0,1)},{edge:.022,dome:.08})}},
  {id:'liquid',n:'Liquid',f:'fredoka',k:'#dfe7f5',sp:.06,lg:.46,p(o){const c=o.c,s=o.s,k=hex(o.k),z=feet(o,Math.ceil(o.w/s*3),o.seed);shadow(c,'rgba(0,0,0,.7)',s*.14,s*.04);OUT(o,.05,'#0b0d14');noShadow(c);
    RELIEF(o,(p,C)=>metal(p,C,k,lumi(o.k)>215?.12:.85,Math.sin(p.u*5+p.v*3)*.05),{edge:.03,dome:.095,flat:.42,shape(q){OUT(o,.035,'#fff',0,0,q);q.fillStyle='#fff';for(const [x,r] of z){if(r<.25)continue;const l=s*(.06+r*.26),w=s*.017,b=s*(.024+r*.022);q.beginPath();q.moveTo(x-w*3,o.y-s*.03);q.quadraticCurveTo(x-w,o.y+s*.015,x-w*.7,o.y+l);q.lineTo(x+w*.7,o.y+l);q.quadraticCurveTo(x+w,o.y+s*.015,x+w*3,o.y-s*.03);q.fill();q.beginPath();q.ellipse(x,o.y+l+b*.4,b*.8,b*1.25,0,0,7);q.fill()}}})}},
  {id:'chrome',n:'Chrome',f:'trade-winds',k:'#e6ecf7',sp:.075,lg:.28,sl:.08,p(o){const c=o.c,s=o.s,k=hex(o.k),pl=lumi(o.k)>215;shadow(c,'rgba(0,0,0,.8)',s*.13,s*.03);OUT(o,.07,'#07080c');noShadow(c);RELIEF(o,(p,C)=>metal(p,C,k,pl?.08:.85,(p.v+.36)*.35,STEEL),{edge:.022,dome:.05,flat:.5});
    for(let i=0;i<Math.max(1,o.w/s*.55);i++){const g=o.g[Math.floor(rnd(i,o.seed)*o.g.length)],x=o.x+g.x+g.w*(.3+.4*rnd(i,3)),y=o.y-s*(.1+.62*rnd(i,4)),r=s*(.14+.1*rnd(i,5));c.save();c.globalCompositeOperation='lighter';c.translate(x,y);for(const a of[0,Math.PI/2]){c.rotate(a);const h=c.createLinearGradient(-r,0,r,0);h.addColorStop(0,'rgba(255,255,255,0)');h.addColorStop(.5,'rgba(255,255,255,.95)');h.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=h;c.beginPath();c.moveTo(-r,0);c.quadraticCurveTo(0,s*.008,r,0);c.quadraticCurveTo(0,-s*.008,-r,0);c.fill()}c.restore()}}},
  {id:'ballon',n:'Ballon',f:'chango',k:'#ff3fa4',sp:.075,lg:.34,p(o){const c=o.c,s=o.s,T=tiles(),k=hex(o.k),dk=hex(clr(o.k,'#120010',.72)),lt=hex(clr(o.k,'#ffffff',.55));shadow(c,'rgba(0,0,0,.6)',s*.15,s*.06);OUT(o,.05,clr(o.k,'#120010',.6));noShadow(c);
    RELIEF(o,(p,C)=>{const w=(p.at(T.no,2.2)-.5)*p.e*1.5;p.x+=w*.7;p.y+=w*.5;const nl=1/Math.hypot(p.x,p.y,p.z);p.x*=nl;p.y*=nl;p.z*=nl;const t=clamp(.52-.62*p.y-.2*p.x,0,1),bd=smooth(.62,.72,t)-smooth(.8,.9,t),sp=spec(p,-.36,-.76,.53,34)*255+spec(p,.55,.5,.66,20)*60,r=smooth(.75,1,p.r)*.25;for(let j=0;j<3;j++){const v=t<.5?dk[j]+(k[j]-dk[j])*t*2:k[j]+(lt[j]-k[j])*(t*2-1);C[j]=v+(255-v)*(bd*.22+r)+sp}},{edge:.03,dome:.12,flat:.42,shape:q=>OUT(o,.03,'#fff',0,0,q)});
    {const q=layer(o);q.setLineDash([s*.018,s*.034]);q.lineCap='butt';OUT(o,.085,'rgba(255,255,255,.3)',0,0,q);q.setLineDash([]);OUT(o,.03,clr(o.k,'#ffffff',.35),0,0,q);q.globalCompositeOperation='destination-in';q.globalAlpha=1;INK(o,'#fff',0,0,q);put(o,q)}}},
  {id:'racing',n:'Neon Racing',f:'racing-sans-one',k:'#a24dff',sp:.03,lg:.34,sl:.12,p(o){const c=o.c,s=o.s,l=clr(o.k,'#ffffff',.35);c.save();c.globalCompositeOperation='lighter';for(let i=0;i<13;i++){const y=o.y-s*(.02+.7*rnd(i,o.seed)),w=s*(.25+.75*rnd(i,2)),x=o.x+o.w*(rnd(i,3)>.6?.4*rnd(i,4):0);c.fillStyle=gradX(c,x-w,x+s*.15,['rgba(0,0,0,0)',l]);c.globalAlpha=.85;c.fillRect(x-w,y,w+s*.15,s*(.007+.014*rnd(i,5)))}c.restore();
    for(const b of[.42,.22,.1]){shadow(c,o.k,s*b);OUT(o,.075,o.k)}noShadow(c);OUT(o,.03,clr(o.k,'#ffffff',.55));INK(o,'#fff')}},
  {id:'speed',n:'Speed',f:'racing-sans-one',k:'#a24dff',sp:.045,lg:.32,sl:.14,p(o){const c=o.c,s=o.s;shadow(c,'rgba(0,0,0,.5)',s*.1,s*.05);OUT(o,.15,'#07060a',.03,.03);noShadow(c);OUT(o,.15,'#07060a');c.fillStyle=o.k;for(const g of o.g){const x=o.x+g.x+s*.05;for(let i=0;i<5;i++){const y=o.y-s*(.07+i*.145),l=s*(.1+.15*rnd(i+g.i*5,o.seed));c.beginPath();c.moveTo(x,y-s*.045);c.lineTo(x-l,y);c.lineTo(x,y+s*.035);c.fill()}}
    MASK(o,q=>{fill(o,q,'#fff');q.fillStyle=o.k;for(const g of o.g)for(let i=0;i<5;i++){const x=o.x+g.x-s*.02,y=o.y-s*(.07+i*.145),l=s*(.07+.14*rnd(i+g.i*5,o.seed+2));q.beginPath();q.moveTo(x,y-s*.04);q.lineTo(x+l,y);q.lineTo(x,y+s*.03);q.fill()}})}},
  {id:'glitch',n:'Glitch',f:'archivo-black',k:'#ff2bd6',sp:.05,lg:.24,sl:.16,p(o){const c=o.c,s=o.s,q=layer(o);const cy=clr(o.k,'#00e5ff',1);shadow(c,'rgba(0,0,0,.55)',s*.1);INK(o,'rgba(0,0,0,.4)');noShadow(c);INK(o,cy,-.03,.01,q);INK(o,o.k,.03,-.006,q);INK(o,'#fff',0,0,q);
    const v=q.canvas,R=q.getTransform().a,n=22,y0=(o.y-s)*R,hh=s*1.25*R/n;c.save();c.setTransform(1,0,0,1,0,0);for(let i=0;i<n;i++){const d=rnd(i,o.seed)>.6?(rnd(i,o.seed+5)-.5)*s*.2*R:0;c.drawImage(v,0,y0+i*hh,v.width,hh+.6,d,y0+i*hh,v.width,hh+.6)}c.restore();
    for(let i=0;i<7;i++){c.fillStyle=i%2?cy:o.k;const x=o.x+(rnd(i,o.seed+1)*1.1-.1)*o.w;c.fillRect(x,o.y-s*.74*rnd(i,o.seed+2),s*(.1+.3*rnd(i,3)),s*.016)}}},
  {id:'vhs',n:'VHS',f:'vt323',k:'#8a3cff',sp:.03,lg:.3,sl:.06,p(o){const c=o.c,s=o.s;c.save();c.globalCompositeOperation='lighter';for(let i=0;i<30;i++){const y=o.y-s*(.95-1.2*rnd(i,o.seed)),w=s*(.3+1.1*rnd(i,2)),x=o.x-s*.3+rnd(i,3)*(o.w);c.globalAlpha=.25+.45*rnd(i,4);c.fillStyle=gradX(c,x,x+w,['rgba(0,0,0,0)',o.k,'rgba(0,0,0,0)']);c.fillRect(x,y,w,s*.012)}c.restore();
    shadow(c,o.k,s*.12);INK(o,o.k,-.028,.004);noShadow(c);INK(o,clr(o.k,'#4fd8ff',.8),.026,0);MASK(o,q=>{fill(o,q,'#fff');q.fillStyle='rgba(30,10,70,.32)';for(let y=-1;y<.4;y+=.042)q.fillRect(o.x-s,o.y+y*s,o.w+s*2,s*.016)})}},
  {id:'broken',n:'Broken',f:'anton',k:'#a24dff',sp:.055,lg:.3,p(o){const c=o.c,s=o.s,T=tiles(),k=hex(o.k),of=rnd(o.seed,3);for(let i=7;i>0;i--)INK(o,clr('#5a5660','#1b181f',i/7),0,i*.011);shadow(c,o.k,s*.12);INK(o,'#6d6974');noShadow(c);
    RELIEF(o,(p,C)=>{const n=p.at(T.no,1.1),f=p.at(T.no,3.1),cr=p.at(T.cr,.55,of),big=p.at(T.no,.2,of),l=.62+.38*clamp(-p.x*.55-p.y*.85+p.z*.5,-1,1),v=(150+n*95+(f-.5)*44)*l*1.12,a=smooth(.075,.025,cr),gl=smooth(.44,.52,big),ho=smooth(.26,.0,cr)*gl;for(let j=0;j<3;j++){const g=v*(j===2?1.02:.98)*(1-a*.88);C[j]=g*(1-ho*.85)+k[j]*ho*1.35+smooth(.045,0,cr)*gl*170}},{edge:.014,dome:.03,flat:.6})}},
  {id:'optical',n:'Optical',f:'monoton',k:'#ffffff',sp:.02,lg:.26,p(o){shadow(o.c,'rgba(0,0,0,.85)',o.s*.12);OUT(o,.05,'rgba(8,6,12,.55)');noShadow(o.c);OUT(o,.012,o.k);INK(o,o.k)}},
  {id:'neon',n:'Neon',f:'audiowide',k:'#a24dff',sp:.04,lg:.34,p(o){const c=o.c;for(const b of[.5,.28,.12]){shadow(c,o.k,o.s*b);OUT(o,.05,o.k)}noShadow(c);OUT(o,.02,clr(o.k,'#ffffff',.7));INK(o,clr(o.k,'#ffffff',.9))}}
];
STYLES.push(
  {id:'neonrohr',n:'Neonröhre',f:'tilt-neon',k:'#ff3fa4',sp:.05,lg:.34,p(o){LED(o,o.k,.075,{core:.88})}},
  {id:'neonbunt',n:'Neon Bunt',f:'tilt-neon',k:'#ff3fa4',sp:.06,lg:.34,p(o){const L=[0,-128,-52,-172,85,60].map(d=>hue(o.k,d));LED(o,g=>L[(g.i+o.i*2)%6],.08,{core:.85})}},
  {id:'neonlauf',n:'Neon Verlauf',f:'unbounded',k:'#ff3fa4',sp:.03,lg:.36,p(o){const a=hue(o.k,0),b=hue(o.k,-65),d=hue(o.k,-135),n=Math.max(1,o.g.length-1);LED(o,g=>{const t=g.i/n;return t<.5?clr(a,b,t*2):clr(b,d,t*2-1)},.05,{core:.12});
    MASK(o,q=>{const w=gradX(q,o.x,o.x+o.w,[a,b,d]);fill(o,q,w);q.fillStyle=gradY(q,o.y-o.s*.74,o.y,['rgba(255,255,255,.7)','rgba(255,255,255,.1)','rgba(255,255,255,0)']);q.fillRect(o.x-o.s,o.y-o.s,o.w+o.s*2,o.s*1.2)})}},
  {id:'neonrand',n:'Neon Kontur',f:'anton',k:'#2fe6c8',sp:.06,lg:.3,p(o){LED(o,o.k,.055,{hollow:.88})}},
  {id:'neonduo',n:'Neon Doppelt',f:'lilita-one',k:'#ff3fa4',sp:.12,lg:.42,p(o){const c=o.c,s=o.s,b=hue(o.k,-140);LED(o,o.k,.17,{hollow:0,core:.1,glow:[.42,.2]});OUT(o,.2,clr(o.k,'#ffffff',.5));OUT(o,.15,clr(o.k,'#0a0416',.82));INK(o,clr(b,'#0a0416',.8));for(const z of[.16,.07]){shadow(c,b,s*z);OUT(o,.035,b)}noShadow(c);OUT(o,.016,clr(b,'#ffffff',.8))}},
  {id:'neonschild',n:'Neon Schild',f:'bebas-neue',k:'#4db4f5',sp:.05,lg:.52,wg:.52,p(o){const c=o.c,s=o.s,b=hue(o.k,115),R=(lw,st)=>{const x=o.x-s*.17,y=o.y-o.asc-s*.14,w=o.w+s*.34,h=o.asc+o.dsc+s*.28,r=s*.13;c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();if(lw){c.lineWidth=s*lw;c.strokeStyle=st;c.stroke()}else{c.fillStyle=st;c.fill()}};
    R(0,'rgba(8,4,18,.62)');for(const z of[.34,.16,.07]){shadow(c,b,s*z);R(.034,b)}noShadow(c);R(.014,clr(b,'#ffffff',.85));LED(o,o.k,.05,{core:.88,glow:[.34,.18,.08]})}},
  {id:'neon80',n:'Neon 80er',f:'bowlby-one',k:'#ff3fa4',sp:.05,lg:.36,p(o){const c=o.c,s=o.s,k=hue(o.k,0),b=hue(o.k,-150);LED(o,b,.1,{core:0,glow:[.4,.2]});OUT(o,.07,'#12051f');MASK(o,q=>{fill(o,q,gradY(q,o.y-s*.74,o.y,[hue(o.k,75),hue(o.k,45),k,hue(o.k,-45)]));q.fillStyle='#160526';for(let i=0;i<6;i++)q.fillRect(o.x-s,o.y-s*(.36-i*.062),o.w+s*2,s*(.008+i*.0055))})}},
  {id:'cover',n:'Magazin Cover',f:'dm-serif-display',k:'#ffffff',sp:-.015,lg:.16,wg:.24,p(o){const c=o.c;shadow(c,'rgba(0,0,0,.6)',o.s*.16,o.s*.03);INK(o,o.k);noShadow(c);INK(o,o.k)}},
  {id:'magbunt',n:'Magazin Bunt',f:'anton',mix:['anton','bowlby-one','dm-serif-display','ultra','lilita-one','bodoni-moda','archivo-black'],k:'#ff3fa4',lg:.44,wg:.36,p(o){
    const c=o.c,s=o.s,L=[hue(o.k,0),'#fffdf6',hue(o.k,-140),hue(o.k,75),'#17131c',hue(o.k,-60)];for(const g of o.g){const r=i=>rnd(g.i*5.3+i,o.seed),p=L[(g.i*5+o.i*3+Math.floor(o.seed))%6],a=-g.w/2-s*(.06+r(5)*.06),b=g.w/2+s*(.06+r(6)*.06),y0=-g.h-s*(.07+r(7)*.08),y1=g.d+s*(.07+r(8)*.08),P=m=>{c.beginPath();c.moveTo(a-m+r(1)*s*.05,y0-m);c.lineTo(b+m,y0-m+r(2)*s*.06);c.lineTo(b+m-r(3)*s*.05,y1+m);c.lineTo(a-m,y1+m-r(4)*s*.06);c.closePath()};
      c.save();c.translate(o.x+g.x+g.w/2,o.y+(r(9)-.5)*s*.11);c.rotate((r(10)-.5)*.2);shadow(c,'rgba(0,0,0,.6)',s*.07,s*.04,s*.02);P(s*.022);c.fillStyle='#fff';c.fill();noShadow(c);P(0);c.fillStyle=p;c.fill();c.save();c.clip();grain(c,a,y0,b,y1,s,o.seed+g.i,18);c.restore();c.font=g.f;c.fillStyle=lumi(p)>105?'#120f16':'#fff';c.fillText(g.ch,-g.w/2,0);c.restore()}}},
  {id:'schlag',n:'Schlagzeile',f:'league-gothic',k:'#ffd83d',sp:.015,lg:.4,wg:.27,p(o){const c=o.c,s=o.s,p=[o.k,'#141118','#fffdf6','#141118'][o.i],a=o.x-s*.11,b=o.x+o.w+s*.11,y0=o.y-o.asc-s*.1,y1=o.y+o.dsc+s*.1;c.save();c.translate(o.x+o.w/2,o.y-s*.36);c.rotate((rnd(o.i,o.seed)-.5)*.05);c.translate(-o.x-o.w/2,s*.36-o.y);shadow(c,'rgba(0,0,0,.5)',s*.1,s*.04);c.fillStyle=p;c.fillRect(a,y0,b-a,y1-y0);noShadow(c);INK(o,lumi(p)>120?'#120f16':'#fff');c.restore()}},
  {id:'textmarker',n:'Textmarker',f:'abril-fatface',k:'#ffd83d',sp:.01,lg:.42,wg:.3,p(o){const c=o.c,s=o.s,a=o.x-s*.2,b=o.x+o.w+s*.2,y0=o.y-o.asc-s*.2,y1=o.y+o.dsc+s*.2;c.save();c.translate(0,(rnd(o.i,o.seed)-.5)*s*.06);shadow(c,'rgba(0,0,0,.6)',s*.1,s*.04);SCRAP(c,a,y0,b,y1,s,o.seed,.05,s*.018);c.fillStyle='#fffefa';c.fill();noShadow(c);SCRAP(c,a,y0,b,y1,s,o.seed+3,.045);c.fillStyle='#ece6d8';c.fill();c.save();c.clip();
    c.fillStyle='rgba(40,34,28,.3)';for(const y of[y0+s*.045,y0+s*.095,y1-s*.11,y1-s*.06]){let x=a+s*.04;while(x<b){const w=s*(.03+rnd(x,y)*.09);c.fillRect(x,y,w,s*.018);x+=w+s*.022}}grain(c,a,y0,b,y1,s,o.seed,60);c.restore();
    c.globalCompositeOperation='multiply';c.fillStyle=lumi(o.k)<70?'#ffd83d':clr(o.k,'#ffffff',.12);const m=o.y-s*.34,h=s*.3;c.beginPath();c.moveTo(a+s*.07,m-h);c.lineTo(b-s*.03,m-h-s*.03);c.lineTo(b-s*.07,m+h);c.lineTo(a+s*.03,m+h+s*.03);c.fill();c.restore();c.save();c.translate(0,(rnd(o.i,o.seed)-.5)*s*.06);INK(o,'#15121a');c.restore()}},
  {id:'papier',n:'Gerissenes Papier',f:'anton',k:'#17131c',sp:.02,lg:.44,wg:.32,p(o){const c=o.c,s=o.s,a=o.x-s*.17,b=o.x+o.w+s*.17,y0=o.y-o.asc-s*.14,y1=o.y+o.dsc+s*.14;c.save();c.translate(o.x+o.w/2,o.y-s*.36);c.rotate((rnd(o.i,o.seed)-.5)*.06);c.translate(-o.x-o.w/2,s*.36-o.y);shadow(c,'rgba(0,0,0,.65)',s*.1,s*.045);SCRAP(c,a,y0,b,y1,s,o.seed,.1,s*.04);c.fillStyle='#f6f2ea';c.fill();noShadow(c);SCRAP(c,a,y0,b,y1,s,o.seed+5,.06);c.fillStyle=o.k;c.fill();c.save();c.clip();grain(c,a,y0,b,y1,s,o.seed,70);c.restore();INK(o,lumi(o.k)>140?'#120f16':'#fff');c.restore()}},
  {id:'zerrissen',n:'Zerrissen',f:'anton',k:'#ffffff',sp:.03,lg:.36,p(o){const c=o.c,s=o.s,q=layer(o),R=q.getTransform().a,mx=o.x+o.w/2,e=lumi(o.k)>140?clr(o.k,'#7d3cff',.62):'#f6f2ea',n=Math.max(6,Math.round(o.w/s*12)),L=[];INK(o,'#fff',0,0,q);
    for(let i=0;i<=n;i++){const t=i/n;L.push([o.x-s*.5+(o.w+s)*t,o.y-s*(.36+(t-.5)*.16)+(rnd(i,o.seed)-.5)*s*.075])}
    const half=(up,m,col)=>{const l=layer(o);l.drawImage(q.canvas,0,0,q.canvas.width/R,q.canvas.height/R);l.globalCompositeOperation='source-in';l.fillStyle=col;l.fillRect(o.x-s*2,o.y-s*2,o.w+s*4,s*4);l.globalCompositeOperation='destination-in';l.beginPath();L.forEach((p,i)=>i?l.lineTo(p[0],p[1]+m):l.moveTo(p[0],p[1]+m));l.lineTo(o.x+o.w+s,up?o.y-s*3:o.y+s*3);l.lineTo(o.x-s,up?o.y-s*3:o.y+s*3);l.fillStyle='#000';l.fill();return l.canvas};
    for(const up of[false,true]){const d=up?-1:1;c.save();c.translate(mx+d*s*.035,o.y-s*.36+d*s*.03);c.rotate(d*Math.min(.018,.02*s/o.w*2));c.translate(-mx,s*.36-o.y);shadow(c,'rgba(0,0,0,.7)',s*.09,s*.035);const w=q.canvas.width/R,h=q.canvas.height/R;c.drawImage(half(up,0,e),0,0,w,h);noShadow(c);c.drawImage(half(up,d*s*.04,o.k),0,0,w,h);c.restore()}}},
  {id:'tropf',n:'Tropfend',f:'rubik-wet-paint',k:'#c8ff3e',sp:.04,lg:.36,p(o){const c=o.c;shadow(c,'rgba(0,0,0,.8)',o.s*.14,o.s*.03);OUT(o,.06,'#0b0812');noShadow(c);MASK(o,q=>{fill(o,q,gradY(q,o.y-o.s*.76,o.y+o.s*.15,[clr(o.k,'#ffffff',.55),o.k,clr(o.k,'#07130a',.28)]));OUT(o,.028,'rgba(255,255,255,.55)',.012,.014,q)})}},
  {id:'pop3d',n:'3D Pop',f:'lilita-one',k:'#a24dff',sp:.05,lg:.4,rot:-.03,p(o){const c=o.c,s=o.s,d=clr(o.k,'#0a0416',.55);shadow(c,'rgba(0,0,0,.55)',s*.12,s*.07);OUT(o,.13,'#0d0816',.06,.07);noShadow(c);for(let i=10;i>=0;i--)OUT(o,.13,'#0d0816',i*.0075,i*.0085);for(let i=9;i>0;i--)INK(o,i>5?d:o.k,i*.0075,i*.0085);INK(o,'#fff')}}
);
/* ---------- Techno, Gothic und die Schriften aus TikTok und Reels ---------- */
// Schriftbild verbiegen: fn(u,v,p) schreibt nach p.u und p.v, woher das Bild an dieser Stelle kommt (in Schriftgrößen ab Wortanfang)
function WARP(o,q,fn){
  const w=q.canvas.width,h=q.canvas.height,a=q.getImageData(0,0,w,h).data,D=q.createImageData(w,h),d=D.data,R=q.getTransform().a,px=o.s*R,x0=o.x*R,y0=o.y*R,p={u:0,v:0};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){fn((x-x0)/px,(y-y0)/px,p);const X=p.u*px+x0,Y=p.v*px+y0,i=Math.floor(X),j=Math.floor(Y);if(i<0||j<0||i>w-2||j>h-2)continue;const f=X-i,g=Y-j,n=(j*w+i)*4,k=(y*w+x)*4;const l=a[n+3]*(1-f)*(1-g),m=a[n+7]*f*(1-g),r=a[n+w*4+3]*(1-f)*g,e=a[n+w*4+7]*f*g,z=l+m+r+e;
    if(z>0){for(let j=0;j<3;j++)d[k+j]=(a[n+j]*l+a[n+4+j]*m+a[n+w*4+j]*r+a[n+w*4+4+j]*e)/z;d[k+3]=z}}
  q.putImageData(D,0,0);return q;
}
// Wort nur auf eine Ebene malen, Farbe fs
const MONO=(o,fs='#fff')=>{const q=layer(o);INK(o,fs,0,0,q);return q};
// Wie voll ist die Schrift an einem Punkt? Für Leuchtpunkte und Druckraster
function COVER(o){const q=MONO(o),R=q.getTransform().a,w=q.canvas.width,h=q.canvas.height,d=q.getImageData(0,0,w,h).data;return (x,y,r)=>{let n=0;for(const [a,b] of [[0,0],[-r,-r],[r,-r],[-r,r],[r,r]]){const X=Math.round((x+a)*R),Y=Math.round((y+b)*R);if(X>=0&&Y>=0&&X<w&&Y<h)n+=d[(Y*w+X)*4+3]}return n/1275}}
// Dornen wie bei Tribal-Tattoos: läuft von x,y in Richtung a spitz zu, k krümmt
function DORN(c,x,y,l,b,a,k){c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(-b,0);c.bezierCurveTo(-b*.7,l*.3,k*l*.5,l*.62,k*l,l);c.bezierCurveTo(k*l*.5+b*.9,l*.5,b*1.1,l*.28,b,0);c.closePath();c.fill();c.restore()}
STYLES.push(
  {id:'gothic',n:'Gothic',f:'unifrakturcook',k:'#ffffff',low:1,tc:1,sp:.01,lg:.3,wg:.3,p(o){const c=o.c,s=o.s;shadow(c,'rgba(0,0,0,.85)',s*.14,s*.03);OUT(o,.05,'#08060c');noShadow(c);INK(o,o.k)}},
  {id:'gothneon',n:'Gothic Neon',f:'pirata-one',k:'#c8ff3e',low:1,tc:1,sp:.05,lg:.36,p(o){LED(o,o.k,.06,{core:.72})}},
  {id:'tribal',n:'Tribal',f:'new-rocker',k:'#ffffff',low:1,tc:1,sp:.02,lg:.74,wg:1.3,mw:790,p(o){const c=o.c,s=o.s,q=layer(o),m=o.x+o.w/2,P=Math.PI;q.fillStyle='#fff';INK(o,'#fff',0,0,q);
    for(const e of [-1,1]){const x=e<0?o.x-s*.04:o.x+o.w+s*.04,a=-e*P/2,g=o.g[e<0?0:o.g.length-1],h=/[a-zäöüß]/.test(g.ch)&&!/[bdfhklt]/.test(g.ch)?.27:.36;DORN(q,x,o.y-s*h,s*.72,s*.06,a,0);DORN(q,x-e*s*.03,o.y-s*(h+.15),s*.5,s*.055,a-e*.35,e*.38);DORN(q,x-e*s*.03,o.y-s*(h-.15),s*.5,s*.055,a+e*.35,-e*.38)}
    for(const e of [-1,1]){const L=Math.min(o.w*.52,s*1.7),y=o.y+s*.13;DORN(q,m-e*s*.04,y,L,s*.05,-e*P/2-e*.02,-e*.1);DORN(q,m+e*L*.3,y,s*.26,s*.035,-e*.7,-e*.35);DORN(q,m+e*L*.55,y-s*.01,s*.17,s*.026,-e*.8,-e*.35)}
    DORN(q,m,o.y+s*.1,s*.36,s*.06,0,0);
    q.globalCompositeOperation='source-in';fill(o,q,o.k);shadow(c,'rgba(0,0,0,.9)',s*.12);put(o,q);noShadow(c);put(o,q)}},
  {id:'hardcore',n:'Hardcore',f:'new-rocker',k:'#a24dff',low:1,tc:1,sp:.07,lg:.4,p(o){const c=o.c,s=o.s;shadow(c,'rgba(0,0,0,.7)',s*.14,s*.05);OUT(o,.24,o.k);noShadow(c);OUT(o,.24,o.k);OUT(o,.15,'#09060f');INK(o,'#ffffff')}},
  {id:'rave90',n:'Rave 90er',f:'michroma',k:'#c8ff3e',sp:.1,lg:.42,wg:.5,p(o){const c=o.c,s=o.s;shadow(c,'rgba(0,0,0,.6)',s*.12);OUT(o,.26,o.k);noShadow(c);OUT(o,.215,'#08070c');OUT(o,.075,o.k);INK(o,o.k)}},
  {id:'breit',n:'Extrabreit',f:'special-gothic-expanded-one',k:'#ffffff',sp:-.012,lg:.16,wg:.26,p(o){shadow(o.c,'rgba(0,0,0,.6)',o.s*.14,o.s*.02);INK(o,o.k);noShadow(o.c);INK(o,o.k)}},
  {id:'led',n:'LED Tafel',f:'archivo-black',k:'#ff8a2a',sp:.06,lg:.44,wg:.36,p(o){const c=o.c,s=o.s,V=COVER(o),e=s*.058,a=o.x-s*.13,y0=o.y-o.asc-s*.13,w=o.w+s*.26,h=o.asc+o.dsc+s*.26,nx=Math.floor(w/e),ny=Math.floor(h/e),P=(L,r,f)=>{const R=c.getTransform().a,n=Math.ceil(r*2*R)+2,d=newCanvas(n,n),q=d.getContext('2d');q.fillStyle=f;q.beginPath();q.arc(n/2,n/2,r*R,0,7);q.fill();for(const [x,y] of L)c.drawImage(d,x-n/2/R,y-n/2/R,n/R,n/R)},ox=a+(w-nx*e)/2+e/2,oy=y0+(h-ny*e)/2+e/2,an=[],aus=[];
    shadow(c,'rgba(0,0,0,.6)',s*.12,s*.03);c.fillStyle='#0b0a0d';box(c,a,y0,w,h,s*.04);shadow(c,o.k,s*.1);INK(o,clr(o.k,'#0b0a0d',.6));noShadow(c);
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=ox+i*e,y=oy+j*e;(V(x,y,e*.3)>.5?an:aus).push([x,y])}P(aus,e*.27,clr(o.k,'#0b0a0d',.84));P(an,e*.43,o.k);P(an,e*.2,clr(o.k,'#ffffff',.6))}},
  {id:'pixel',n:'Pixel',f:'pixelify-sans',k:'#2fe6c8',sp:.04,lg:.32,p(o){const c=o.c;c.lineJoin='miter';shadow(c,'rgba(0,0,0,.5)',o.s*.1);OUT(o,.14,'#0a0812',.03,.03);noShadow(c);INK(o,'#0a0812',.07,.07);INK(o,hue(o.k,-70),.04,.04);INK(o,o.k);c.lineJoin='round'}},
  {id:'waerme',n:'Wärmebild',f:'dela-gothic-one',k:'#ff5a2a',sp:.03,lg:.3,p(o){const c=o.c,s=o.s,T=tiles(),L=lut([[0,hue(o.k,-128)],[.3,hue(o.k,-62)],[.55,hue(o.k,0)],[.8,hue(o.k,36)],[1,'#ffffff']]);for(const b of [.3,.12]){shadow(c,hue(o.k,-128),s*b);OUT(o,.03,hue(o.k,-128))}noShadow(c);
    RELIEF(o,(p,C)=>{const t=clamp((p.h-.42)*1.75+(p.at(T.no,.55)-.5)*.75,0,1)*256|0,g=(rnd(Math.floor(p.u*120),Math.floor(p.v*120))-.5)*26;for(let j=0;j<3;j++)C[j]=L[t*3+j]+g},{edge:.02,dome:.11})}},
  {id:'echo',n:'Echo',f:'anton',k:'#ffffff',sp:.02,lg:1.02,wg:.24,p(o){const c=o.c,s=o.s;for(let i=3;i>0;i--)for(const d of [-1,1]){const q=layer(o);OUT(o,.022,o.k,0,d*i*.17,q);q.globalCompositeOperation='destination-out';INK(o,'#000',0,d*(i-1)*.17,q);c.globalAlpha=[0,.95,.6,.3][i];put(o,q)}c.globalAlpha=1;shadow(c,'rgba(0,0,0,.5)',s*.08);INK(o,o.k);noShadow(c)}},
  {id:'gezogen',n:'Gezogen',f:'anton',k:'#ffffff',sp:.03,lg:.86,wg:.28,p(o){const c=o.c,s=o.s,z=.32,m=-.54,q=WARP(o,MONO(o,o.k),(u,v,p)=>{p.u=u;p.v=v<m-z?v+z:v>m+z?v-z:m});shadow(c,'rgba(0,0,0,.6)',s*.13,s*.03);put(o,q);noShadow(c)}},
  {id:'welle',n:'Acid Welle',f:'dela-gothic-one',k:'#c8ff3e',sp:.03,lg:.5,p(o){const c=o.c,s=o.s,q=layer(o),f=o.seed;OUT(o,.2,o.k,0,0,q);OUT(o,.15,'#08070c',0,0,q);INK(o,o.k,0,0,q);WARP(o,q,(u,v,p)=>{p.u=u+.05*Math.sin(v*8+u*3+f);p.v=v+.085*Math.sin(u*4.6+f)+.03*Math.sin(u*11+v*5)});shadow(c,'rgba(0,0,0,.55)',s*.12,s*.03);put(o,q);noShadow(c)}},
  {id:'etikett',n:'Etikett',f:'kode-mono',k:'#ffffff',sp:-.01,lg:.72,wg:.42,p(o){const c=o.c,s=o.s,ink=lumi(o.k)>120?'#0c0b0f':'#ffffff',a=o.x-s*.14,w=o.w+s*.28,y0=o.y-o.asc-s*.13,y1=o.y+s*.4;shadow(c,'rgba(0,0,0,.55)',s*.12,s*.04);c.fillStyle=o.k;c.fillRect(a,y0,w,y1-y0);noShadow(c);OUT(o,.03,ink);INK(o,ink);
    c.fillStyle=ink;let x=a+s*.08,i=0;const e=a+w-s*.08;while(x<e){const b=s*(.008+.026*rnd(i,o.seed)**2);if(x+b<e)c.fillRect(x,o.y+s*.13,b,s*.19);x+=b+s*(.01+.022*rnd(i++,o.seed+3))}}},
  {id:'randvoll',n:'Randvoll',f:'anton',k:'#ffffff',bl:1,sp:.004,lg:.075,wg:.2,p(o){shadow(o.c,'rgba(0,0,0,.6)',o.s*.1,o.s*.02);INK(o,o.k);noShadow(o.c);INK(o,o.k)}},
  {id:'hochserif',n:'Hohe Serife',f:'instrument-serif',k:'#f6eddb',sp:.004,lg:.7,wg:.22,p(o){const c=o.c,s=o.s,q=layer(o),m=o.y-s*.36;q.translate(0,m);q.scale(1,1.62);q.translate(0,-m);OUT(o,.022,'#fff',0,0,q);INK(o,'#fff',0,0,q);
    const w=q.canvas.width,h=q.canvas.height,im=q.getImageData(0,0,w,h),d=im.data,k=hex(o.k),z=o.s*c.getTransform().a;for(let i=0;i<w*h;i++){const v=d[i*4+3];if(!v)continue;const x=i%w,y=(i-x)/w;d[i*4]=k[0];d[i*4+1]=k[1];d[i*4+2]=k[2];if(rnd(Math.floor(x/z*150),Math.floor(y/z*150))>.965)d[i*4+3]=v*.6}q.putImageData(im,0,0);shadow(c,'rgba(0,0,0,.65)',s*.13,s*.02);put(o,q);noShadow(c)}},
  {id:'abgenutzt',n:'Abgenutzt',f:'anton',k:'#ffffff',sp:.012,lg:.16,p(o){const T=tiles(),k=hex(o.k);shadow(o.c,'rgba(0,0,0,.75)',o.s*.2);OUT(o,.07,'rgba(10,8,14,.62)');noShadow(o.c);INK(o,'rgba(0,0,0,.45)');
    RELIEF(o,(p,C)=>{const g=rnd(Math.floor(p.u*190),Math.floor(p.v*190)),n=p.at(T.no,.8),f=p.at(T.no,3.4),l=T.no[((p.v*.5*TL|0)%TL+TL)%TL*TL+((p.u*5.5*TL|0)%TL+TL)%TL],v=n*.62+f*.3+(l-.5)*.42+(g-.5)*.3+p.e*.13;C[0]=k[0];C[1]=k[1];C[2]=k[2];C[3]=1-smooth(.61,.7,v)*.92},{edge:.012,dome:.03})}},
  {id:'wisch',n:'Wischer',f:'archivo-black',k:'#ff7a2a',sp:.03,lg:.26,p(o){const c=o.c,s=o.s,b=hue(o.k,-165),q=layer(o),n=18;INK(o,'rgba(6,4,12,.5)',0,0,c);for(let i=n;i>0;i--){q.globalAlpha=.05+.13*(1-i/n);INK(o,b,-i*.024,0,q);INK(o,o.k,i*.024,0,q)}q.globalAlpha=1;put(o,q);c.globalAlpha=.3;for(const x of [-.035,-.018,.018,.035])INK(o,'#ffffff',x);c.globalAlpha=1;INK(o,'#ffffff')}},
  {id:'tok',n:'TikTok',f:'tiktok-sans',k:'#ffffff',low:1,sp:.005,lg:.3,wg:.24,p(o){OUT(o,.17,lumi(o.k)<70?'#ffffff':'#000000');INK(o,o.k)}},
  {id:'tokbox',n:'TikTok Kasten',f:'tiktok-sans',k:'#ffffff',low:1,lg:.36,wg:.25,p(o){const c=o.c,s=o.s;c.fillStyle=o.k;const h=Math.max(s*.93,o.asc+s*.14);box(c,o.x-s*.21,o.y-h,o.w+s*.42,h+s*.21,s*.1);INK(o,lumi(o.k)<140?'#ffffff':'#000000')}},
  {id:'bigbold',n:'Fischauge',f:'archivo-black',k:'#ffffff',sp:-.01,lg:.72,p(o){const c=o.c,s=o.s,q=layer(o),w=o.w/s;OUT(o,.1,lumi(o.k)<70?'#ffffff':'#08070c',0,0,q);INK(o,o.k,0,0,q);WARP(o,q,(u,v,p)=>{const t=clamp(u/w*2-1,-1.4,1.4),z=.86+.74*Math.max(0,1-t*t);p.u=u-.05*w*Math.sin(Math.PI*clamp(t,-1,1));p.v=(v+.36)/z-.36});shadow(c,'rgba(0,0,0,.5)',s*.12,s*.04);put(o,q);noShadow(c)}},
  {id:'serif',n:'Serife',f:'instrument-serif',k:'#ffe48a',low:1,sp:.005,lg:.26,wg:.24,p(o){const c=o.c,s=o.s;shadow(c,'rgba(0,0,0,.75)',s*.12,s*.02);OUT(o,.022,o.k);noShadow(c);OUT(o,.022,o.k);INK(o,o.k)}},
  {id:'aura',n:'Aura',f:'archivo-black',k:'#4db4f5',sp:.05,lg:.34,p(o){const c=o.c,s=o.s,q=MONO(o),w=q.canvas.width,h=q.canvas.height,im=q.getImageData(0,0,w,h),d=im.data,m=new Float32Array(w*h),px=s*q.getTransform().a;for(let i=0;i<m.length;i++)m[i]=d[i*4+3]/255;const a=boxBlur(m,w,h,px*.035),b=boxBlur(m,w,h,px*.13),L=lut([[0,hue(o.k,70)],[.42,hue(o.k,35)],[.68,o.k],[1,'#ffffff']]);
    for(let i=0;i<m.length;i++){const t=clamp(a[i]*.3+b[i]*.85,0,1)*256|0;for(let j=0;j<3;j++)d[i*4+j]=L[t*3+j];d[i*4+3]=255*clamp(a[i]*1.25+b[i]*.95,0,1)}q.putImageData(im,0,0);shadow(c,'rgba(0,0,0,.5)',s*.1);put(o,q);noShadow(c)}}
);
// Gruppen für die Auswahl
const STYLECATS=[['tech','Techno & Rave'],['goth','Gothic'],['tok','TikTok & Reels'],['neon','Neon'],['mag','Zeitschrift'],['graf','Graffiti'],['fett','Fett & 3D'],['stoff','Eis & Metall'],['kaputt','Kaputt & Retro']];
const STYLEGROUP={tech:'breit randvoll hochserif echo gezogen abgenutzt wisch welle rave90 led waerme etikett',goth:'gothic gothneon hardcore tribal',tok:'tok tokbox bigbold serif aura',neon:'neonrohr neonbunt neonlauf neonrand neonduo neonschild neon80 neon racing',mag:'magbunt zeitung schlag cover textmarker papier',graf:'tag bombe schablone tropf grunge',fett:'kasten bold pop3d sticker speed',stoff:'eis glas liquid chrome ballon',kaputt:'zerrissen broken glitch vhs pixel optical'};
for(const [c,l] of Object.entries(STYLEGROUP))l.split(' ').forEach(id=>STYLES.find(s=>s.id===id).c=c);
const OLDSTYLE={block:'bold',chrom:'chrome',lila:'neon',marker:'tag',kontur:'bold',acid:'bold'};
const styleOf=id=>STYLES.find(s=>s.id===(OLDSTYLE[id]||id))||STYLES[0];
const COLORS=[['#ffffff','Weiß'],['#a24dff','Lila'],['#ff3fa4','Pink'],['#4db4f5','Eisblau'],['#2fe6c8','Türkis'],['#c8ff3e','Neongrün'],['#ffd83d','Gelb'],['#ff8a2a','Orange'],['#ff2f3d','Rot'],['#141118','Schwarz']];

/* ---------- Schriftbild bauen ---------- */
const sprites=new Map(),wordArt=new Map();
const remember=(m,k,v,max)=>{m.set(k,v);if(m.size>max)m.delete(m.keys().next().value);return v};
const recall=(m,k)=>{const v=m.get(k);if(v){m.delete(k);m.set(k,v)}return v};
// Ein Wort fertig gemalt. Teuer, deshalb gemerkt
function artOf(w,st,s,col,k,hot){
  const key=[w.w,st.id,s.toFixed(1),col,k,hot,w.i%4].join('|'),old=recall(wordArt,key);if(old)return old;
  const p=s*.75,cv=newCanvas(Math.ceil((w.x+p*2)*k),Math.ceil((s*1.1+p*2)*k)),c=cv.getContext('2d');c.scale(k,k);c.lineJoin=c.lineCap='round';c.textBaseline='alphabetic';
  st.p({c,g:w.g,x:p,y:p+s*.9,s,w:w.x,k:col,hot,i:w.i%4,asc:w.asc,dsc:w.dsc,seed:w.w.length*1.7+(w.i%4)*3.1+w.w.charCodeAt(0)%13});
  return remember(wordArt,key,{cv,p,b:p+s*.9},PHONE?60:140);
}
// words Liste, o {style,size,col,ls}, hot hervorgehobenes Wort (-1 keins), k Auflösung
function sprite(words,o,hot,k){
  const st=styleOf(o.style),ok=[st.f,...(st.mix||[])].every(x=>fontReady.has(x));
  const key=[words.join(' '),st.id,ok,o.size,hot,k,o.col,o.ls].join('|');let r=recall(sprites,key);if(r)return r;
  const m=meter,max=st.mw||930,KA=/[ÄÖÜÅÉÈÊÁÀÂÍÓÔÚÛ]/;
  const make=(w,i,s)=>{
    if(st.mix){let x=0;const g=[...w].map((ch,j)=>{const id=st.mix[Math.floor(rnd(j+2,i*7+w.length)*st.mix.length)],f=fnt(id,s*capOf(id)*(.9+rnd(j,i+3)*.26));m.font=f;const q=m.measureText(ch),v={ch,x,w:q.width,f,i:j,h:q.actualBoundingBoxAscent,d:Math.max(0,q.actualBoundingBoxDescent)};x+=q.width+s*.13;return v});return {w,i,g,x:x-s*.13,asc:s*.86,dsc:s*.1}}
    const f=fnt(st.f,s*capOf(st.f));m.font=f;const q=m.measureText(w),ls=s*((st.sp||0)+(o.ls||0)),a=[...w];
    const g=a.map((ch,j)=>{const cw=m.measureText(ch).width,v={ch,w:cw,x:m.measureText(a.slice(0,j+1).join('')).width-cw+j*ls,f,i:j};if(st.wild){v.r=(rnd(j,i+w.length)-.5)*st.wild*1.6;v.y=(rnd(j+5,i)-.5)*s*st.wild}return v});
    return {w,i,g,x:q.width+(a.length-1)*ls,asc:clamp(q.actualBoundingBoxAscent||0,s*.72,s*1.3),dsc:clamp(q.actualBoundingBoxDescent||0,0,s*.5)}};
  let s=o.size,ws=words.map((w,i)=>make(w,i,s));const wide=Math.max(...ws.map(w=>w.x));
  if(wide>max){s=s*max/wide;ws=words.map((w,i)=>make(w,i,s))}
  const wg=s*((st.wg||.3)+Math.max(0,o.ls||0)*1.5);
  const wrap=lim=>{const L=[];let c=null;for(const w of ws){if(c&&c.w+wg+w.x<=lim){w.o=c.w+wg;c.w=w.o+w.x;c.a.push(w)}else{w.o=0;c={a:[w],w:w.x};L.push(c)}}return L};
  // gleich viele Zeilen, aber möglichst ausgewogen
  const n=Math.max(wrap(max+.5).length,st.bl?Math.min(ws.length,ws.length>4?3:2):1);let lo=Math.max(...ws.map(w=>w.x)),hi=max+.5;for(let i=0;i<9&&n>1;i++){const q=(lo+hi)/2;wrap(q).length>n?lo=q:hi=q}
  const L=wrap(hi+.01);let y=0;for(const l of L)l.s=s;
  if(st.bl&&L.length>1){const z=Math.max(...L.map(l=>l.w));for(const l of L){const f=Math.min(2.6,z/l.w);l.s=s*f;l.a=l.a.map(w=>({...make(w.w,w.i,l.s),o:w.o*f}));l.w*=f}}
  const pad=Math.max(...L.map(l=>l.s))*.75;
  L.forEach((l,j)=>{const s=l.s;l.dsc=Math.max(...l.a.map(w=>w.dsc));const um=st.mix||l.a.some(w=>KA.test(w.w)),asc=um?Math.max(...l.a.map(w=>w.asc)):s*.72;l.asc=asc;y+=asc+(j?L[j-1].dsc*.7+s*(st.lg??.22):0);l.y=y});
  const ww=Math.max(...L.map(l=>l.w))+pad*2,hh=y+L[L.length-1].dsc+pad*2,cv=newCanvas(Math.ceil(ww*k),Math.ceil(hh*k)),c=cv.getContext('2d'),let_=[],col=o.col||st.k;
  if(st.sl){c.setTransform(k,0,-st.sl*k,k,st.sl*k*hh/2,0)}else c.scale(k,k);
  L.forEach(l=>{l.x=(ww-l.w)/2;l.yy=pad+l.y});
  for(const pass of[false,true])L.forEach(l=>{for(const w of l.a)if((w.i===hot)===pass){const on=pass&&!!st.one,a=artOf(w,st,l.s,col,k,on);c.globalAlpha=hot<0||pass||st.one?1:.38;c.drawImage(a.cv,l.x+w.o-a.p,l.yy-a.b,a.cv.width/k,a.cv.height/k)}});
  // Lage jedes Buchstabens für Buchstaben-Effekte
  L.forEach((l,j)=>{const y0=j?(L[j-1].yy+L[j-1].dsc+l.yy-l.asc)/2:0,y1=j<L.length-1?(l.yy+l.dsc+L[j+1].yy-L[j+1].asc)/2:hh,all=l.a.flatMap(w=>w.g.map(g=>({a:l.x+w.o+g.x,b:l.x+w.o+g.x+g.w})));
    all.forEach((g,i)=>let_.push({x:i?(all[i-1].b+g.a)/2:0,e:i<all.length-1?(g.b+all[i+1].a)/2:ww,y:y0,f:y1,m:(g.a+g.b)/2,b:l.yy-l.s*.36}))});
  return remember(sprites,key,{cv,w:ww,h:hh,k,g:let_,s},PHONE?40:90);
}

/* ---------- Bewegung ---------- */
const eo=e=>1-(1-e)**3,back=e=>1+2.7*(e-1)**3+1.7*(e-1)**2;
// d Dauer; w: ganze Zeile; l: Buchstabe für Buchstabe
const ANIMS=[
  {id:'pop',n:'Pop',d:.16,w:(e,q)=>{q.z=1+.24*(1-e)**2;q.al=.25+e}},
  {id:'hart',n:'Hart',d:.01,w:()=>{}},
  {id:'fade',n:'Weich',d:.35,w:(e,q)=>{q.al=e}},
  {id:'slam',n:'Einschlag',d:.2,w:(e,q)=>{q.z=1+1.6*(1-e)**2;q.al=e*1.6;q.after=1}},
  {id:'gross',n:'Wächst',d:.28,w:(e,q)=>{q.z=.2+.8*back(e);q.al=e*3}},
  {id:'hoch',n:'Von unten',d:.28,w:(e,q)=>{q.y=(1-eo(e))*170;q.al=e*2}},
  {id:'runter',n:'Von oben',d:.28,w:(e,q)=>{q.y=-(1-eo(e))*170;q.al=e*2}},
  {id:'links',n:'Von links',d:.28,w:(e,q)=>{q.x=-(1-eo(e))*620;q.al=e*2}},
  {id:'rechts',n:'Von rechts',d:.28,w:(e,q)=>{q.x=(1-eo(e))*620;q.al=e*2}},
  {id:'dreh',n:'Drehen',d:.32,w:(e,q)=>{q.r=-(1-eo(e))*2.4;q.z=.3+.7*eo(e);q.al=e*2}},
  {id:'kipp',n:'Umklappen',d:.3,w:(e,q)=>{q.sy=Math.max(.02,back(e));q.al=e*3}},
  {id:'dehn',n:'Dehnen',d:.24,w:(e,q)=>{q.sx=1+1.5*(1-e)**2;q.sy=.35+.65*eo(e);q.al=e*2}},
  {id:'unscharf',n:'Scharfstellen',d:.34,w:(e,q)=>{q.blur=(1-e)*26;q.al=.3+e}},
  {id:'glitch',n:'Glitch',d:.3,w:(e,q)=>{q.gl=1-e}},
  {id:'haelften',n:'Zwei Hälften',d:.26,w:(e,q)=>{q.half=(1-eo(e))*560;q.al=e*2}},
  {id:'flacker',n:'Flackern',d:.45,w:(e,q,t)=>{q.al=e>.95||rnd(Math.floor(t*28),4)<e*.9+.1?1:.12}},
  {id:'tippen',n:'Tippen',d:.05,st:.045,l:(e,q)=>{q.al=e>0?1:0}},
  {id:'fallen',n:'Fallen',d:.26,st:.035,l:(e,q)=>{q.y=-(1-back(e))*190;q.al=e*3}},
  {id:'steigen',n:'Steigen',d:.24,st:.035,l:(e,q)=>{q.y=(1-back(e))*130;q.al=e*3}},
  {id:'huepf',n:'Buchstaben-Pop',d:.24,st:.035,l:(e,q)=>{q.z=.1+.9*back(e);q.al=e*4}},
  {id:'wuerfel',n:'Durcheinander',d:.22,st:.035,mix:1,l:(e,q)=>{q.al=e*1.5;q.z=1.6-.6*eo(e)}},
  {id:'fliegen',n:'Zusammenfliegen',d:.38,st:.012,l:(e,q,i)=>{q.x=(rnd(i,5)-.5)*900*(1-eo(e));q.y=(rnd(i,6)-.5)*900*(1-eo(e));q.r=(rnd(i,8)-.5)*4*(1-eo(e));q.al=e*2}}
];
const IDLES=[['none','Ruhig'],['float','Schweben'],['zitter','Zittern'],['wipp','Wippen'],['flimmer','Flimmern'],['atmen','Atmen']];

const wordsOf=x=>x.toLocaleUpperCase('de').split(/\s+/).filter(Boolean);
const titel=w=>w.toLocaleLowerCase('de').replace(/\p{L}/u,c=>c.toLocaleUpperCase('de'));
// Die Wörter einer Zeile so geschrieben, wie der Stil sie braucht
const cased=(id,up,x)=>{if(!styleOf(id).tc)return up?wordsOf(x):x.split(/\s+/).filter(Boolean);return x.split(/\s+/).filter(Boolean).map(w=>up||/\p{Lu}{2}/u.test(w)&&w===w.toLocaleUpperCase('de')?titel(w):w)};
// Lange Wörter bekommen mehr Zeit, grob nach Silben
function wordTimes(words,dur){
  const g=words.map(w=>.5+(w.match(/[AEIOUYÄÖÜ]+/gi)||[1]).length),s=g.reduce((a,b)=>a+b,0),d=Math.min(dur*.95,s*.55);
  let t=0;return g.map(x=>{const r=t;t+=d*x/s;return r});
}
// Wird in der ausgewählten Stelle überhaupt ein Wort dieser Zeile gesungen? Reste vom Satz davor gehören nicht ins Video
const inCut=(S,l)=>{if(l.t==null||l.t>=S.start+S.len-.05)return false;if(l.t>=S.start-.12)return true;const n=l.x.split(/\s+/).filter(Boolean),w=l.w&&l.w.length===n.length?l.w:wordTimes(n,l.e-l.t);return l.e>S.start&&l.t+(w[w.length-1]||0)>=S.start-.12};
const textCfg=(S,z=1)=>({style:S.style,size:Math.round(S.size*z),col:S.col,ls:S.ls||0});
function drawText(c,S,ts,k,pulse=0){
  const l=S.lines.find(l=>l.t!=null&&ts>=l.t&&ts<l.e&&l.x.trim());if(!l||S.start!=null&&!inCut(S,l))return;
  const st=styleOf(S.style),ws=cased(S.style,S.upper,l.x),t=ts-l.t,dur=l.e-l.t,wt=l.w&&l.w.length===ws.length?l.w:wordTimes(ws,dur);
  let i=0;while(i<ws.length-1&&t>=wt[i+1])i++;
  let sp,age=t,seed=l.t;
  if(S.mode==='wort'){sp=sprite([ws[i]],textCfg(S,1.25),st.one?0:-1,k);age=t-wt[i];seed+=i}
  else sp=sprite(ws,textCfg(S),S.mode==='mit'?i:-1,k);
  const an=ANIMS.find(a=>a.id===S.anim)||ANIMS[0],q={x:0,y:0,z:1,sx:1,sy:1,r:0,al:1},e=clamp(age/an.d,0,1),tt=ts;
  if(an.w&&e<1)an.w(e,q,age);
  if(an.after&&e>=1&&age<an.d+.22){const v=1-(age-an.d)/.22;q.x+=(rnd(Math.floor(age*40))-.5)*34*v;q.y+=(rnd(Math.floor(age*40),3)-.5)*34*v}
  const id=S.idle;if(id==='float')q.y+=Math.sin(tt*2.6)*13;if(id==='zitter'){q.x+=(rnd(Math.floor(tt*24))-.5)*11;q.y+=(rnd(Math.floor(tt*24),2)-.5)*11}
  if(id==='wipp')q.r+=Math.sin(tt*Math.PI*2/(120/S.bpm))*.045;if(id==='flimmer'&&rnd(Math.floor(tt*15),7)<.2)q.al*=.45;if(id==='atmen')q.z*=1+.035*Math.sin(tt*2.4);
  q.z*=1+.16*(S.tb||0)*pulse;q.al=clamp(q.al,0,1)*clamp((l.e-ts)/.08,0,1);
  c.save();c.globalAlpha=q.al;
  c.translate(W/2+q.x,H*S.y/100+q.y);c.rotate((st.rot||0)+(S.rot||0)*Math.PI/180+q.r);c.scale(q.z*q.sx,q.z*q.sy);
  const X=-sp.w/2,Y=-sp.h/2,cw=sp.cv.width,ch=sp.cv.height,n=sp.g.length,step=an.l?Math.min(an.st,Math.min(.55,dur*.45)/n):0;
  const part=(x0,y0,x1,y1,dx=0,dy=0)=>{const a=Math.round(x0*k),b=Math.round(y0*k),w=Math.min(cw,Math.round(x1*k))-a,h=Math.min(ch,Math.round(y1*k))-b;if(w>0&&h>0)c.drawImage(sp.cv,a,b,w,h,X+a/k+dx,Y+b/k+dy,w/k,h/k)};
  if(an.l&&age<step*n+an.d){
    sp.g.forEach((g,j)=>{const o=an.mix?Math.floor(rnd(j,n)*n):j,f=clamp((age-o*step)/an.d,0,1),v={x:0,y:0,z:1,r:0,al:1};an.l(f,v,j);if(f<=0||v.al<=0)return;
      c.save();c.globalAlpha=q.al*clamp(v.al,0,1);const mx=X+g.m,my=Y+g.b;c.translate(mx+v.x,my+v.y);c.rotate(v.r);c.scale(v.z,v.z);c.translate(-mx,-my);part(g.x,g.y,g.e,g.f);c.restore()});
  }else if(q.gl){const f=Math.floor(age*26),m=10;for(let j=0;j<m;j++){const d=rnd(j,f)>.45?(rnd(j,f+9)-.5)*420*q.gl:0;part(0,sp.h*j/m,sp.w,sp.h*(j+1)/m,d)}}
  else if(q.half){part(0,0,sp.w,sp.h/2,-q.half);part(0,sp.h/2,sp.w,sp.h,q.half)}
  else if(q.blur>1){c.globalAlpha=q.al*.16;for(let j=0;j<12;j++){const a=j*2.4,r=q.blur*Math.sqrt((j+.5)/12);c.drawImage(sp.cv,X+Math.cos(a)*r,Y+Math.sin(a)*r,sp.w,sp.h)}}
  else c.drawImage(sp.cv,X,Y,sp.w,sp.h);
  c.restore();
}
