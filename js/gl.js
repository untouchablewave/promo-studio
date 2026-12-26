/* Bildeffekte auf der Grafikkarte. Eine Zeile je Effekt: id|Name|Gruppe|Merkmale|Rechnung
   q Bildpunkt (0..1, oben links), a Sekunden seit Szenenbeginn, d Szenenlänge, u Fortschritt, b Stelle im Schlag, n Schlag in der Szene,
   p Kick-Stärke, k Effekt-Stärke, t Zeit, s Zufall. S() aktuelles Bild, P() voriges Ergebnis, L() letztes Bild der vorigen Szene */
const FXCATS=[['move','Kamera'],['warp','Verzerren'],['glitch','Glitch'],['split','Teilen'],['light','Licht'],['color','Farbe'],['blur','Unschärfe & Echo'],['art','Grafik'],['film','Film & Retro'],['time','Tempo']];
const FXSRC=`push|Zoom In|move||return S(zm(q,1.02+.32*k*u));
pull|Zoom Out|move||return S(zm(q,1.02+.32*k*(1.-u)));
basszoom|Bass Zoom|move||return S(zm(q,1.02+.3*k*exp(-b*5.)));
pump|Beat Pump|move||float y=sin(PI*b);return S(zm(q,1.02+.14*k*y*y));
snap|Snap Zoom|move||return S(zm(q,1.+1.1*k*exp(-b*9.)));
steps|Zoom Steps|move||return S(zm(q,1.02+.17*k*mod(n,4.)));
dolly|Dolly Zoom|move||vec2 c=q-.5;float r=length(c*vec2(AS,1.));return S(.5+c/mix(1.+.9*k*u,1.05,smoothstep(.05,.62,r)));
shake|Camera Shake|move||float e=.35+.65*exp(-b*4.);float f=floor(t*30.);return S(zm(q,1.12)+(vec2(hs(vec2(f,1.)),hs(vec2(f,2.)))-.5)*.11*k*e);
vib|Bass Vibration|move||float e=exp(-b*3.);return S(zm(q,1.06)+vec2(sin(t*190.),cos(t*170.))*.014*k*e);
roll|Camera Roll|move||return S(zm(rt(q,(mod(n,2.)*2.-1.)*.24*k*exp(-b*4.)),1.2));
dutch|Dutch Angle|move||return S(zm(rt(q,(mod(n,2.)*2.-1.)*.13*k),1.22));
spin|Spin|move||float e=1.-pow(1.-min(a/.55,1.),3.);return S(zm(rt(q,6.2832*e),1.+.6*sin(PI*min(a/.55,1.))));
swing|Swing|move||return S(zm(rt(q,sin(t*3.2)*.11*k),1.2));
panx|Pan|move||return S(zm(q,1.3)+vec2((u-.5)*.22*k,0.));
pany|Tilt Up|move||return S(zm(q,1.3)+vec2(0.,(.5-u)*.22*k));
orbit|Orbit|move||vec2 c=q-.5;float w=sin(t*1.8)*.42*k;float z=1./(1.+c.x*w*1.5);return S(.5+c*z/1.2+vec2(w*.08,0.));
hand|Handheld|move||return S(zm(rt(q,(N(vec2(t*1.3,4.))-.5)*.06*k),1.13)+(vec2(N(vec2(t*1.7,1.)),N(vec2(t*1.5,9.)))-.5)*.1*k);
bounce|Bounce|move||return S(zm(q,1.14)+vec2(0.,-abs(sin(b*PI))*.06*k));
breathe|Lens Breathing|move||return S(zm(q,1.1+.08*k*sin(t*2.6)));
gravity|Reverse Gravity|move||return S(zm(vec2(q.x,1.-q.y),1.08+.1*u));
fisheye|Fisheye|warp||vec2 c=(q-.5)*vec2(AS,1.);float r=dot(c,c);return S(.5+c*(1.-.45*k+k*1.5*r)/vec2(AS,1.));
bulge|Bulge|warp||vec2 c=(q-.5)*vec2(AS,1.);return S(.5+c*(1.-(.25+.45*exp(-b*4.))*k*exp(-dot(c,c)*11.))/vec2(AS,1.));
stretch|Bass Stretch|warp||return S(vec2(.5+(q.x-.5)/(1.+.8*k*exp(-b*5.)),q.y));
stretchy|Tall Stretch|warp||return S(vec2(q.x,.5+(q.y-.5)/(1.+.8*k*exp(-b*5.))));
tunnel|Tunnel Zoom|warp||vec2 c=q-.5;float r=max(abs(c.x),abs(c.y))*2.;float e=fract(log2(r+1e-4)-t*1.5*k);return S(.5+c*exp2(e-1.)/(r+1e-4))*(.55+.45*smoothstep(0.,.25,r));
ripple|Ripple|warp||vec2 c=(q-.5)*vec2(AS,1.);float r=length(c);return S(zm(q,1.05)+c/(r+1e-3)*sin(r*44.-t*17.)*exp(-r*2.)*.026*k);
wave|Wave|warp||return S(zm(q,1.08)+vec2(sin(q.y*16.+t*5.)*.026*k,0.));
rolling|Rolling Shutter|warp||return S(zm(q,1.2)+vec2(sin(q.y*4.+t*13.)*.085*k,0.));
jelly|Jelly|warp||float e=.35+.65*exp(-b*3.);return S(zm(q,1.12)+vec2(sin(q.y*7.+t*12.),cos(q.x*6.+t*11.))*.03*k*e);
twist|Twist|warp||vec2 c=(q-.5)*vec2(AS,1.);float r=length(c);float g=2.6*k*exp(-r*4.5)*sin(PI*u);c=mat2(cos(g),-sin(g),sin(g),cos(g))*c;return S(.5+c/vec2(AS,1.));
liquid|Liquid|warp||vec2 w=vec2(F(q*3.+t*.5),F(q*3.+7.-t*.45))-.5;return S(zm(q,1.08)+w*.2*k);
heat|Heat|warp||vec2 w=vec2(N(q*vec2(16.,26.)-vec2(0.,t*5.)),N(q*vec2(16.,26.)+vec2(5.,-t*5.)))-.5;return S(q+w*.035*k);
ribbed|Ribbed Glass|warp||float f=fract(q.x*13.)-.5;return S(q+vec2(f*.11*k,0.))*(1.-.35*smoothstep(.38,.5,abs(f)));
shatter|Shatter|warp||vec3 v=V(q*vec2(6.,10.)+s);float e=.35+.65*exp(-b*4.);vec3 c=S(q+(vec2(hs(v.xy),hs(v.xy+9.))-.5)*.16*k*e);return c+smoothstep(.07,.0,v.z)*.55;
melt|Melt|warp||return S(vec2(q.x,q.y-N(vec2(q.x*24.,s))*u*u*.7*k*q.y));
planet|Tiny Planet|warp||vec2 c=(q-.5)*vec2(AS,1.);float g=atan(c.x,c.y)/6.2832+t*.05;return S(vec2(g*2.,1.-length(c)*1.55));
drag|Frame Drag|warp||float y=.36;float l=y+.42*k*(.5-.5*cos(PI*min(a/.5,1.)));return S(vec2(q.x,q.y>y&&q.y<l?y:q.y));
rgb|RGB Split|glitch||float o=.032*k*(.25+exp(-b*4.));return vec3(S(q-vec2(o,0.)).r,S(q).g,S(q+vec2(o,0.)).b);
glitch|Glitch|glitch||float e=.25+.75*exp(-b*3.);float f=floor(t*18.);float y=floor(q.y*26.);float o=(hs(vec2(y,f))-.5)*step(.62,hs(vec2(y+3.,f)))*.5*k*e;vec2 x=vec2(q.x+o,q.y);float c=.014*k*e;return vec3(S(x-vec2(c,0.)).r,S(x).g,S(x+vec2(c,0.)).b);
blocks|Block Glitch|glitch||float f=floor(t*12.);vec2 g=floor(q*vec2(7.,13.));float e=step(1.-.32*k,hs(g+f));return S(q+e*(vec2(hs(g+f+1.),hs(g+f+2.))-.5)*.6);
datamosh|Datamosh|glitch|p|float f=floor(t*7.);vec2 g=floor(q*vec2(20.,36.));vec2 m=(vec2(hs(g+f),hs(g+f+9.))-.5)*.045*k+vec2(0.,-.006);vec3 o=P(q+m),c=S(q);float w=step(a,d*.72)*step(hs(g*.7+floor(t*3.)),.86);return mix(c,mix(o,c,.05),w);
vhs|VHS Distortion|glitch||float w=.004*sin(q.y*90.+t*9.)+.07*exp(-pow((q.y-fract(t*.45))*17.,2.));vec2 x=q+vec2(w*k,0.);vec3 c=vec3(S(x-vec2(.009,0.)).r,S(x).g,S(x+vec2(.009,0.)).b);c=mix(vec3(lu(c)),c,1.25);c*=.86+.14*sin(q.y*R.y*.9);return c+(hs(q*R+t)-.5)*.13;
chroma|Chromatic Zoom|glitch||float o=(.05+.16*exp(-b*4.))*k;return vec3(S(zm(q,1.02+o)).r,S(zm(q,1.02+o*.5)).g,S(zm(q,1.02)).b);
channel|Channel Shift|glitch||float f=floor(t*10.);float y=floor(q.y*9.);vec3 o=(vec3(hs(vec2(y,f)),hs(vec2(y,f+1.)),hs(vec2(y,f+2.)))-.5)*.16*k;return vec3(S(q+vec2(o.x,0.)).r,S(q+vec2(o.y,0.)).g,S(q+vec2(o.z,0.)).b);
pixel|Pixelate|glitch||float m=mix(110.,16.,k*exp(-b*3.));vec2 g=vec2(m,floor(m/AS));return S((floor(q*g)+.5)/g);
sort|Pixel Sort|glitch||vec3 m=S(q);float j=hs(vec2(floor(q.x*R.x*.5),s)),e=(.35+.65*exp(-b*2.))*k*(.4+.6*j);for(int i=1;i<30;i++){float f=(float(i)+hs(q*R))/30.;vec3 c=S(vec2(q.x,q.y-f*.42*e));if(lu(c)>.45)m=max(m,c*(1.-f*f));}return m;
slice|Slice|glitch||float i=floor(q.x*7.);return S(q+vec2(0.,(mod(i,2.)*2.-1.)*.5*k*exp(-b*5.)));
shift|Slice Shift|glitch||float i=floor(q.y*9.);return S(q+vec2((mod(i,2.)*2.-1.)*.5*k*exp(-b*5.),0.));
signal|Signal Loss|glitch||float f=floor(t*11.);float e=max(exp(-a*7.),step(.8,hs(vec2(f,s))));float y=q.y+e*(hs(vec2(f,3.))-.5)*.3;vec3 c=S(vec2(q.x+(N(vec2(q.y*50.,t*40.))-.5)*.16*e*k,fract(y)));return mix(c,vec3(hs(q*R*.5+t)),e*.42*k);
mirror|Mirror|split||return S(zm(vec2(.36+abs(q.x-.5),q.y),1.+.08*exp(-b*4.)));
mirrory|Water Mirror|split||float o=q.y>.62?sin(q.y*70.+t*6.)*.007:0.;return S(vec2(q.x+o,q.y>.62?1.24-q.y:q.y))*(q.y>.62?.72:1.);
quad|Quad Mirror|split||return S(vec2(.3+abs(q.x-.5),.24+abs(q.y-.5)));
kaleido|Kaleidoscope|split||vec2 c=(q-.5)*vec2(AS,1.);float r=length(c);float g=atan(c.y,c.x)+t*.4;g=abs(mod(g,1.0472)-.5236);return S(.5+vec2(cos(g),sin(g))*r*1.1/vec2(AS,1.)-vec2(.1,.05));
triple|Triple|split||float i=floor(q.y*3.);vec3 c=S(zm(vec2(q.x,(fract(q.y*3.)+.62)/3.),1.02+.1*abs(i-1.))+vec2((i-1.)*.1*exp(-b*4.)*k,0.));return c*step(.012,abs(fract(q.y*3.+.5)-.5));
split|Split Screen|split||float i=floor(q.y*3.);float y=(fract(q.y*3.)+.35+i*.62)/3.;vec3 c=S(zm(vec2(i==1.?1.-q.x:q.x,y),1.1+.12*i));return c*step(.012,abs(fract(q.y*3.+.5)-.5));
strips|Strips|split||float i=floor(q.x*3.);vec3 c=S(vec2((fract(q.x*3.)+1.)/3.,q.y)+vec2((i-1.)*.05,(i-1.)*.12*exp(-b*4.)*k));return c*step(.016,abs(fract(q.x*3.+.5)-.5));
grid4|Grid 4|split||vec2 g=floor(q*2.);vec3 c=S(fract(q*2.)*vec2(1.));float e=step(hs(g+floor(n)),.75);return c*mix(.45,1.15,e);
grid9|Grid 9|split||vec2 g=floor(q*3.);vec3 c=S(fract(q*3.));return c*mix(.3,1.2,step(.4,hs(g+floor(t*7.5))));
wall|Monitor Wall|split||vec2 g=q*vec2(3.,4.);vec2 f=abs(fract(g)-.5);vec3 c=S(q+(vec2(hs(floor(g)),hs(floor(g)+3.))-.5)*.05*k);c*=.75+.5*hs(floor(g)+floor(t*6.));return c*step(max(f.x,f.y),.472);
clone|Clone Effect|split||vec3 c=S(q);return max(c,max(S(q+vec2(.27*k,0.)),S(q-vec2(.27*k,0.)))*.72);
prism|Prism Lens|split||vec3 c=S(q)*.42;for(int i=0;i<6;i++){float g=float(i)*1.0472+t*.6;vec3 h=hu(float(i)/6.);c+=S(zm(q,1.06)+vec2(cos(g),sin(g)*AS)*.15*k)*mix(vec3(1.),h*1.6,.55)*.14;}return c*1.12;
frame|Blur Frame|split||vec2 w=zm(q,.74);if(w.x>0.&&w.x<1.&&w.y>0.&&w.y<1.)return S(w);return bl(zm(q,1.5),.07)*.6;
polaroid|Polaroid|split||vec2 w=zm(rt(q,-.05*k),.72);vec2 o=abs(w-vec2(.5,.545));vec3 g=bl(zm(q,1.5),.07)*.5;if(o.x<.545&&o.y<.585)g=vec3(.96,.95,.92);if(w.x>0.&&w.x<1.&&w.y>.0&&w.y<.96)g=S(w);return g;
strip|Filmstrip|split||float y=q.y*1.55+t*.55*k;vec2 w=vec2((q.x-.13)/.74,fract(y));vec3 c=S(vec2(w.x,.12+w.y*.76))*step(.02,w.y)*step(w.y,.98);if(w.x<0.||w.x>1.){vec2 h=abs(vec2(q.x<.5?q.x-.065:q.x-.935,fract(y*7.)-.5));c=vec3(.03)+step(h.x,.028)*step(h.y,.27)*.8;}return c;
diag|Diagonal Split|split||float e=q.y-.5+(q.x-.5)*.55;vec3 c=e<0.?S(zm(q,1.15)+vec2(.0,.13)):S(zm(vec2(1.-q.x,q.y),1.45)-vec2(0.,.1));return mix(c,vec3(1.),smoothstep(.007,.004,abs(e)));
camflash|Camera Flash|light||float e=exp(-b*6.)*k;vec3 c=S(q);return 1.-(1.-c)*(1.-.72*e)*(1.-.5*e*c);
paparazzi|Paparazzi|light||vec3 c=S(q)*.8;for(int i=0;i<4;i++){float f=floor(t*7.5+float(i)*.25);float e=exp(-fract(t*7.5+float(i)*.25)*4.);vec2 o=vec2(hs(vec2(f,float(i))),.1+.75*hs(vec2(f,float(i)+5.)));float r=length((q-o)*vec2(AS,1.));c+=e*k*step(.35,hs(vec2(f,float(i)+9.)))*(.035/(r+.02)*smoothstep(.6,.0,r));}return c;
photo|Flash Photography|light||float e=exp(-b*5.);vec3 c=S(zm(q,1.04));c=(c-.5)*(1.15+.3*k)+.5;c=1.-(1.-clamp(c,0.,1.))*(1.-.55*e*k);vec2 o=min(q,1.-q)*vec2(AS,1.);return mix(vec3(.97),c,step(.03,min(o.x,o.y)));
expo|Exposure Pulse|light||vec3 c=S(q);float e=1.3*k*exp(-b*3.5);return c*(1.+e)/(1.+e*c*.85);
flicker|Light Flicker|light||return S(q)*(.35+1.15*hs(vec2(floor(t*12.),s))*k+.5*(1.-k));
strobe|Strobe|light||return S(q)*mix(1.,step(.5,fract(t*7.5+.01)),k*.94);
leak|Light Leak|light||float g=F(vec2(q.x*1.3+t*.7,q.y*.9-t*.3));vec3 l=mix(vec3(1.,.35,.06),vec3(1.,.2,.75),q.y)*smoothstep(.42,.85,g+.32*abs(q.x-.5))*1.35*k;return sc(S(q),l);
filmburn|Film Burn|light||float x=q.x+(F(q*3.+t)-.5)*.8;float g=exp(-pow((x-(1.25-u*1.7))*3.2,2.))*k;return sc(S(q),vec3(1.,.4,.08)*g*.95+vec3(1.,.85,.5)*g*g*g*.55);
colorburn|Color Burn|light||float g=F(q*2.4+vec2(t*.6,s));vec3 c=S(q);vec3 l=hu(.76+.22*g);return clamp(1.-(1.-c)/(l+.38-.2*k),0.,1.)*1.1;
sweep|Light Sweep|light||float x=q.x+(q.y-.5)*.4;float g=exp(-pow((x-(fract(a*1.25)*1.9-.45))*6.,2.))*k;vec3 c=S(q);return sc(c,(c*1.1+.2)*g*vec3(.8,.88,1.));
trails|Light Trails|light|p|vec3 c=S(q);vec3 o=P(q+vec2(.008,.003))*.94;return max(c,smoothstep(.2,.75,o)*o*k);
glow|Glow|light||vec3 c=S(q),g=vec3(0.);for(int i=0;i<18;i++){vec3 x=S(q+sp2(i,18.)*.085*vec2(1.,AS));g+=x*smoothstep(.3,.85,lu(x));}return sc(c*.9,g/18.*1.35*k);
aura|Aura Glow|light||vec3 c=S(q);float g=0.;for(int i=0;i<18;i++)g+=lu(S(q+sp2(i,18.)*.11*vec2(1.,AS)));g=g/18.;float e=smoothstep(.03,.34,g-lu(c)*.72);return sc(c,mix(vec3(.55,.2,1.),vec3(.1,.8,1.),.5+.5*sin(t*2.+q.y*5.))*e*(.62+.4*exp(-b*3.))*k);
outline|Outline Glow|light||float e=ED(q,1.6);return S(q)*.72+hu(.72+.12*sin(t*3.+q.y*4.))*smoothstep(.12,.6,e)*1.7*k;
rays|God Rays|light||vec3 c=S(q),g=vec3(0.);float j=hs(q*R);for(int i=0;i<22;i++){float f=(float(i)+j)/22.;vec3 x=S(mix(q,vec2(.5,.2),f*.8));g+=x*smoothstep(.42,.9,lu(x))*(1.-f);}return sc(c*.86,g/22.*2.6*k);
laser|Laser|light||vec3 c=S(q)*.85;for(int i=0;i<7;i++){float f=float(i);float g=1.5708+(f-3.)*.2+sin(t*1.9+f)*.22;vec2 x=(q-vec2(.5,-.05))*vec2(AS,1.);float l=abs(x.x*sin(g)-x.y*cos(g));c+=mix(vec3(.7,.2,1.),vec3(.1,.95,1.),mod(f,2.))*(.0016/(l+.0012))*k*(.55+.6*exp(-b*3.));}return c;
disco|Disco|light||vec2 g=q*vec2(6.,10.)+vec2(sin(t*.9)*1.5,t*.7);vec2 f=fract(g)-.5;float h=hs(floor(g));float l=smoothstep(.42,.05,length(f))*step(.5,h);return S(q)*.72+hu(h*3.)*l*.75*k*(.4+.6*exp(-b*3.));
spot|Spotlight|light||vec2 o=vec2(.5+.33*sin(t*2.1),.42+.2*cos(t*1.7));float r=length((q-o)*vec2(AS,1.));return S(q)*mix(1.,.12+2.*smoothstep(.36,.06,r),k);
lighttunnel|Light Tunnel|light||vec2 c=abs(q-.5)*vec2(1.,1.);float m=max(c.x,c.y);float g=fract(log2(m+.002)*1.3-t*2.);float l=smoothstep(.12,.0,abs(g-.5))*smoothstep(.04,.4,m);return S(q)+mix(vec3(.55,.2,1.),vec3(.2,.8,1.),m*1.8)*l*1.2*k;
anamorph|Anamorphic|light||vec3 c=S(q);float g=0.,j=hs(q*R)-.5;for(int i=-14;i<15;i++){float f=float(i)+j;g+=smoothstep(.65,1.,lu(S(q+vec2(f*.032,0.))))*(1.-abs(f)/15.5);}return sc(c,vec3(.22,.45,1.)*g*.24*k);
sparkle|Sparkle|light||vec3 c=S(q);float g=0.;for(int i=1;i<9;i++){float f=float(i)*.011;float w=1.-float(i)/9.;g+=(max(lu(S(q+vec2(f,0.)))-.82,0.)+max(lu(S(q-vec2(f,0.)))-.82,0.)+max(lu(S(q+vec2(0.,f*AS)))-.82,0.)+max(lu(S(q-vec2(0.,f*AS)))-.82,0.))*w;}return sc(c,vec3(g*(.5+.5*hs(floor(q*40.)+floor(t*10.)))*1.8*k));
cstrobe|Color Strobe|color||vec3 l=hu(.62+.17*mod(n+floor(t*5.),3.));return S(q)*mix(vec3(1.),l*1.5,.75*k)+l*.12*k;
bwhit|Black & White Hit|color||vec3 c=S(q);return mix(c,vec3(lu(c))*1.12,step(b,.42)*k);
mono|Black & White|color||vec3 c=S(q);float l=lu(c);return mix(c,vec3((l-.5)*1.2+.5),k);
negflash|Negative Flash|color||vec3 c=S(q);return mix(c,1.-c,step(b,.22)*k);
negative|Negative|color||vec3 c=S(q);return mix(c,1.-c,k);
xray|X-Ray Flash|color||vec3 c=S(q);return mix(c,(1.-lu(c))*vec3(.5,.93,1.),step(b,.36)*k);
iso|Color Isolation|color||vec3 c=S(q);float m=max(c.r,max(c.g,c.b)),l=min(c.r,min(c.g,c.b));return mix(vec3(lu(c)),c*1.15,smoothstep(.35,.62,(m-l)/(m+.02))*k+1.-k);
redexpo|Red Exposure|color||vec3 c=S(q);return mix(c,vec3(1.35,.18,.12)*lu(c)+vec3(.1,0.,0.),k*(.35+.65*exp(-b*3.)));
silhouette|Silhouette Hit|color||float l=lu(bl(q,.006));vec3 g=mix(vec3(.62,.2,1.),vec3(.15,.85,1.),q.y);return mix(S(q),mix(vec3(.01,0.,.03),g*1.25,smoothstep(.2,.4,l)),step(b,.6)*k);
shadowd|Shadow Dance|color||vec3 c=S(q);float o=.07*k*(1.+.6*sin(t*6.));return vec3(max(c.r,lu(S(q+vec2(o,0.)))*.95),c.g*.85,max(c.b,lu(S(q-vec2(o,0.)))));
duo|Duotone Lila|color||return mix(S(q),R3(vec3(.07,.0,.2),vec3(.56,.16,1.),vec3(.95,.87,1.),lu(S(q))),k);
duoice|Duotone Eis|color||return mix(S(q),R3(vec3(.0,.04,.17),vec3(.08,.52,1.),vec3(.87,.98,1.),lu(S(q))),k);
duopink|Duotone Pink|color||return mix(S(q),R3(vec3(.14,.02,.38),vec3(1.,.16,.58),vec3(1.,.9,.62),lu(S(q))),k);
thermal|Thermal Vision|color||float l=smoothstep(.02,.9,lu(S(q)));vec3 h=l<.25?mix(vec3(0.,0.,.25),vec3(.35,0.,.75),l*4.):l<.5?mix(vec3(.35,0.,.75),vec3(1.,.15,.3),l*4.-1.):l<.75?mix(vec3(1.,.15,.3),vec3(1.,.75,.05),l*4.-2.):mix(vec3(1.,.75,.05),vec3(1.,1.,.85),l*4.-3.);return mix(S(q),h,k);
night|Night Vision|color||vec3 c=S(q);float l=pow(lu(c),.75)+(hs(q*R+t)-.5)*.22;float r=length((q-.5)*vec2(AS,1.));return mix(c,vec3(.25,1.2,.4)*l*(1.15-r*1.4),k);
acid|Acid Trip|color||vec3 c=S(q);float g=t*1.6+lu(c)*5.*k+q.y*2.;return mix(c,hu(g*.159)*(.3+lu(c)*1.1),.75*k);
rainbow|Rainbow|color||return sc(S(q)*.92,hu(q.y*.7+q.x*.2+t*.35)*.42*k);
poster|Posterize|color||vec3 c=S(q)*1.12;return mix(c,floor(c*4.+.5)/4.,k);
solar|Solarize|color||vec3 c=S(q);return mix(c,abs(sin(c*PI*1.5)),k);
popart|Pop Art|color||vec2 g=floor(q*2.);float l=smoothstep(.12,.72,lu(S(vec2(fract(q.x*2.),fract(q.y*2.)))));float h=(g.x+g.y*2.)*.21+.55+floor(n)*.13;return mix(hu(h)*.32,mix(hu(h+.45),vec3(1.),l*.35),step(.38,l));
splittone|Split Tone|color||vec3 c=S(q);float l=lu(c);return mix(c,(q.x<.5+.5*sin(t*2.)*.3?mix(vec3(.05,0.,.2),vec3(.7,.35,1.),l):mix(vec3(0.,.08,.18),vec3(.35,.95,1.),l))*1.35,k*.85);
motion|Motion Blur|blur||vec3 c=vec3(0.);float e=(.03+.22*exp(-b*4.))*k,j=hs(q*R);for(int i=0;i<20;i++)c+=S(q+vec2(((float(i)+j)/20.-.5)*e,0.));return c/20.;
motiony|Vertical Blur|blur||vec3 c=vec3(0.);float e=(.03+.22*exp(-b*4.))*k,j=hs(q*R);for(int i=0;i<20;i++)c+=S(q+vec2(0.,((float(i)+j)/20.-.5)*e));return c/20.;
radial|Radial Blur|blur||vec3 c=vec3(0.);float e=(.1+.4*exp(-b*4.))*k,j=hs(q*R);for(int i=0;i<20;i++)c+=S(zm(q,1.+(float(i)+j)/20.*e));return c/20.;
spinblur|Spin Blur|blur||vec3 c=vec3(0.);float e=(.06+.4*exp(-b*4.))*k,j=hs(q*R);for(int i=0;i<20;i++)c+=S(rt(q,((float(i)+j)/20.-.5)*e));return c/20.;
focus|Focus Pull|blur||return bl(q,.075*k*(1.-smoothstep(0.,.5,a/max(d*.8,.2))));
tiltshift|Tilt Shift|blur||return mix(S(q),bl(q,.04*k),smoothstep(.08,.34,abs(q.y-.45)))*1.05;
dream|Dream|blur||vec3 c=S(q);return mix(c,sc(c,bl(q,.045)*.62)*vec3(1.02,.97,1.06),k);
ghost|Ghost Effect|blur|p|return mix(S(q),P(q+vec2(.004,0.)),min(.86*k,.95)*smoothstep(0.,.12,a));
echo|Time Echo|blur|p|return max(S(q),P(zm(q,1.035))*(.55+.35*k));
shutter|Slow Shutter|blur|p|return mix(P(q),S(q),mix(1.,.13,k*smoothstep(0.,.1,a)));
smear|Smear|blur|p|return mix(S(q),P(q+vec2(.014,-.004)*k),.86*smoothstep(0.,.1,a));
feedback|Video Feedback|blur|p|vec2 c=zm(rt(q,.03*k),1.07);vec3 o=P(c);return max(S(q)*step(.0,1.),o*vec3(.9,.82,.95)*.93);
double|Double Exposure|blur||vec3 o=L(zm(q,1.1+.1*u));return sc(S(q)*.82,o*smoothstep(-.1,.9,lu(o))*.55*k);
flashback|Flashback|blur||float e=step(fract(b*2.),.2)*step(b,.5);return mix(S(q),L(zm(q,1.1))*1.25,e*k);
selfdouble|Ghost Twin|blur||vec3 o=S(zm(vec2(1.-q.x,q.y),1.6));return sc(S(q)*.82,o*smoothstep(-.1,.9,lu(o))*.55*k);
edges|Neon Edges|art||float e=smoothstep(.06,.5,ED(q,1.5));return mix(S(q)*(1.-.8*k),vec3(0.),.2)+hu(.7+.2*sin(q.y*4.+t*2.))*e*1.7;
sketch|Sketch|art||float e=ED(q,1.2),l=lu(S(q));float g=1.-smoothstep(.05,.42,e);float h=step(.5,fract((q.x+q.y*AS*.0+q.y)*70.))*step(l,.22)*.35;return mix(S(q),vec3(.97,.95,.91)*(g-h*g),k);
chalk|Chalk|art||float e=smoothstep(.08,.45,ED(q+(N(q*90.)-.5)*.004,1.3))*(.55+.6*hs(floor(q*R*.5)+floor(t*8.)));return mix(S(q),vec3(.07,.06,.09)+e,k);
comic|Comic|art||vec3 c=S(q);c=mix(vec3(lu(c)),c,1.7);c=floor(c*5.+.5)/5.;return mix(S(q),c*(1.-smoothstep(.16,.42,ED(q,1.3))),k);
copy|Photocopy|art||float l=lu(S(q))+(N(q*R*.35)-.5)*.2+(hs(q*R+floor(t*10.))-.5)*.12;return mix(S(q),vec3(.93,.92,.9)*smoothstep(.24,.36,l)+.05,k);
newsprint|Newspaper|art||float l=lu(S(q));float g=F(q*vec2(30.,50.))*.14+N(q*R*.5)*.09;vec3 p2=vec3(.97,.93,.85)-g;l=smoothstep(.05,.55,l+(N(q*R*.45)-.5)*.1);return mix(S(q),mix(vec3(.08,.065,.06),p2,l)*(1.-.45*smoothstep(.16,.45,ED(q,1.))),k);
topo|Topographic|art||float l=lu(bl(q,.012));float f=abs(fract(l*11.-t*.4)-.5);return mix(S(q),vec3(.05,.02,.1)+mix(vec3(.6,.25,1.),vec3(.3,.95,1.),l)*smoothstep(.16,.03,f),k);
lines|Line Art|art||float l=lu(bl(q,.006));float f=abs(fract(q.y*78.)-.5)*2.;return mix(S(q),mix(vec3(.04,.01,.09),vec3(.86,.78,1.),smoothstep(-.12,.12,l*1.15-f)),k);
relief|Relief|art||vec2 o=vec2(1.6)/R;float e=lu(S(q-o))-lu(S(q+o));return mix(S(q),vec3(.5+e*2.6)*vec3(.95,.92,1.1),k);
scanner|Scanner|art||float y=fract(a*.9);vec3 c=S(q);vec3 g=hu(.72)*smoothstep(.08,.45,ED(q,1.4))*1.6;c=q.y<y?g+c*.12:c;return c+vec3(.75,.5,1.)*smoothstep(.012,.0,abs(q.y-y))*1.3*k;
paperrip|Paper Rip|art||float y=.5+(F(vec2(q.x*5.,s))-.5)*.16+(N(vec2(q.x*60.,s))-.5)*.014;float o=.09*k*min(a*7.,1.);float e=q.y<y-o*.5?-1.:q.y>y+o*.5?1.:0.;if(e==0.){float w=min(abs(q.y-(y-o*.5)),abs(q.y-(y+o*.5)));return mix(vec3(.95,.93,.9),lu(L(q))*vec3(.62,.3,1.)*1.4,smoothstep(.008,.013,w));}return S(q+vec2(0.,-e*o*.5*-1.));
film8|Super 8|film||float f=floor(t*15.);vec2 x=zm(q,1.05)+(vec2(hs(vec2(f,1.)),hs(vec2(f,2.)))-.5)*.009;vec3 c=S(x);c=pow(c,vec3(.85,.95,1.18))*vec3(1.16,1.02,.8)+vec3(.05,.02,0.);c+=(hs(q*R*.5+f)-.5)*.17;c*=.9+.16*hs(vec2(f,7.));float r=length((q-.5)*vec2(AS*1.3,1.));return mix(S(q),c*smoothstep(.78,.3,r),k);
oldfilm|Old Film|film||float f=floor(t*14.);vec3 c=S(zm(q,1.05)+(vec2(hs(vec2(f,1.)),hs(vec2(f,2.)))-.5)*.013);float l=(lu(c)-.45)*1.35+.5+(hs(q*R*.5+f)-.5)*.22;l*=.82+.28*hs(vec2(f,7.));l+=SC(q,f)*.7;return mix(S(q),vec3(1.,.93,.8)*l*smoothstep(.72,.3,length((q-.5)*vec2(AS*1.2,1.))),k);
dust|Dust & Scratches|film||float f=floor(t*13.);return S(q)+SC(q,f)*k+(hs(q*R*.5+f)-.5)*.09*k;
crt|CRT|film||vec2 c=q-.5;c*=1.+dot(c,c)*.28*k;vec2 x=c+.5;if(x.x<0.||x.x>1.||x.y<0.||x.y>1.)return vec3(0.);vec3 g=S(x);float i=mod(floor(q.x*R.x*.5),3.);g*=vec3(i==0.?1.45:.8,i==1.?1.45:.8,i==2.?1.45:.8);return g*(.72+.42*sin(x.y*R.y*1.05))*1.15;
tvon|TV On|film||float e=min(a/.32,1.);float y=mix(.004,1.,smoothstep(.25,1.,e)),x=mix(.0,1.,smoothstep(0.,.35,e));vec2 w=(q-.5)/vec2(max(x,.01),y);if(abs(w.x)>.5||abs(w.y)>.5)return vec3(0.);return S(w+.5)*(1.+3.*(1.-e));
camcorder|Camcorder|film||vec3 c=S(q);c=mix(vec3(lu(c)),c,.8)*1.08+(hs(q*R*.5+t)-.5)*.08;vec2 o=min(q,1.-q)*vec2(AS,1.);float e=step(.03,min(o.x,o.y))*step(min(o.x,o.y),.034)*step(max(o.x,o.y),.085);float r=length((q-vec2(.12,.075))*vec2(AS,1.));return c+e*k+vec3(1.,.1,.1)*smoothstep(.012,.009,r)*step(fract(t),.55)*k;
digicam|Digicam 2000|film||vec2 g=vec2(300.,533.);vec2 x=(floor(q*g)+.5)/g;vec3 c=S(x);c+=(c-bl(x,.006))*1.1;c=(c-.45)*1.18+.52;c*=vec3(1.04,1.,1.1);return mix(S(q),c+(hs(floor(q*g)+floor(t*15.))-.5)*.07,k);
projector|Projector|film||float j=step(.93,hs(vec2(floor(t*8.),s)))*(fract(t*8.));vec3 c=S(vec2(q.x,fract(q.y+j)));float r=length((q-.5)*vec2(AS,1.));return c*(1.25-r*1.25)*(.88+.2*sin(t*70.))*vec3(1.08,1.,.88);
misprint|Misprint|film||float o=.013*k;vec3 c=vec3(S(q+vec2(o,o*.4)).r,S(q-vec2(o*.6,o*.5)).g,S(q+vec2(-o*.4,o)).b);c=(c-.5)*1.2+.53;return c-(N(q*R*.4)-.5)*.13;
none|Ohne|time||return S(q);
stopmo|Stop Motion|time||return S(q);
skip|Frame Skip|time||return S(q);
stutter|Stutter|time||return S(q);
rewind|Beat Rewind|time||return S(q);
slowmo|Slow Motion|time||return S(q);
fast|Fast Forward|time||return S(q);
ramp|Speed Ramp|time||return S(zm(q,1.02+.12*k*smoothstep(.4,.55,u)));
freeze|Freeze Frame|time||return S(zm(q,1.02+.1*k*smoothstep(.45,1.,u)));`;
const TRCATS=[['cut','Einfach'],['mv','Bewegung'],['lt','Licht'],['rp','Zerreißen'],['ms','Formen'],['gl','Glitch']];
// Übergänge: A(q) letztes Bild davor, B(q) neue Szene, x Fortschritt 0..1, e weich
const TRSRC=`cut|Harter Schnitt|cut|return B(q);
fade|Überblenden|cut|return mix(A(q),B(q),e);
black|Schwarzblende|cut|return x<.5?A(q)*(1.-x*2.):B(q)*(x*2.-1.);
strobo|Strobo-Schnitt|cut|return mod(floor(x*7.),2.)<.5&&x<.86?A(q):B(q);
punchin|Zoom-Punch|mv|float y=max(0.,x*2.-1.),z=x<.5?1.+5.*x*x*x*4.:1.+.75*pow(1.-y,3.)*cos(y*6.);float w=x<.5?x*x*4.:pow(1.-y,2.);vec3 c=vec3(0.);float j=hs(q*R);for(int i=0;i<12;i++){float f=1.+(float(i)+j)/12.*.5*w;vec2 g=zm(q,z*f);vec2 o=(q-.5)*.05*w;c+=x<.5?vec3(A(g+o).r,A(g).g,A(g-o).b):vec3(B(g+o).r,B(g).g,B(g-o).b);}return c/12.*(1.+.25*w);
flashzoom|Blitz-Zoom|lt|float y=max(0.,x*2.-1.),w=x<.5?pow(x*2.,3.):pow(1.-y,2.6);vec3 c=vec3(0.);float j=hs(q*R);for(int i=0;i<12;i++){float f=1.+(float(i)+j)/12.*.7*w;c+=x<.5?A(zm(q,(1.+1.4*w)*f)):B(zm(q,(1.+.5*w)*f));}c/=12.;return mix(c,vec3(1.,.97,1.),x<.5?w*.55:w*.9)+c*w*.8;
lens|Linsen-Sog|mv|float y=max(0.,x*2.-1.),w=x<.5?x*x*4.:pow(1.-y,2.)*(1.-.35*sin(y*6.));vec2 d=(q-.5)*vec2(AS,1.);float r=length(d);vec3 c=vec3(0.);float j=hs(q*R);for(int i=0;i<10;i++){float g=w*(1.+(float(i)+j)*.035);vec2 o=.5+(q-.5)*(1.-.88*g*exp(-r*r*3.2))*(1.+(x<.5?-.25:.35)*g);c+=x<.5?A(o):B(o);}return c/10.*(1.-.35*w*smoothstep(.2,.8,r));
whipspin|Whip-Dreher|mv|float y=max(0.,x*2.-1.),g=x<.5?x*x*4.*.55:-pow(1.-y,2.4)*.55*cos(y*4.);float w=sin(PI*x);float m=x<.5?x*x*2.:1.-.5*pow(1.-y,2.4)*cos(y*4.);vec3 c=vec3(0.);float j=hs(q*R);for(int i=0;i<12;i++){float o=((float(i)+j)/12.-.5)*w;vec2 z=zm(rt(q,g+o*.22),1.+.35*w)+vec2((x<.5?m:m-1.)+o*.24,0.);c+=x<.5?A(z):B(z);}return c/12.;
swing|3D-Schwung|mv|float y=max(0.,x*2.-1.),g=x<.5?x*x*4.*1.15:-pow(1.-y,2.2)*1.15*cos(y*3.6);vec2 d=q-.5;float w=abs(sin(g));float k0=cos(g)-d.x*sin(g)*1.1;if(k0<.04)return vec3(0.);vec2 z=vec2(d.x/k0,d.y*(1.+d.x*sin(g)*1.1/k0))/(1.-.12*w)+.5;vec3 c=x<.5?A(z):B(z);if(z.x<-.02||z.x>1.02||z.y<-.02||z.y>1.02)c*=.16;return c*(1.-.3*w);
cube|3D-Würfel|mv|float v0=x<.5?x*x*2.:1.-2.*(1.-x)*(1.-x);float b0=1.-v0;if(q.x<b0){float h=1.+(1.-q.x/max(b0,.01))*0.+(b0-q.x)*v0*.0+v0*(1.-q.x/max(b0,.01))*.45;return A(vec2(q.x/max(b0,.01),(q.y-.5)*h+.5))*(1.-v0*.75);}float l=(q.x-b0)/max(v0,.01);float h=1.+b0*l*.45;return B(vec2(l,(q.y-.5)*h+.5))*(.25+.75*v0);
shutter|Streifen-Whip|mv|float i0=floor(q.y*7.);float s0=mod(i0,2.)*2.-1.;float y=clamp(x*1.35-hs(vec2(i0,3.))*.35,0.,1.);float m=y<.5?y*y*2.:1.-2.*(1.-y)*(1.-y);vec3 c=vec3(0.);float j=hs(q*R);for(int i=0;i<10;i++){float z=clamp(m+((float(i)+j)/10.-.5)*.26*sin(PI*y),0.,1.)*s0;float g=q.x+z;c+=g>=0.&&g<=1.?A(vec2(g,q.y)):B(vec2(g-s0,q.y));}return c/10.;
throw|Wurf|mv|float y=max(0.,x*2.-1.),m=x<.5?x*x*2.:1.-.5*pow(1.-y,2.5)*cos(y*7.);vec3 c=vec3(0.);float j=hs(q*R);for(int i=0;i<10;i++){float z=m+((float(i)+j)/10.-.5)*.18*sin(PI*x);float g=q.y+z;c+=g<1.?A(zm(vec2(q.x,g),1.+z*.3)):B(vec2(q.x,g-1.));}return c/10.;
dreher|Strudel|mv|float w=x<.5?x*x*4.:4.*(1.-x)*(1.-x);vec2 d=(q-.5)*vec2(AS,1.);float g=w*4.5*exp(-length(d)*2.4)*(x<.5?1.:-1.);d=mat2(cos(g),-sin(g),sin(g),cos(g))*d;vec2 z=.5+d/vec2(AS,1.)*(1.-.45*w);return x<.5?A(z):B(z);
shock|Schockwelle|lt|vec2 d=(q-.5)*vec2(AS,1.);float r=length(d),k0=x<.5?0.:(x-.5)*2.6;if(x<.5){float w=x*x*4.;return A(.5+(q-.5)*(1.+.25*w*(1.-r)))*(1.-.35*w);}float w=exp(-pow((r-k0)*9.,2.))*(1.-x)*2.;vec2 o=d/(r+.001)*w*.09/vec2(AS,1.);vec3 c=r<k0+.03?vec3(B(q-o*1.35).r,B(q-o).g,B(q-o*.65).b):A(.5+(q-.5)*(1.+.25*(1.-r)));return c+vec3(.8,.75,1.)*w*.7+vec3(1.)*pow(max(0.,1.-abs(x-.5)*7.),2.)*.6;
ghostx|Geister-Zoom|lt|vec3 a0=vec3(0.),b0=vec3(0.);for(int i=0;i<5;i++){float f=float(i)*.09*sin(PI*x);a0+=A(zm(q,1.+x*.5+f));b0+=B(zm(q,1.25-.25*e+f));}return mix(a0,b0,e)/5.*(1.+.35*sin(PI*x));
whipl|Whip links|mv|return WH(q,vec2(1.,0.));
whipr|Whip rechts|mv|return WH(q,vec2(-1.,0.));
whipu|Whip hoch|mv|return WH(q,vec2(0.,1.));
whipd|Whip runter|mv|return WH(q,vec2(0.,-1.));
slidel|Schieben links|mv|float y=q.x+e;return y<1.?A(vec2(y,q.y)):B(vec2(y-1.,q.y));
slideu|Schieben hoch|mv|float y=q.y+e;return y<1.?A(vec2(q.x,y)):B(vec2(q.x,y-1.));
cover|Drüberschieben|mv|return q.y>1.-e?B(vec2(q.x,q.y-1.+e)):A(zm(q,1.+e*.12))*(1.-e*.5);
zoomin|Zoom durch|mv|vec3 c=vec3(0.);float j=hs(q*R);for(int i=0;i<12;i++){float f=(float(i)+j)*.018*sin(PI*x);c+=x<.5?A(zm(q,1.+x*3.+f*2.)):B(zm(q,.55+.45*e+f*2.));}return c/12.;
zoomout|Zoom zurück|mv|vec3 c=vec3(0.);float j=hs(q*R);for(int i=0;i<12;i++){float f=(float(i)+j)*.025*sin(PI*x);c+=x<.5?A(zm(q,1./(1.+x*1.2)+f)):B(zm(q,1.+(1.-e)*2.2+f));}return c/12.;
spin|Drehung|mv|vec3 c=vec3(0.);float j=hs(q*R);for(int i=0;i<12;i++){float g=e*3.1416+(float(i)+j)*.042*sin(PI*x);c+=x<.5?A(zm(rt(q,g),1.+.7*sin(PI*x))):B(zm(rt(q,g-3.1416),1.+.7*sin(PI*x)));}return c/12.;
shake|Erschütterung|mv|float f=floor(x*12.);vec2 o=(vec2(hs(vec2(f,1.)),hs(vec2(f,2.)))-.5)*.2*sin(PI*x);return x<.35?A(q+o):B(zm(q,1.05)+o);
roll|Filmrutsch|mv|float y=q.y+e*4.;float i=floor(y);vec2 w=vec2(q.x,fract(y));vec3 c=i<2.5?A(w):B(w);return i>3.5?B(w):c;
turn|Drehwand|mv|float w=1.-e;return q.x<w?A(vec2(q.x/max(w,.01),q.y))*(.35+.65*w):B(vec2((q.x-w)/max(e,.01),q.y))*(.35+.65*e);
warp|Verziehen|mv|vec2 c=(q-.5)*vec2(AS,1.);float g=6.*sin(PI*x)*exp(-length(c)*3.);c=mat2(cos(g),-sin(g),sin(g),cos(g))*c;vec2 w=.5+c/vec2(AS,1.);return mix(A(w),B(w),e);
flash|Blitz weiß|lt|vec3 c=x<.3?A(q):B(q);return mix(c,vec3(1.),x<.3?x/.3:pow(1.-(x-.3)/.7,2.));
cflash|Blitz lila|lt|vec3 c=x<.3?A(q):B(q);return mix(c,vec3(.72,.42,1.),x<.3?x/.3:pow(1.-(x-.3)/.7,2.));
burn|Film Burn|lt|float g=F(q*2.6+x)*.55+q.x*.45;float w=smoothstep(.0,.26,x*1.35-g);vec3 c=mix(A(q),B(q),w);float l=(1.-abs(w*2.-1.))*1.4+sin(PI*x)*.25;return sc(c,vec3(1.,.5,.12)*l+vec3(1.,.9,.6)*l*l*.35);
leak|Lichtleck|lt|vec3 c=mix(A(q),B(q),e);float g=exp(-pow((q.x-1.3+x*1.6)*2.6,2.));return sc(c,mix(vec3(1.,.35,.1),vec3(.9,.2,1.),q.y)*g*1.15*sin(PI*x));
luma|Licht zuerst|lt|float l=lu(B(q));return mix(A(q),B(q),smoothstep(0.,.18,x*1.2-(1.-l)));
glowx|Leucht-Blende|lt|vec3 c=mix(A(q),B(q),e);float g=sin(PI*x);return sc(c,(c*.8+vec3(.18,.08,.3))*g*g);
blur|Unschärfe|lt|vec3 c=vec3(0.);float r=.1*sin(PI*x);for(int i=0;i<16;i++){vec2 o=sp2(i,16.)*r*vec2(1.,AS);c+=mix(A(q+o),B(q+o),e);}return c/16.;
tear|Zerreißen|rp|float g=BU(x);vec2 z=q+(vec2(hs(vec2(floor(x*30.),1.)),hs(vec2(floor(x*30.),2.)))-.5)*.02*step(x,.3);for(int i=0;i<2;i++){float o=i==0?1.:-1.;vec2 w=rt(z+vec2(o*g*.95,g*g*-.12),o*g*.38);float l=.5+(F(vec2(w.y*4.,s))-.5)*.42+(N(vec2(w.y*60.,s))-.5)*.014+(w.y-.5)*.12,m=(l-w.x)*o;if(m>0.&&IN(w)>0.){float pe=smoothstep(.034+.02*N(w*vec2(9.,40.)),.028,m)*step(.001,g);return mix(A(w)*(1.-.25*g),vec3(.94,.92,.88)-(N(w*220.)-.5)*.14,pe);}}float cr=0.;if(g<=0.){float l=.5+(F(vec2(q.y*4.,s))-.5)*.42+(q.y-.5)*.12;cr=step(abs(q.x-l),.009)*step(q.y,x*3.6);return mix(A(q),vec3(1.),cr);}return B(zm(q,1.18-.18*g))*(.45+.55*g);
fetzen|Papierfetzen|rp|float g=BU(x);for(int i=0;i<6;i++){float f=float(i),o=mod(f,2.)*2.-1.,h=clamp(g*1.5-hs(vec2(f,s))*.5,0.,1.);vec2 w=rt(q+vec2(o*h*1.25,(hs(vec2(f,s+3.))-.5)*h*.5),o*h*.22);float y=w.y*6.+(F(vec2(w.x*3.5,s+floor(0.)))-.5)*1.1+(N(vec2(w.x*55.,s))-.5)*.09;float m=y-f;if((m>0.||i==0)&&(m<1.||i==5)&&IN(w)>0.){float d=min(i==0?1.:m,i==5?1.:1.-m);float pe=smoothstep(.15,.11,d+.05*N(w*60.))*step(.001,g);return mix(A(w),vec3(.95,.93,.89)-(N(w*200.)-.5)*.13,pe);}}return B(zm(q,1.12-.12*g))*(.5+.5*g);
shards|Glasbruch|rp|float g=BU(x);vec2 G0=vec2(4.2,7.2);if(g<=0.){vec3 v=VO(q*G0);float r=length((q-.5)*vec2(AS,1.));float cr=smoothstep(.07,.0,v.z)*step(r,x*2.6);return A(q+(hs(v.xy)-.5)*.02*step(r,x*2.6))+cr*.75;}float E0=1.+g*2.6;vec2 z=.5+(q-.5-vec2(0.,g*g*.35))/E0;vec3 v=VO(z*G0);vec2 c0=v.xy/G0;vec2 l=(z-c0)*E0*vec2(AS,1.);float an=(hs(v.xy+7.)-.5)*5.*g;l=mat2(cos(an),-sin(an),sin(an),cos(an))*l;l*=1.+g*.5*hs(v.xy+3.);vec2 w=c0+l/vec2(AS,1.);vec3 v2=VO(w*G0);if(distance(v2.xy,v.xy)<.01&&IN(w)>0.&&g<.97){float gl0=smoothstep(.09,.0,v2.z);return A(w)*(.75+.7*hs(v.xy+floor(g*8.)))+gl0*vec3(.75,.88,1.)*.8;}return B(zm(q,1.25-.25*g))+vec3(1.)*pow(1.-g,6.)*.35;
hole|Durchbruch|rp|float g=BU(x);vec2 d=(q-.5)*vec2(AS,1.);float r=length(d);vec2 h=d/(r+.0001);float j=(N(h*3.+s)-.5)*.5+(N(h*13.+s)-.5)*.22;float R0=g*.98*(1.+j);float m=r-R0;if(g<=0.){float cr=smoothstep(.012,.0,abs(fract(atan(d.y,d.x)*1.114+.25*N(vec2(r*9.,s)))-.5)*r)*step(r,x*1.1);return A(zm(q,1.+.25*x*exp(-r*5.)))+cr*.7;}if(m<0.)return B(zm(q,1.35-.35*g))*(.5+.5*smoothstep(0.,-.09,m));float pw0=.035+.05*N(h*9.+s)+.02*N(h*31.);return m<pw0?vec3(.95,.93,.89)*(.68+.32*m/pw0)-(N(q*220.)-.5)*.12:A(zm(q,1.+.12*g))*(.55+.45*smoothstep(pw0,pw0+.09,m));
slash|Klingen-Schnitt|rp|float g=BU(x);vec2 n0=normalize(vec2(.42,.9)),t0=vec2(n0.y,-n0.x);vec2 d=(q-.5)*vec2(AS,1.);if(g<=0.){float m=dot(d,n0);float ln=smoothstep(.014,.0,abs(m))*step(dot(d,t0)+.62,x*4.6);return A(q)+vec3(.85,.9,1.)*(ln*1.6+exp(-abs(m)*30.)*.5*step(dot(d,t0)+.62,x*4.6));}for(int i=0;i<2;i++){float o=i==0?1.:-1.;vec2 w=d-o*(n0*g*.75+t0*g*.45);float m=dot(w,n0)*o;vec2 z=w/vec2(AS,1.)+.5;if(m>0.&&IN(z)>0.)return A(z)+vec3(.8,.88,1.)*smoothstep(.02,.0,m)*(1.4-g);}return B(zm(q,1.2-.2*g))+vec3(.8,.88,1.)*pow(1.-g,5.)*.6;
claw|Krallen|rp|float g=BU(x);vec2 d=rt(q,.42);float o=9.;for(int i=0;i<4;i++){float c0=.14+float(i)*.24;float e0=smoothstep(-.1,.25,d.y+.1)*smoothstep(1.15,.7,d.y);float y=clamp(x*5.-float(i)*.35,0.,1.);float on=step(d.y,y*1.35-.12)*step(.001,y);float w=mix(-.1,(.01+g*.26)*mix(e0,1.,g)+(N(vec2(d.y*34.,float(i)+s))-.5)*.02,max(on,step(.001,g)));o=min(o,abs(d.x-c0-(F(vec2(d.y*3.,s))-.5)*.05)-w);}if(o<0.)return B(zm(q,1.15-.15*g))*(.55+.45*smoothstep(0.,-.03,o));if(g>.9)return B(q);return o<.013?vec3(.94,.92,.88)-(N(q*200.)-.5)*.15:A(q)*(.6+.4*smoothstep(.013,.06,o));
crumple|Zerknüllen|rp|float g=clamp(x*1.12,0.,1.),w=smoothstep(0.,.55,g),k0=1.+w*2.2+pow(max(0.,g-.5)*2.,2.)*9.;vec2 z=(q-.5-vec2(.55,-.75)*pow(max(0.,g-.5)*2.,2.))*vec2(AS,1.);float an=g*g*2.6;z=mat2(cos(an),-sin(an),sin(an),cos(an))*z*k0;vec3 v=VO((z+3.)*6.);vec2 f0=(vec2(hs(v.xy),hs(v.xy+5.))-.5);float ro=length(z*vec2(1.,mix(1.,.62,w)))-(.52+(N(z*7.+s)-.5)*.16);vec2 y=z*(1.-w*.25)+f0*.3*w;y=y/vec2(AS,1.)+.5;float hit=w<.25?IN(y):step(ro,0.);if(hit>0.&&g<.99){float li=clamp(1.+w*(dot(f0,vec2(.8,-1.1))-.05)+w*smoothstep(.07,.0,v.z)*.25,.45,1.5);return A(y)*li;}return B(zm(q,1.15-.15*e))*(.45+.55*smoothstep(.3,.9,g));
shred|Reißwolf|rp|float g=BU(x);float i0=floor(q.x*13.),f0=fract(q.x*13.);float h=g*(1.1+.7*hs(vec2(i0,s)))+g*g*.5;float y=q.y-h*1.1;float sw=sin(y*7.+i0*2.)*.012*min(1.,g*4.);vec2 w=vec2(q.x+sw,y+(hs(vec2(i0,floor(x*30.)))-.5)*.02*step(x,.3)*x*3.);if(y>0.||g<=0.){float ed=step(f0,.07)+step(.93,f0);vec3 c=A(w)*(.82+.3*hs(vec2(i0,2.))*min(1.,g*5.)+.18*(1.-min(1.,g*5.)));return mix(c,vec3(.95),ed*.85*min(1.,g*8.));}return B(zm(q,1.12-.12*g));
peel|Abziehen|rp|vec2 D0=normalize(vec2(-.62,-.78)),d=(q-1.)*vec2(AS,1.);float r0=.09,l=x*x*(3.-2.*x)*1.36,m=dot(d,D0);if(m<l-r0)return B(q)*(.45+.55*smoothstep(0.,.22,l-r0-m));float th=m<l?PI-asin(clamp((l-m)/r0,0.,1.)):PI,a0=m<l?th*r0:PI*r0+m-l;vec2 z=(d+D0*(l-a0-m))/vec2(AS,1.)+1.;if(l>.01&&IN(z)>0.){float li=m<l?.55+.45*(1.-(l-m)/r0):1.-.25*smoothstep(0.,.35,m-l);return mix(A(z),vec3(.95,.94,.97),.78)*li;}if(m<l){a0=asin(clamp((l-m)/r0,0.,1.))*r0;z=(d+D0*(l-a0-m))/vec2(AS,1.)+1.;return IN(z)>0.?A(z)*(1.-.4*(l-m)/r0):B(q)*.5;}return A(q)*(1.-.4*exp(-(m-l)*7.)*min(1.,l*5.));
zip|Reißverschluss|rp|float g=BU(x*.85+.15);float o=max(0.,g*1.75-q.y),w=o*(.42+.35*g);float c0=abs(q.x-.5)/smoothstep(-.02,.2,x),m=c0-w;float sg=sign(q.x-.5);if(m<0.)return B(zm(q,1.15-.15*g))*(.45+.55*smoothstep(0.,-.08,m));float te=step(fract(q.y*26.+(sg>0.?.5:0.)),.5);if(m<.03&&(o>0.||m<.016))return mix(vec3(.16,.15,.2),vec3(.82,.84,.92)*(.75+.25*sin(q.y*160.)),step(m,.02)*te);if(m<.05)return vec3(.1,.09,.13);vec2 k1=(q-vec2(.5,min(1.2,g*1.75)))*vec2(AS,1.);if(length(k1*vec2(1.4,.8))<.04)return vec3(.9,.91,1.);return A(vec2(q.x-sg*w,q.y));
burnhole|Durchbrennen|rp|float g=BU(x*.9+.1);vec2 d=(q-.5)*vec2(AS,1.);float m=length(d)-g*1.25+(F(q*vec2(5.,8.)+s)-.5)*.75*min(1.,g*3.)+.02;if(m<0.)return B(q)+vec3(1.,.5,.1)*exp(m*22.)*.6*(1.-g);float em=exp(-m*26.);vec3 c=A(q)*smoothstep(.02,.16,m)*step(.0001,g)+A(q)*(1.-step(.0001,g));return c+(vec3(1.,.42,.06)*em*1.5+vec3(1.,.85,.45)*exp(-m*80.))*step(.0001,g)*(.8+.4*N(q*40.+x*30.));
kachel3d|3D-Kacheln|rp|vec2 G0=vec2(5.,9.),i0=floor(q*G0),f0=fract(q*G0)-.5;float de=length((i0+.5)/G0-.5)*.55+hs(i0+s)*.14;float y=clamp((x*1.55-de)/.62,0.,1.);y=y*y*(3.-2.*y);float an=y*PI,co=cos(an);float sc0=1.+.18*sin(an);vec2 l=f0*vec2(1./max(abs(co),.02),1.)/sc0*(1.+f0.y*0.);if(abs(l.x)>.5||abs(l.y)>.5)return B(q)*.3;vec2 z=(i0+.5+l)/G0;return (co>0.?A(z):B(z))*(.45+.55*abs(co))+pow(sin(an),6.)*.25;
wipe|Wisch­übergang|ms|return q.x<e*1.02-.01?B(q):A(q);
wipeglow|Leucht-Wischer|ms|float y=q.x+(q.y-.5)*.4;float m=e*1.5-.25;vec3 c=y<m?B(q):A(q);return c+vec3(.7,.4,1.)*exp(-abs(y-m)*26.)*1.6*sin(PI*x);
circle|Kreis auf|ms|float r=length((q-.5)*vec2(AS,1.));return r<e*.62?B(q):A(q);
circlein|Kreis zu|ms|float r=length((q-.5)*vec2(AS,1.));return r<(1.-e)*.62?A(q):B(q);
clock|Uhr|ms|float g=atan(q.x-.5,(.5-q.y)/AS)/6.2832;return fract(g+1.)<e?B(q):A(q);
blinds|Jalousie|ms|return fract(q.y*9.)<e?B(q):A(q);
bars|Equalizer|ms|float h=hs(vec2(floor(q.x*14.),4.));return 1.-q.y<e*(1.+h)-h*(1.-e)*.6?B(q):A(q);
tiles|Kacheln|ms|vec2 g=floor(q*vec2(6.,11.));return hs(g+s)<e*1.02?B(q):A(q);
split|Aufreißen|ms|float o=e*.5;if(abs(q.y-.5)<o)return B(q);return A(vec2(q.x,q.y+(q.y<.5?o:-o)));
rip|Paper Rip|ms|float y=1.25-e*1.5+(F(vec2(q.x*4.,s))-.5)*.22+(N(vec2(q.x*70.,s))-.5)*.016;float m=q.y-y;return m>0.?B(q):m>-.022?vec3(.95,.93,.9)-(N(q*200.)-.5)*.12:A(q);
dissolve|Auflösen|ms|float g=F(q*5.+s);float w=smoothstep(.0,.05,x*1.1-g);return mix(A(q),B(q),w)+vec3(.65,.35,1.)*(1.-abs(w*2.-1.))*.9*step(.01,w);
liquid|Flüssig|ms|vec2 w=(vec2(F(q*3.+x*2.),F(q*3.+9.-x*2.))-.5)*.5*sin(PI*x);return mix(A(q+w),B(q+w),smoothstep(.35,.65,x));
mirror|Spiegel-Zoom|ms|vec2 w=zm(q,1./(1.+2.*sin(PI*x)));return x<.5?A(w):B(w);
glitch|Glitch|gl|float f=floor(x*9.);float y=floor(q.y*18.);float o=(hs(vec2(y,f))-.5)*.5*sin(PI*x);vec2 w=q+vec2(o,0.);float g=.03*sin(PI*x);return hs(vec2(y,f+3.))<e?vec3(B(w-vec2(g,0.)).r,B(w).g,B(w+vec2(g,0.)).b):vec3(A(w-vec2(g,0.)).r,A(w).g,A(w+vec2(g,0.)).b);
blocks|Blockfehler|gl|vec2 g=floor(q*vec2(9.,16.));float f=floor(x*8.);return hs(g+f)<e?B(q+(vec2(hs(g+f+2.),hs(g+f+4.))-.5)*.3*(1.-e)):A(q+(vec2(hs(g+f+1.),hs(g+f+5.))-.5)*.3*e);
rgbslide|RGB-Schub|gl|float o=.5*sin(PI*x);vec3 a1=vec3(A(q+vec2(o*.5,0.)).r,A(q).g,A(q-vec2(o*.5,0.)).b),b1=vec3(B(q+vec2(o*.5,0.)).r,B(q).g,B(q-vec2(o*.5,0.)).b);return mix(a1,b1,smoothstep(.3,.7,x));
pixel|Verpixeln|gl|float m=mix(130.,9.,sin(PI*x));vec2 g=vec2(m,floor(m/AS));vec2 w=(floor(q*g)+.5)/g;return x<.5?A(w):B(w);
tv|Kanalwechsel|gl|float g=smoothstep(.0,.2,x)*smoothstep(.75,.45,x);vec3 c=x<.35?A(q):B(vec2(q.x,fract(q.y+(1.-smoothstep(.4,.8,x))*.5)));return mix(c,vec3(hs(floor(q*R*.35)+floor(x*20.))),g*.85);
mosh|Datamosh|gl|vec2 g=floor(q*vec2(18.,32.));vec2 o=(vec2(hs(g),hs(g+5.))-.5)*.35*e;return hs(g+9.)<e*e?B(q):mix(A(q+o),B(q),e*.35);`;
const rows=(s,k)=>s.split('\n').map(l=>{const a=l.split('|'),c=a.slice(k).join('|');return {id:a[0],n:a[1],c:a[2],m:k===4?a[3]:'',s:c}});
const FX=rows(FXSRC,4),TR=rows(TRSRC,3),fxOf=id=>FX.find(f=>f.id===id),trOf=id=>TR.find(f=>f.id===id);
const HOLD=['none','stopmo','skip','stutter','rewind','slowmo','fast'];

