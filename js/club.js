/* Clubszenen für Beispiel und Startseite: Laser, Pult, Crowd, LED-Wand, Pads. Alles gerechnet, keine Bilddateien */
const CLUBFS=`precision highp float;uniform vec2 R;uniform float t,k;varying vec2 v;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return .55*no(p)+.28*no(p*2.1+7.)+.17*no(p*4.3+3.);}
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a,q=p-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
float hz(vec2 p){return fb(p*vec2(3.,2.2)+vec2(t*.13,-t*.06))*1.25;}
// Laserstrahl: schmaler Kern, Schein im Nebel
float la(vec2 p,vec2 o,float a,float w){vec2 d=vec2(sin(a),-cos(a)),q=p-o;float l=dot(q,d),s=abs(q.x*d.y-q.y*d.x);return step(0.,l)*(exp(-s*s/(w*w))+.2*w/(s+w))/(.55+l*.9);}
// Scheinwerfer: Kegel, der breiter wird
float sp(vec2 p,vec2 o,float a,float w){vec2 d=vec2(sin(a),-cos(a)),q=p-o;float l=dot(q,d),s=abs(q.x*d.y-q.y*d.x),b=.012+max(l,0.)*w;return smoothstep(-.01,.05,l)*exp(-s*s/(b*b))/(.35+l*1.7);}
float sm(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
// Dichte Menge: überlappende Köpfe, hier und da eine Hand. Bewusst unscharf und ohne Einzelheiten
float men(vec2 p,float y,float s,float sd,float up){float g=.56*s,r=p.y-y+.2*s+.05*s*sin(p.x*7./s+sd),c=floor(p.x/g);for(int i=-1;i<2;i++){float n=c+float(i),a=h1(n+sd*17.),b=h1(n*1.7+sd*5.),bob=(.5+.5*sin(t*9.3+a*2.))*.06*s;vec2 q=p-vec2((n+.5+(a-.5)*.5)*g,y+(b-.5)*.42*s+bob);
 float m=(length(q*vec2(1.22,1.))-(.17+.03*a)*s)*.9;m=sm(m,seg(q,vec2(-.1*s,-.36*s),vec2(.1*s,-.36*s))-.16*s,.1*s);if(b<up){float z=a<.5?-1.:1.,w=sin(t*9.3+a*3.)*.05*s;vec2 ha=vec2(z*(.1+.25*a)*s+w,(.42+.5*b)*s);m=sm(m,seg(q,vec2(z*.26*s,-.3*s),ha)-mix(.06,.034,clamp(q.y/(.5*s),0.,1.))*s,.03*s);m=sm(m,length((q-ha)*vec2(1.2,.8))-.048*s,.03*s);}
 r=sm(r,m,.04*s);}return r;}
void row(inout vec3 c,vec2 p,float y,float s,float sd,float up,vec3 body,float bl){float d=men(p,y,s,sd,up);c=mix(c,body*(.35+1.3*smoothstep(y-.5*s,y+.25*s,p.y)),smoothstep(bl,-bl,d));}
vec3 pal(float i){i=mod(i,6.);return i<1.?vec3(1.,.42,.1):i<2.?vec3(1.,.16,.55):i<3.?vec3(.15,.72,1.):i<4.?vec3(.2,1.,.55):i<5.?vec3(.55,.3,1.):vec3(1.,.85,.25);}
void main(){vec2 p=vec2((v.x-.5)*R.x/R.y,v.y);vec3 c=vec3(0.);float n=hz(p),b=exp(-fract(t*2.466)*4.);
if(k<.5){vec3 A=vec3(.1,.75,1.),B=vec3(1.,.12,.62);c=vec3(.012,.02,.07)+vec3(.05,.08,.22)*n*smoothstep(0.,.9,p.y);
 for(int i=0;i<8;i++){float f=float(i)-3.5,w=sin(t*1.5+float(i)*.35)*.16;c+=A*la(p,vec2(-.13,.93),f*.17*(1.+.35*sin(t*.9))+w,.0022)*(.35+1.5*n)*1.5;c+=B*la(p,vec2(.13,.93),f*.17*(1.+.35*cos(t*.8))-w,.0022)*(.35+1.5*n)*1.5;}
 c+=A*.02/(length(p-vec2(-.13,.93))+.012)+B*.02/(length(p-vec2(.13,.93))+.012);c+=mix(A,B,.5+p.x)*n*exp(-abs(p.y-.3)*6.)*.35;
 row(c,p,.165,.075,1.,.3,vec3(.03,.045,.1),.004);row(c,p+vec2(.03,0.),.115,.13,2.,.25,vec3(.014,.016,.045),.007);row(c,p,.03,.24,3.,.2,vec3(.003,.003,.012),.018);}
else if(k<1.5){vec3 A=vec3(1.,.34,.08),B=vec3(.2,.5,1.);vec2 q=(p-vec2(.07,.4));q=mat2(.966,-.259,.259,.966)*q;q.y*=1.55-.35*p.y;float r=length(q),a=atan(q.y,q.x),sp0=t*3.49,bl=.0025+.02*abs(p.y-.42);
 c=vec3(.02,.02,.026)+vec3(.03,.03,.04)*no(vec2(p.x*260.,p.y*18.));c+=A*.12*exp(-length(p-vec2(-.3,.9))*3.)+B*.16*exp(-length(p-vec2(.3,.1))*3.);
 float ds=smoothstep(.485+bl,.485-bl,r);c=mix(c,vec3(.03),ds);float dots=smoothstep(.3,.16,length(vec2(fract(a*28.65+sp0*28.65*.0+t*2.)-.5,(r-.47)*70.)));c+=vec3(1.,.55,.3)*dots*.8*ds*(.4+.6*b);
 float vi=smoothstep(.445+bl,.445-bl,r);float gr=.55+.45*no(vec2(r*420.,1.))*(.6+.4*no(vec2(r*70.,3.)));vec3 V=vec3(.012,.012,.015);float l1=pow(abs(cos(a-1.05+.05*sin(t))),26.),l2=pow(abs(cos(a+.45+.06*sin(t*.7))),34.);float wb=.85+.15*sin(a*2.+sp0+r*30.);V+=(vec3(1.,.72,.5)*l1*.85+vec3(.35,.65,1.)*l2*.95)*gr*wb*smoothstep(.12,.3,r);V*=1.-.7*smoothstep(.004,.001,abs(r-.3))-.6*smoothstep(.004,.001,abs(r-.37));c=mix(c,V,vi);
 float lb=smoothstep(.15+bl,.15-bl,r);vec2 w=mat2(cos(sp0),sin(sp0),-sin(sp0),cos(sp0))*q;vec3 LB=mix(A*1.05,vec3(.03),smoothstep(-.002,.002,w.x+.02)*smoothstep(.003,-.003,.035-r)*smoothstep(.003,-.003,r-.138));LB=mix(LB,vec3(.95,.9,.85),smoothstep(.002,-.002,abs(w.y)-.011)*smoothstep(.002,-.002,abs(w.x+.085)-.034));c=mix(c,LB*(.42+.4*l1+.35*b),lb);c=mix(c,vec3(.75),smoothstep(.011+bl,.011-bl,r));
 vec2 m0=vec2(.235,.86),m1=vec2(.2,.62),m2=vec2(.115,.545);float ar=min(seg(p,m0,m1),seg(p,m1,m2));c=mix(c,c*.25,smoothstep(.03,.0,min(seg(p,m0-vec2(-.012,.022),m1-vec2(-.012,.022)),seg(p,m1-vec2(-.012,.022),m2-vec2(-.012,.022)))-.004)*.8);float aw=ar-.0055;c=mix(c,mix(vec3(.12),vec3(.95,.93,.9),pow(clamp(1.-ar/.0055,0.,1.),.7)),smoothstep(.0016+bl*.4,-.0016,aw));float hs=seg(p,m2+vec2(.012,.012),m2-vec2(.022,.022))-.013;c=mix(c,vec3(.05)+A*.5*smoothstep(-.012,0.,hs),smoothstep(.003,-.002,hs));c=mix(c,vec3(.14)+.3*exp(-length(p-m0-vec2(-.01,.012))*40.),smoothstep(.003,-.003,length(p-m0)-.045));
 c+=mix(A,B,p.y)*n*.09;}
else if(k<2.5){vec3 A=vec3(1.,.3,.55),B=vec3(1.,.72,.42);vec2 o=vec2(.02*sin(t),.7);vec2 q=p-o;float r=length(q),a=atan(q.x,q.y);
 c=vec3(.05,.01,.05)+A*(.35+.75*n)*exp(-r*2.6)*.75;c+=B*(no(vec2(a*7.+t*.6,t*.4))*no(vec2(a*17.-t*.8,2.)))*exp(-r*1.9)*(1.4+1.2*b);
 for(int i=0;i<6;i++){vec2 z=p-vec2((float(i)-2.5)*.1,.74+.02*mod(float(i),2.));c+=B*(.0009/(dot(z,z)+.0004))*(.5+.8*b)*(.6+.4*sin(t*7.+float(i)*2.));c+=B*.01/(abs(z.y)*26.+.12+z.x*z.x*60.)*b;}
 for(int i=0;i<16;i++){float f=float(i),s=h1(f+3.);vec2 z=p-vec2((h1(f)-.5)*.62+sin(t*1.4+f)*.03,1.1-fract(s+t*(.1+.1*s))*1.15);float w=abs(sin(t*5.*(.5+s)+f))*.006+.0012;c+=pal(f)*smoothstep(.0016,0.,max(abs(z.x)-w,abs(z.y)-.005))*.9;}
 row(c,p,.25,.06,7.,.5,vec3(.17,.035,.09),.004);row(c,p+vec2(.02,0.),.2,.1,8.,.5,vec3(.08,.014,.05),.005);row(c,p,.12,.17,9.,.4,vec3(.028,.005,.022),.009);row(c,p+vec2(.05,0.),.0,.3,10.,.3,vec3(.006,.001,.008),.022);}
else if(k<3.5){float g=58.;vec2 i=(floor(p*g)+.5)/g,f=fract(p*g)-.5;vec2 q=i-vec2(0.,.66);float r=max(abs(q.x)*1.45,abs(q.y)*.86),st=floor(t*2.466);float an=(r*17.-t*2.466);float w=step(.55,fract(an)),z=.4+.6*h1(floor(an)+st*0.);vec3 A=mix(vec3(.1,.45,1.),vec3(.12,1.,.72),step(.5,h1(floor(an)*1.3))),B=vec3(1.);
 vec3 l=mix(A,B,step(.72,h1(floor(an)+9.)))*w*z*smoothstep(.0,.12,r)*(.55+.75*b)+A*.03;float dt=smoothstep(.46,.2,length(f));c=(l*dt*1.7+l*.3)*smoothstep(.27,.29,p.y);c+=vec3(1.)*exp(-r*16.)*(.5+.9*b);
 if(p.y<.27){vec2 mi=(floor(vec2(p.x,.54-p.y)*g)+.5)/g-vec2(0.,.66);float mr=max(abs(mi.x)*1.45,abs(mi.y)*.86);c=A*step(.55,fract(mr*17.-t*2.466))*(.3+.4*b)*fb(p*vec2(20.,110.))*smoothstep(-.02,.27,p.y);}
 c+=A*n*.16*exp(-abs(p.y-.4)*3.);row(c,p,.2,.1,12.,.35,vec3(.004,.012,.022),.005);row(c,p+vec2(.04,0.),.09,.2,13.,.3,vec3(.001,.003,.006),.013);}
else{float d=1.32-p.y*.62;vec2 g=vec2((p.x+.035*sin(t*.5))/d,(p.y-.1+.03*sin(t*.37))/d*1.18);float bl=.012+.16*abs(p.y-.44);c=vec3(.016,.017,.022)+.012*no(p*vec2(300.,40.));c+=vec3(.05,.055,.07)*exp(-abs(p.x-.12+p.y*.2)*7.);
 vec3 gl=vec3(0.);vec2 u=g*vec2(7.6);vec2 id=floor(u);for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 m=id+vec2(float(i),float(j));if(m.y<0.||m.y>4.)continue;vec2 q=u-m-.5;float s=length(max(abs(q)-.27,0.))-.09;float st=floor(t*4.93+h2(m)*8.),on=step(.52,h2(m+st)),fd=on*exp(-fract(t*4.93+h2(m)*8.)*1.1);vec3 co=pal(m.x+m.y*1.+floor(h2(m)*2.));float in_=smoothstep(bl,-bl,s);c=mix(c,mix(vec3(.05,.052,.06),co*.18,.6)+co*fd*(1.1-.9*length(q)),in_);gl+=co*fd*exp(-max(s,0.)*5.)*.34*(1.-in_*.7);}c+=gl;
 vec2 w=(g-vec2(0.,.745))*vec2(5.4,5.4);float wi=floor(w.x);vec2 q=vec2(fract(w.x)-.5,w.y-.35);float kr=length(q),ka=atan(q.x,q.y);if(p.y>.62){c=mix(c,vec3(.075,.078,.09)*(1.+.8*q.y),smoothstep(.3+bl,.3-bl,kr));float an=sin(t*1.1+wi*2.)*2.1;c+=vec3(.9)*smoothstep(.05+bl,.0,seg(q,vec2(0.),vec2(sin(an),cos(an))*.25))*.9;float rg=smoothstep(.045+bl*.6,.0,abs(kr-.41));c+=pal(wi+2.)*rg*step(ka,an)*step(-2.3,ka)*step(abs(ka),2.3)*1.1;}
 c+=vec3(.25,.1,.4)*n*.12;}
c=1.-exp(-c*2.5);c=mix(c,c*c*(3.-2.*c),.45);c*=1.-.55*dot((v-.5)*vec2(1.,.9),(v-.5)*vec2(1.,.9))*1.25;c+=(h2(v*R+fract(t)*91.)-.5)*.035;gl_FragColor=vec4(c,1.);}`;
const CLUB={g:undefined,
  make(){
    const cv=newCanvas(8,8),gl=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,powerPreference:'high-performance'});if(!gl)return null;
    try{const q=gl.createProgram();for(const [ty,s] of[[gl.VERTEX_SHADER,'attribute vec2 z;varying vec2 v;void main(){v=z*.5+.5;gl_Position=vec4(z,0.,1.);}'],[gl.FRAGMENT_SHADER,CLUBFS]]){const o=gl.createShader(ty);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));gl.attachShader(q,o)}
      gl.bindAttribLocation(q,0,'z');gl.linkProgram(q);if(!gl.getProgramParameter(q,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(q));gl.useProgram(q);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
      const l=n=>gl.getUniformLocation(q,n);return {cv,gl,R:l('R'),t:l('t'),k:l('k')}}catch(e){if(!gl.isContextLost())console.error('Clubszene',e.message);return null}
  },
  // false, wenn das Gerät kein WebGL hat. Dann zeichnet demoFlach
  draw(k,c,t,W,H){
    if(this.g&&this.g.gl.isContextLost())this.g=undefined;if(this.g===undefined)this.g=this.make();const g=this.g;if(!g)return false;
    const h=Math.min(480,H),w=Math.round(h*W/H);if(g.cv.width!==w||g.cv.height!==h){g.cv.width=w;g.cv.height=h}
    g.gl.viewport(0,0,w,h);g.gl.uniform2f(g.R,w,h);g.gl.uniform1f(g.t,t%600);g.gl.uniform1f(g.k,k);g.gl.drawArrays(g.gl.TRIANGLES,0,3);c.drawImage(g.cv,0,0,W,H);return true;
  }
};
const demoDraw=(k,c,t,W,H)=>{CLUB.draw(k,c,t,W,H)||demoFlach(k,c,t,W,H)};