/* ---------- Farb-Looks: Verstärkung, Anhebung, Sättigung, Kontrast, Gamma ---------- */
const LOOKS=[['orig','Original',[1,1,1],[0,0,0],1,1,1],['dark','Dunkel',[.72,.68,.8],[0,0,0],1,1.08,1.05],['lila','Lila',[.98,.78,1.22],[.05,0,.12],1.05,1.05,1],['ice','Eisblau',[.78,.98,1.22],[0,.02,.07],.95,1.05,1],['warm','Warm',[1.16,1,.8],[.03,.01,0],1.05,1.03,1],['bw','Schwarz-Weiß',[1,1,1],[0,0,0],0,1.18,1],
['club','Club',[.95,.82,1.2],[.02,0,.08],1.35,1.22,1.05],['neon','Neon-Nacht',[1.08,.85,1.25],[.06,0,.14],1.5,1.15,1.02],['kino','Kino',[1.1,1,.88],[-.02,.02,.06],1.02,1.16,1.03],['teal','Teal & Orange',[1.18,1,.82],[-.04,.03,.09],1.15,1.14,1],['blei','Bleach',[1.05,1.05,1.05],[0,0,0],.42,1.42,1],['matt','Matt',[.86,.86,.88],[.09,.08,.11],.85,.92,1],['knall','Knallig',[1.04,1.04,1.04],[0,0,0],1.6,1.15,1],['hart','Hart',[1.08,1.05,1.1],[-.05,-.05,-.05],1.05,1.5,1],
['pink','Pink',[1.2,.82,1.05],[.08,0,.08],1.1,1.04,1],['toxic','Toxic',[.82,1.2,.78],[0,.05,0],1.15,1.15,1],['gold','Gold',[1.22,1.04,.7],[.05,.02,-.02],.95,1.08,1],['rost','Rost',[1.18,.92,.74],[.05,0,-.01],.8,1.2,1.05],['rot','Rotlicht',[1.35,.55,.55],[.05,0,0],.8,1.2,1],['blau','Blaulicht',[.55,.75,1.4],[0,0,.08],.85,1.18,1],['mond','Mondlicht',[.72,.85,1.12],[0,.01,.05],.55,1.12,1.08],['vint','Vintage',[1.08,1,.85],[.07,.05,.02],.75,.95,1],['noir','Noir',[.9,.9,.95],[-.04,-.04,-.03],0,1.6,1.05],['silber','Silber',[.98,1,1.08],[.02,.02,.04],.18,1.25,1],['hell','Hell & klar',[1.14,1.14,1.16],[.02,.02,.02],1.1,1.02,.92],['pastell','Pastell',[1.02,.96,1.06],[.12,.1,.14],.7,.82,.95]];
const lookOf=id=>LOOKS.find(l=>l[0]===id)||LOOKS[0];

/* ---------- Technik ---------- */
const GLHEAD=`precision highp float;varying vec2 v;uniform vec2 R;uniform float t,u,a,d,p,b,n,k,s;
#define PI 3.14159265
#define AS (R.x/R.y)
float hs(vec2 q){q=fract(q*vec2(.1031,.1030)+vec2(.071,.113));q+=dot(q,q.yx+33.33);return fract((q.x+q.y)*q.x*97.);}
float N(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+1.),f.x),f.y);}
float F(vec2 q){return N(q)*.53+N(q*2.1+3.)*.27+N(q*4.3+7.)*.14+N(q*8.7+1.)*.06;}
vec2 mr(vec2 q){return 1.-abs(mod(q,2.)-1.);}
vec2 zm(vec2 q,float f){return (q-.5)/f+.5;}
vec2 rt(vec2 q,float g){q=(q-.5)*vec2(AS,1.);q=mat2(cos(g),-sin(g),sin(g),cos(g))*q;return q/vec2(AS,1.)+.5;}
float lu(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec3 hu(float h){return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}
vec3 sc(vec3 x,vec3 y){return 1.-(1.-clamp(x,0.,1.))*(1.-clamp(y,0.,1.));}
vec3 R3(vec3 x,vec3 y,vec3 z,float l){l=smoothstep(.03,.9,l);return l<.5?mix(x,y,l*2.):mix(y,z,l*2.-1.);}
vec2 sp2(int i,float m){float f=float(i);return vec2(cos(f*2.4),sin(f*2.4))*sqrt((f+.5)/m);}
float SC(vec2 q,float f){float l=0.;for(int i=0;i<3;i++){float x=hs(vec2(f,float(i)+20.));l+=smoothstep(.0016,.0,abs(q.x-x-(N(vec2(q.y*3.,f))-.5)*.02))*step(.5,hs(vec2(f,float(i)+30.)))*.6;}for(int i=0;i<7;i++){vec2 o=vec2(hs(vec2(f,float(i)+40.)),hs(vec2(f,float(i)+50.)));l+=smoothstep(.0045,.002,length((q-o)*vec2(AS,1.)+(N(q*60.+f)-.5)*.004))*(mod(float(i),2.)*2.-1.);}return l;}
`;
const GLFX=GLHEAD+`uniform sampler2D T,H,G;
vec3 S(vec2 q){return texture2D(T,mr(q)).rgb;}vec3 P(vec2 q){return texture2D(H,mr(q)).rgb;}vec3 L(vec2 q){return texture2D(G,mr(q)).rgb;}
vec3 bl(vec2 q,float r){vec3 c=vec3(0.);for(int i=0;i<20;i++)c+=S(q+sp2(i,20.)*r*vec2(1.,AS));return c/20.;}
float ED(vec2 q,float w){vec2 o=w*vec2(AS,1.)/960.*vec2(1.,1.);o=vec2(w/540.,w/960.);float x=lu(S(q+vec2(o.x,0.)))-lu(S(q-vec2(o.x,0.))),y=lu(S(q+vec2(0.,o.y)))-lu(S(q-vec2(0.,o.y)));return sqrt(x*x+y*y)*2.4;}
vec3 V(vec2 q){vec2 g=floor(q),f=fract(q);float e=9.,h=9.;vec2 r=vec2(0.);for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 c=vec2(float(i),float(j));vec2 o=c+vec2(hs(g+c),hs(g+c+17.))-f;float l=dot(o,o);if(l<e){h=e;e=l;r=g+c;}else if(l<h)h=l;}return vec3(r,sqrt(h)-sqrt(e));}
vec3 f(vec2 q){@}
void main(){gl_FragColor=vec4(clamp(f(v),0.,1.),1.);}`;
// Übergang: mischt altes (A) und neues Bild (B). Eigener kleiner Schritt, damit er schnell bereit ist
const GLTR=GLHEAD+`uniform sampler2D T,G;uniform float x;
vec3 A(vec2 q){return texture2D(G,mr(q)).rgb;}vec3 B(vec2 q){return texture2D(T,mr(q)).rgb;}
vec3 WH(vec2 q,vec2 w){float o=max(0.,x*2.-1.),e=x<.5?x*x*2.:1.-.5*pow(1.-o,2.6)*cos(o*5.);vec3 c=vec3(0.);for(int i=0;i<12;i++){float z=e+((float(i)+hs(q*R))/12.-.5)*.24*sin(PI*x);vec2 y=q+w*z;float m=dot(y-.5,abs(w))*(w.x+w.y);c+=m<.5?A(y):B(y-w);}return c/12.;}
float IN(vec2 q){return step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);}
float BU(float y){y=clamp((y-.3)/.7,0.,1.);return 1.-pow(1.-y,1.3);} // erst Spannung, ab 0.3 platzt es auf
vec3 VO(vec2 q){vec2 g=floor(q);float e=9.,h=9.;vec2 r=vec2(0.);for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 c=g+vec2(float(i),float(j));vec2 o=c+.15+.7*vec2(hs(c+s),hs(c+s+17.));float l=distance(o,q);if(l<e){h=e;e=l;r=o;}else if(l<h)h=l;}return vec3(r,h-e);} // Mittelpunkt der Scherbe, Abstand zum Rand
vec3 f(vec2 q){float e=x*x*(3.-2.*x);@}
void main(){gl_FragColor=vec4(clamp(f(v),0.,1.),1.);}`;
// Schluss: Kick-Effekte, Farblook, Film
const GLEND=GLHEAD+`uniform sampler2D T;uniform vec4 M,K1,K2,K3,O1,O2;uniform vec3 g1,g2,g3,CF;
vec3 X(vec2 q){return texture2D(T,mr(q)).rgb;}
void main(){vec2 q=v;
 float w=K2.y;if(w>0.)q.y=.5+(q.y-.5)/(1.+.5*w);
 if(K2.x!=0.)q=rt(q,K2.x);
 q=(q-.5)/M.x+.5+M.yz;
 if(K2.z>0.){vec2 c=(q-.5)*vec2(AS,1.);float r=length(c);q+=c/(r+1e-3)*sin(r*38.-b*14.)*.03*K2.z;}
 if(K1.w>0.){float y=floor(q.y*22.),z=floor(t*20.);q.x+=(hs(vec2(y,z))-.5)*step(.55,hs(vec2(y+5.,z)))*.35*K1.w;}
 vec3 c;
 if(K1.z>0.){c=vec3(0.);for(int i=0;i<12;i++)c+=X((q-.5)/(1.+float(i)/11.*.34*K1.z)+.5);c/=12.;}
 else c=X(q);
 float o=K1.y;if(o>.001){c.r=X(q-vec2(o,0.)).r;c.b=X(q+vec2(o,0.)).b;}
 if(K3.x>0.)c=mix(c,1.-c,K3.x);
 if(K3.y>0.)c=(c-.5)*(1.+K3.y*1.1)+.5+K3.y*.06;
 if(K3.z>0.)c=mix(c,vec3(lu(c)),K3.z);
 if(O2.x>0.){vec3 g=vec3(0.);for(int i=0;i<14;i++)g+=max(X(q+sp2(i,14.)*.06*vec2(1.,AS))-.5,0.);c+=g/14.*2.4*O2.x;}
 c=max(c*g1+g2,0.);c=pow(c,vec3(g3.z));c=(c-.5)*g3.y+.5;c=mix(vec3(lu(c)),c,g3.x);c*=O2.w;
 if(O1.z>0.)c=sc(c,mix(vec3(1.,.35,.08),vec3(.8,.2,1.),v.y)*smoothstep(.45,.9,F(vec2(v.x*1.2+t*.25,v.y*.8-t*.12))+.36*abs(v.x-.5))*O1.z);
 if(O1.w>0.)c+=SC(v,floor(t*12.))*O1.w;
 if(O2.y>0.)c*=1.-O2.y*.45*(.5+.5*sin(v.y*R.y*PI*.5));
 if(O1.x>0.)c+=(hs(floor(v*R*.6)+fract(t)*91.)-.5)*.42*O1.x*(1.-.5*lu(c));
 float r=length((v-.5)*vec2(AS*1.35,1.));
 c*=1.-(O1.y+K3.w*.9)*smoothstep(.25,.78,r);
 c=mix(c,CF,K2.w);c=mix(c,vec3(0.),M.w);c=mix(c,vec3(1.),K1.x);
 if(O2.z>0.)c*=step(O2.z*.13,min(v.y,1.-v.y));
 gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
function makeGL(w,h){
  const cv=newCanvas(w,h),gl=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
  if(!gl||!(gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT)||{}).precision)return null;
  const VS='attribute vec2 z;varying vec2 v;uniform float fl;void main(){v=vec2(z.x*.5+.5,.5+.5*fl*z.y);gl_Position=vec4(z,0.,1.);}';
  const sh=(ty,src)=>{const s=gl.createShader(ty);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error(gl.getShaderInfoLog(s));return s};
  let vs;try{vs=sh(gl.VERTEX_SHADER,VS)}catch(e){console.error(e);return null}
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const progs=new Map();
  const prog=(kind,id)=>{const key=kind+id;let o=progs.get(key);if(o)return o;
    try{const src=kind==='e'?GLEND:(kind==='f'?GLFX:GLTR).replace('@',()=>(kind==='f'?fxOf(id):trOf(id)).s),q=gl.createProgram(),fs=sh(gl.FRAGMENT_SHADER,src);gl.attachShader(q,vs);gl.attachShader(q,fs);gl.bindAttribLocation(q,0,'z');gl.linkProgram(q);if(!gl.getProgramParameter(q,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(q));o={q,l:{}};gl.deleteShader(fs)}
    catch(e){if(gl.isContextLost())throw e;console.error('Effekt '+key,e.message);if(kind==='e'||id==='none'||id==='cut')throw e;o=prog(kind,kind==='f'?'none':'cut')}
    progs.set(key,o);return o};
  const tex=()=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);for(const [k,v] of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);return x};
  const src=tex(),src2=tex(),buf3=[0,1,2,3].map(()=>{const x=tex();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,x,0);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);return {x,f}});
  let [now,prev,last,spare]=buf3;
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.viewport(0,0,w,h);
  const run=(o,un,tx,to)=>{gl.useProgram(o.q);gl.bindFramebuffer(gl.FRAMEBUFFER,to);
    const loc=n=>n in o.l?o.l[n]:(o.l[n]=gl.getUniformLocation(o.q,n));
    let i=0;for(const n in tx){const l=loc(n);if(l){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tx[n]);gl.uniform1i(l,i);i++}}
    for(const n in un){const l=loc(n),v=un[n];if(!l)continue;typeof v==='number'?gl.uniform1f(l,v):v.length===2?gl.uniform2fv(l,v):v.length===3?gl.uniform3fv(l,v):gl.uniform4fv(l,v)}
    gl.drawArrays(gl.TRIANGLES,0,3)};
  return {cv,w,h,gl,
    lost:()=>gl.isContextLost(),
    free(){const e=gl.getExtension('WEBGL_lose_context');if(e)e.loseContext()},
    test:()=>{const bad=[];for(const f of FX)if(f.id!=='none'&&prog('f',f.id)===prog('f','none'))bad.push(f.id);for(const f of TR)if(f.id!=='cut'&&prog('t',f.id)===prog('t','cut'))bad.push('t:'+f.id);return bad},
    load(img,to=src){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,to);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)},
    // im Übergang: die vorige Szene läuft mit ihrem eigenen Effekt weiter
    old(img,fx,un){this.load(img,src2);run(prog('f',fx),{R:[w,h],...un,fl:1},{T:src2,H:last.x,G:src2},spare.f);[last,spare]=[spare,last]},
    // neue Szene: das letzte Ergebnis wird zum Bild, aus dem übergeblendet wird
    cut(){[prev,last]=[last,prev]},
    // Programm schon vor dem ersten Einsatz übersetzen und einmal klein ausführen, damit beim Abspielen nichts hängt
    warm(kind,id){const o=prog(kind,id);if(o.w)return false;o.w=1;gl.viewport(0,0,2,2);run(o,{R:[w,h],t:1,u:.5,a:.5,d:1,k:1,x:.5,fl:1},{T:src,H:prev.x,G:last.x},spare.f);gl.viewport(0,0,w,h);return true},
    draw(fx,tr,un,end){const base={R:[w,h],...un};run(prog('f',fx),{...base,fl:1},{T:src,H:prev.x,G:last.x},now.f);
      let pic=now;if(tr!=='cut'){run(prog('t',tr),{...base,x:end.x,fl:1},{T:now.x,G:last.x},spare.f);pic=spare}
      run(prog('e',''),{...base,...end,fl:-1},{T:pic.x},null);[now,prev]=[prev,now]}
  };
}
