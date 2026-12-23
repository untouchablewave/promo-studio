/* Liedtext erkennen: übernommen aus dem Track-Visualizer. Der Song verlässt das Gerät nicht. */
const norm=x=>x.toLowerCase().replace(/ß/g,'ss').normalize('NFD').replace(/[^\p{L}\p{N}]/gu,'');
function lev(a,b){
  let p=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){let d=p[0];p[0]=i;for(let j=1;j<=b.length;j++){const c=p[j];p[j]=Math.min(p[j]+1,p[j-1]+1,d+(a[i-1]===b[j-1]?0:1));d=c}}
  return p[b.length];
}
/* Drei Modelle nacheinander: Stimme vom Beat trennen, zuhören, aufschreiben. Zusammen etwa 800 MB, danach liegen sie im Browser.
   Ohne die Trennung versteht die Erkennung bei Techno fast jedes zweite Wort falsch, kleinere Sprachmodelle auch mit ihr.
   Der Hör-Teil kommt aus einer zweiten Quelle, weil der aus der ersten mehrere GB Speicher für Zwischendaten braucht */
const LYRM={voice:'https://huggingface.co/Politrees/UVR_resources/resolve/929e057b81aa49bc2e6490bef8671f47b2c120f6/models/MDXNet/Kim_Vocal_2.onnx',model:'Xenova/whisper-medium',enc:'onnx-community/whisper-medium-ONNX',mb:[64,299,441]};
const lyrCached=async()=>{try{const k=(await(await caches.open('promo-lyr')).keys()).map(r=>r.url);return [LYRM.voice,LYRM.enc+'/resolve/main/onnx/encoder',LYRM.model+'/resolve/main/onnx/decoder'].every(x=>k.some(u=>u.includes(x)))}catch(_){return false}};
/* Abtastrate ändern, mit sauberem Tiefpass. Der Browser selbst macht das so grob, dass die Erkennung Wörter verwechselt */
function resample(x,from,to,start=0,len=1e9){
  const R=from/to,a=Math.round(start*from),n=Math.max(0,Math.floor(Math.min(len*to,(x.length-a)/R))),d=new Float32Array(n);
  if(R===1){d.set(x.subarray(a,a+n));return d}
  const H=Math.ceil(16*Math.max(1,R)),PH=256,T=2*H,tab=new Float32Array(PH*T),fc=.94/Math.max(1,R);
  for(let p=0;p<PH;p++){let s=0;for(let k=0;k<T;k++){const x=k-H+1-p/PH,w=.42+.5*Math.cos(Math.PI*x/H)+.08*Math.cos(2*Math.PI*x/H),v=Math.abs(x)>=H?0:(x===0?fc:Math.sin(Math.PI*x*fc)/(Math.PI*x))*w;tab[p*T+k]=v;s+=v}for(let k=0;k<T;k++)tab[p*T+k]/=s}
  for(let i=0;i<n;i++){const q=a+i*R,b=Math.floor(q),p=Math.min(PH-1,Math.round((q-b)*PH))*T,o=b-H+1;let s=0;for(let k=0;k<T;k++)s+=(x[o+k]||0)*tab[p+k];d[i]=s}
  return d;
}
/* Stimme freistellen (Netz „Kim Vocal 2“ aus Ultimate Vocal Remover): Klangbild von links und rechts hinein, Klangbild der Stimme heraus.
   net(eingang) rechnet ein Stück von 256 Fenstern, tell meldet den Fortschritt. Ergebnis: Stimme in Mono, 44,1 kHz */
async function voiceOf(L,R,net,tell){
  const nf=7680,df=3072,HOP=1024,T=256,CH=HOP*(T-1),TR=nf/2,GEN=CH-2*TR,n=L.length,out=new Float32Array(n);
  const cos=new Float64Array(nf),sin=new Float64Array(nf),win=new Float64Array(nf),fac=[4,4,4,4,2,3,5];
  for(let i=0;i<nf;i++){cos[i]=Math.cos(2*Math.PI*i/nf);sin[i]=-Math.sin(2*Math.PI*i/nf);win[i]=.5-.5*cos[i]}
  const re=new Float64Array(nf),im=new Float64Array(nf),X=new Float64Array(nf),Y=new Float64Array(nf),tr=new Float64Array(5),ti=new Float64Array(5);
  const fft=(n,s,o,q,l)=>{ // schreibt die Umrechnung von re/im nach X/Y
    if(n===1){X[o]=re[q];Y[o]=im[q];return}
    const p=fac[l],m=n/p,st=nf/p;for(let k=0;k<p;k++)fft(m,s*p,o+k*m,q+k*s,l+1);
    for(let j=0;j<m;j++){
      for(let k=0;k<p;k++){const w=j*k*s,i=o+k*m+j,a=X[i],b=Y[i];tr[k]=a*cos[w]-b*sin[w];ti[k]=a*sin[w]+b*cos[w]}
      for(let k=0;k<p;k++){let a=0,b=0;for(let h=0;h<p;h++){const w=k*h%p*st;a+=tr[h]*cos[w]-ti[h]*sin[w];b+=tr[h]*sin[w]+ti[h]*cos[w]}X[o+k*m+j]=a;Y[o+k*m+j]=b}
    }
  };
  const N=Math.ceil(n/GEN);
  for(let c=0;c<N;c++){
    tell(c/N);const st=c*GEN-TR,inp=new Float32Array(4*df*T),at=(x,i)=>{if(i<0)i=-i;if(i>=CH)i=2*CH-2-i;return x[st+i]||0};
    for(let t=0;t<T;t++){const a=t*HOP-TR;for(let i=0;i<nf;i++){re[i]=at(L,a+i)*win[i];im[i]=at(R,a+i)*win[i]}fft(nf,1,0,0,0);
      for(let f=3;f<df;f++){const g=nf-f;inp[f*T+t]=(X[f]+X[g])/2;inp[(df+f)*T+t]=(Y[f]-Y[g])/2;inp[(2*df+f)*T+t]=(Y[f]+Y[g])/2;inp[(3*df+f)*T+t]=(X[g]-X[f])/2}}
    const v=await net(inp,[1,4,df,T]),sum=new Float64Array(CH+nf),w=new Float64Array(CH+nf);
    for(let t=0;t<T;t++){re.fill(0);im.fill(0);for(let f=0;f<df;f++){const a=(v[f*T+t]+v[(2*df+f)*T+t])/2,b=(v[(df+f)*T+t]+v[(3*df+f)*T+t])/2;re[f]=a;im[f]=-b;if(f){re[nf-f]=a;im[nf-f]=b}}
      fft(nf,1,0,0,0);const a=t*HOP;for(let i=0;i<nf;i++){sum[a+i]+=X[i]/nf*win[i];w[a+i]+=win[i]*win[i]}}
    for(let i=0;i<GEN&&c*GEN+i<n;i++)out[c*GEN+i]=sum[i+2*TR]/Math.max(1e-8,w[i+2*TR]);
  }
  return out;
}
const LYR_WORKER=`
import {WhisperForConditionalGeneration,PreTrainedModel,Tensor,AutoTokenizer,AutoProcessor,env,LogitsProcessor,LogitsProcessorList} from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js';
env.allowLocalModels=false;env.useBrowserCache=false;
// Einen Kern für die Oberfläche frei lassen. Mehrere Kerne gibt es nur, wenn der Browser es erlaubt (siehe sw.js)
env.backends.onnx.wasm.numThreads=self.crossOriginIsolated?Math.max(1,Math.min(6,(navigator.hardwareConcurrency||2)-1)):1;
/* Eine ONNX-Datei ist ein Bündel aus Bauplan und Zahlen. Am Stück geladen liegt sie vierfach im Speicher.
   Hier bleibt nur der Bauplan übrig, die Zahlen werden als Verweis (Stelle, Länge) in die Originaldatei angehängt */
function slim(d,name){
  const out=[],te=new TextEncoder();
  const rd=p=>{let v=0,m=1,b;do{b=d[p++];v+=(b&127)*m;m*=128}while(b>127);return [v,p]};
  const vi=v=>{const a=[];while(v>127){a.push(v%128|128);v=Math.floor(v/128)}a.push(v);return Uint8Array.from(a)};
  const len=a=>a.reduce((n,x)=>n+x.length,0),fld=(n,a)=>[vi(n*8+2),vi(len(a)),...a];
  const walk=(p,end,fn)=>{while(p<end){const s=p;let k,l;[k,p]=rd(p);const w=k%8,n=(k-w)/8;let a=p;if(w===0)[,p]=rd(p);else if(w===1)p+=8;else if(w===5)p+=4;else{[l,a]=rd(p);p=a+l}fn(n,s,a,p,w)}};
  const model=[];
  walk(0,d.length,(n,s,a,e)=>{
    if(n!==7){model.push(d.subarray(s,e));return}
    const g=[];
    walk(a,e,(n,s,a,e)=>{
      if(n!==5||e-a<4096){g.push(d.subarray(s,e));return}
      const t=[];let raw=null;walk(a,e,(n,s,a,e)=>{if(n===9)raw=[a,e-a];else t.push(d.subarray(s,e))});
      if(!raw){g.push(d.subarray(s,e));return}
      for(const [k,v] of [['location',name],['offset',raw[0]],['length',raw[1]]])t.push(...fld(13,[...fld(1,[te.encode(k)]),...fld(2,[te.encode(String(v))])]));
      t.push(Uint8Array.from([14*8,1]));g.push(...fld(5,t));
    });
    model.push(...fld(7,g));
  });
  const r=new Uint8Array(len(model));let o=0;for(const x of model){r.set(x,o);o+=x.length}return r;
}
// Schreibt mit, wie sicher sich das Modell bei jedem Wortstück ist
class Sure extends LogitsProcessor{constructor(n){super();this.n=n;this.p=[]}_call(ids,l){const d=l[0].data;let m=-1e9,s=0;for(let i=0;i<this.n;i++)if(d[i]>m)m=d[i];for(let i=0;i<this.n;i++)s+=Math.exp(d[i]-m);this.p.push(1/s);return l}}
${resample}
${voiceOf}
onmessage=async({data:{song,pcm,grid,voice,model,enc,language,heard}})=>{
  try{
    const box=await caches.open('promo-lyr').catch(()=>null),get=self.fetch.bind(self),ext=[],hub='https://huggingface.co/';
    const load=async u=>{for(let i=0;;i++){let r=null,er;try{r=await get(u)}catch(x){er=x}
      if(r&&r.status!==429&&r.status<500)return r;if(i>=3){if(r)return r;throw er}await new Promise(k=>setTimeout(k,[2000,6000,15000][i]))}};
    // Dateien liegen im Browser-Speicher. Beim ersten Mal direkt dorthin schreiben, ohne sie doppelt im Arbeitsspeicher zu halten
    const file=async(u,big,k=0)=>{
      if(box){const h=await box.match(u);if(h)return h}
      const go=async()=>{const r=await load(u);if(!r.ok||!big||!r.body)return r;let n=0,q=0;
        return new Response(r.body.pipeThrough(new TransformStream({transform(c,t){n+=c.length;if(n-q>2e6){q=n;postMessage({load:n,part:k})}t.enqueue(c)}})),{headers:{'content-type':'application/octet-stream'}})};
      const r=await go();if(!box||!r.ok)return r;
      try{await box.put(u,r);const h=await box.match(u);if(h)return h}catch(_){}
      return go();
    };
    self.fetch=async(u,o)=>{
      if(typeof u!=='string'||!u.includes(model))return get(u,o);
      const big=u.endsWith('.onnx');if(!big)return file(u);
      const r=await file(u.endsWith('/voice.onnx')?voice:u.replace(model+'/resolve/main/onnx/encoder',enc+'/resolve/main/onnx/encoder'),true,heard?2:song?0:1);if(!r.ok)return r;
      const d=new Uint8Array(await r.arrayBuffer());ext.push({path:'w',data:d});return new Response(slim(d,'w'));
    };
    const json=async n=>{const r=await self.fetch(hub+model+'/resolve/main/'+n);if(!r.ok)throw Error('Laden: '+r.status);return r.json()};
    const part=async(name,dtype='q8')=>{const m=await PreTrainedModel.from_pretrained(model,{model_file_name:name,dtype,device:'wasm',session_options:{externalData:ext,enableCpuMemArena:false,enableMemPattern:false,extra:{session:{disable_prepacking:'1'}}}});ext.length=0;return m};
    const SR=16000,W=30*SR;
    // Drei Schritte in drei getrennten Arbeitern. So ist nie mehr als ein Modell im Speicher, wichtig fürs Handy
    if(song){
      // Beim ersten Mal alles am Stück holen, danach liegt es im Browser-Speicher
      if(box)for(const [k,u] of [voice,hub+enc+'/resolve/main/onnx/encoder_model_quantized.onnx',hub+model+'/resolve/main/onnx/decoder_model_merged_quantized.onnx'].entries()){const r=await file(u,true,k);if(!r.ok)throw Error('Laden: '+r.status)}
      const s=(await part('voice','fp32')).sessions.model,net=async(x,dims)=>(await s.run({[s.inputNames[0]]:new Tensor('float32',x,dims).ort_tensor}))[s.outputNames[0]].data;
      const v=await voiceOf(song[0],song[1],net,p=>postMessage({split:p})),top=a=>{let m=0;for(const x of a)m=Math.max(m,Math.abs(x));return m};
      if(top(v)<.02)return postMessage({rows:[],end:1});
      // Lautstärke der Stimme, 100 Werte je Sekunde: damit setzt lyrLines die Zeilenanfänge genau auf den Einsatz
      const env=new Float32Array(Math.floor(v.length/441));for(let i=0;i<env.length;i++){let e=0;for(let j=i*441;j<i*441+441;j++)e+=v[j]*v[j];env[i]=Math.sqrt(e/441)}
      // Beim Trennen geht etwas von der Stimme verloren. Ein Viertel vom Original dazu hilft dem Modell hörbar auf die Sprünge
      for(let i=0;i<v.length;i++)v[i]+=.125*(song[0][i]+song[1][i]);
      const d=resample(v,44100,16000),m=top(d);
      for(let i=0;i<d.length;i++)d[i]*=.95/m;return postMessage({voice:d,env},[d.buffer,env.buffer]);
    }
    if(!heard){
      // Fenster von 30 s mit Überlappung. Sie beginnen am Anfang einer Musikphrase, da versteht das Modell am meisten
      const N=pcm.length,step=Math.max(1,Math.floor(24/grid))*grid*SR,n=N<=W?1:Math.ceil((N-W)/step)+1,out=[],pr=await AutoProcessor.from_pretrained(model),a=await part('encoder_model');
      for(let i=0;i<n;i++){
        postMessage({hear:i/n});const o=Math.round(i*step),seg=pcm.slice(o,o+W);let e=0;for(const v of seg)e+=v*v;
        const w={o,len:seg.length/SR};out.push(w);if(Math.sqrt(e/seg.length)<=.004)continue;
        const {input_features}=await pr(seg),h=(await a.sessions.model.run({input_features:input_features.ort_tensor})).last_hidden_state;w.h=h.data;w.dims=h.dims;
      }
      return postMessage({heard:out},out.filter(w=>w.h).map(w=>w.h.buffer));
    }
    const n=heard.length,win=heard.map(w=>w.o),tk=await AutoTokenizer.from_pretrained(model),g=await json('generation_config.json'),TB=g.no_timestamps_token_id+1,b=await part('decoder_model_merged');postMessage({ready:1});
    // Von den vielen Ausgaben nur holen, was gebraucht wird: das nächste Wortstück und die Schichten, aus denen die Wortzeiten kommen
    const D=b.sessions.model,need=new Set(g.alignment_heads.map(h=>'cross_attentions.'+h[0])),names=D.outputNames,want=names.filter(x=>x==='logits'||x.startsWith('present')||need.has(x)),cross=names.filter(x=>x.startsWith('cross_attentions'));
    const dec={inputNames:D.inputNames,outputNames:names,config:D.config,run:async f=>{const r=await D.run(f,want),L=r.logits,o={};for(const k of want)if(!k.startsWith('cross'))o[k]=r[k];for(const k of cross)o[k]=r[k]||new L.constructor('float32',new Float32Array(L.dims[1]),[1,1,L.dims[1],1]);return o}};
    let now=null;const m=new WhisperForConditionalGeneration(b.config,{model:{inputNames:['input_features'],run:async()=>Object.defineProperty({},'last_hidden_state',{value:new Tensor('float32',now.h,now.dims)})},decoder_model_merged:dec},{generation_config:g});
    // Whispers eigene Sperrliste (Noten, Klammern …): ohne sie kommt bei Musik nur "*Musik*" heraus
    const bad=(g.suppress_tokens||[]).map(k=>[k]),all=[];
    for(const [i,o] of win.entries()){
      now=heard[i];if(!now.h){all.push([]);continue}
      const len=now.len,hear=async extra=>{
        let live=[];
        const streamer={first:true,put(v){if(this.first){this.first=false;return}for(const k of v.flat().map(Number)){if(k>=TB)postMessage({done:Math.min(.99,(i+(k-TB)*.02/len)/n)});else if(k<g.eos_token_id)live.push(k)}if(live.length)postMessage({live:tk.decode(live)})},end(){}};
        const sure=new Sure(g.eos_token_id),lp=new LogitsProcessorList();lp.push(sure);
        const r=await m.generate({inputs:new Tensor('float32',new Float32Array(1),[1,1,1]),logits_processor:lp,language,task:'transcribe',return_timestamps:true,return_token_timestamps:true,num_frames:Math.min(1500,Math.floor(len*50)),max_new_tokens:200,bad_words_ids:bad,streamer,...extra});
        const ids=r.sequences.tolist()[0].map(Number),ts=r.token_timestamps.tolist()[0],segs=[],n0=ids.length-sure.p.length;let cur=null;
        ids.forEach((k,i)=>{
          if(k>=TB){const s=(k-TB)*.02;if(cur&&cur.w.length){cur.e=s;segs.push(cur);cur=null}else cur={t:s,w:[]};return}
          if(k>=g.eos_token_id||!cur)return;
          const x=tk.decode([k]),w=cur.w[cur.w.length-1],c=sure.p[i-n0]??1;
          if(!w||x.startsWith(' '))cur.w.push({k:[k],t:ts[i],e:ts[i+1]??ts[i]+.4,c:[c]});
          else{w.k.push(k);if(!'.,!?;:'.includes(x.trim())){w.e=ts[i+1]??w.e;w.c.push(c)}}
        });
        if(cur&&cur.w.length)segs.push({...cur,e:len});
        return segs.map(s=>s.w.map(w=>({x:tk.decode(w.k).trim(),t:w.t+o/SR,e:w.e+o/SR,c:w.c})));
      };
      let c=await hear({});const ws=c.flat().map(w=>w.x.toLowerCase());
      if(ws.length>30&&new Set(ws).size/ws.length<.2)c=await hear({no_repeat_ngram_size:4});
      // Bei Wiederholungen schreibt das Modell von sich selbst ab und wirkt dann zu sicher: Es zählt die Sicherheit beim ersten Mal
      const seen=new Map(),fl=c.flat(),key=fl.map(w=>w.x.toLowerCase().replace(/[^a-zäöüß0-9]/g,''));
      fl.forEach((w,j)=>{const k=key.slice(Math.max(0,j-2),j+1).join(' ');if(seen.has(k))w.c=seen.get(k).c;else seen.set(k,w)});
      all.push(c);
    }
    // Überlappende Fenster dort zusammensetzen, wo in beiden gerade nicht gesungen wird, möglichst in der Mitte
    let rows=all[0];
    for(let i=1;i<n;i++){
      const from=win[i]/SR,to=(win[i-1]+W)/SR,mid=(from+to)/2,A=rows.flat(),B=all[i].flat();let cut=mid,best=-9;
      for(let t=from+1;t<to-1;t+=.1){const d=Math.min(...A.concat(B).map(w=>t<w.t?w.t-t:t>w.e?t-w.e:0)),v=Math.min(d,.6)-Math.abs(t-mid)*.05;if(v>best){best=v;cut=t}}
      rows=rows.map(r=>r.filter(w=>w.t<cut)).concat(all[i].map(r=>r.filter(w=>w.t>=cut))).filter(r=>r.length);
    }
    postMessage({rows,end:1});
  }catch(err){const e=String(err&&err.message||err);postMessage({err:e,net:/fetch|network|laden:|load failed|load file|locate file/i.test(e)||!navigator.onLine})}
};`;
// Typische Fehl-Ausgaben bei reiner Musik
const JUNK=/^(musik|music|applaus|untertitel.*|.*amara\.org.*|vielen dank.*|thanks? (you )?for watching.*|copyright.*|.*(zdf|swr|wdr|ard text|funk).*20\d\d.*|bis zum n(ä|a)chsten mal.*|you|\.+)[.!\s]*$/i;
/* Aus erkannten Wörtern kurze Zeilen fürs Video: neue Zeile bei jeder Gesangspause, nach Satzzeichen und wenn es zu lang wird.
   w sind die Einsätze der Wörter, gezählt ab Zeilenanfang */
const LINK=/^(und|aber|doch|oder|denn|weil|dass|wenn|der|die|ein|eine|mein|dein|and|but|or|the|a|my|your|cause|if|when)$/;
const doubt=ws=>{const c=ws.flatMap(w=>w.c);return Math.min(...c)<.4||c.reduce((a,p)=>a+Math.log(p),0)/c.length<-.3};
function lyrLines(rows,end,env){
  const L=[],loud=env&&[...env].sort((a,b)=>a-b)[Math.floor(env.length*.95)];
  for(const r of rows){
    if(JUNK.test(r.map(w=>w.x).join(' ')))continue;
    const ws=[];
    for(const w of r){const x=w.x.replace(/[♪♫#*"„“”»«\[\]()]+/g,'').trim(),n=norm(x);if(!n)continue;
      let k=0;while(k<ws.length&&norm(ws[ws.length-1-k].x)===n)k++;if(k>=8)continue;ws.push({x,t:w.t,e:Math.max(w.t+.08,Math.min(w.e,w.t+.35+x.length*.09)),c:w.c||[1]})}
    if(!ws.length)continue;
    // Das erste Wort nach einer Pause klebt sonst am Ende der Zeile davor, auch wenn der Gesang erst später weitergeht
    ws.forEach((w,i)=>{const z=ws[i+1],q=ws[i-1];if(z&&z.t-w.t>(q?.9:.5)&&(!q||/[,.!?;:]$/.test(q.x)||LINK.test(norm(w.x)))){w.t=z.t-Math.min(.35,.12+w.x.length*.05);w.e=z.t}});
    for(let i=1;i<ws.length;i++)ws[i].t=Math.max(ws[i].t,ws[i-1].t+.04);
    let cur=[];const flush=()=>{if(cur.length)L.push(cur);cur=[]},n=()=>cur.reduce((a,w)=>a+w.x.length+1,0);
    for(const w of ws){const q=cur[cur.length-1];if(q&&(w.t-q.e>.45||(/[,.!?;:]$/.test(q.x)&&n()>=16)||n()+w.x.length>34))flush();cur.push(w)}
    flush();
  }
  L.sort((a,b)=>a[0].t-b[0].t);
  // Zeilenanfang auf den nächsten Einsatz der Stimme ziehen: vorher still, danach laut
  if(loud>.004)L.forEach((ws,i)=>{
    const q=L[i-1],t=ws[0].t,lo=Math.max(t-.4,q?q[q.length-1].t+.15:0),hi=Math.min(t+.25,ws[1]?ws[1].t-.06:t+.25);let best=null;
    for(let k=Math.max(0,Math.round(lo*100));k<=hi*100&&k+8<env.length;k++){
      let a=0,b=0;for(let j=Math.max(0,k-12);j<k;j++)a=Math.max(a,env[j]);for(let j=k;j<k+8;j++)b+=env[j]/8;
      if(a<.12*loud&&b>.22*loud&&(best==null||Math.abs(k/100-t)<Math.abs(best-t)))best=k/100;
    }
    if(best!=null)ws[0].t=best;
  });
  const out=L.map((ws,i)=>{const t=ws[0].t,z=ws[ws.length-1],nx=L[i+1]?L[i+1][0].t:end;
    return {t:+t.toFixed(2),e:+Math.max(t+.3,Math.min(nx,z.e+.5,end)).toFixed(2),x:ws.map(w=>w.x).join(' ').replace(/[,;.:]+$/,''),w:ws.map(w=>+(w.t-t).toFixed(2)),...(doubt(ws)?{u:1}:{})}}).filter(l=>l.t<end-.1);
  return lyrSame(out);
}
/* In Refrains kommt dieselbe Zeile mehrfach, verstanden wird sie aber nicht jedes Mal gleich.
   Fast gleiche Zeilen bekommen die Fassung, die am häufigsten erkannt wurde. Eine unsichere Zeile bekommt die sichere Fassung,
   wenn sie an derselben Stelle im Refrain steht: gleiche Zeile davor, gleicher Abstand. u heißt: unsicher, bitte prüfen */
function lyrSame(L){
  const K=L.map(l=>norm(l.x)),sure=new Set(K.filter((_,i)=>!L[i].u)),first=K.map(k=>K.filter(x=>x===k).length);
  L.forEach((l,i)=>{
    let best=-1,bs=0;
    L.forEach((m,j)=>{if(K[j]===K[i]||!sure.has(K[j]))return;
      const s=1-lev(K[i],K[j])/Math.max(K[i].length,K[j].length),near=i&&j&&K[i-1].slice(-14)===K[j-1].slice(-14),same=near&&l.u&&Math.abs(l.t-L[i-1].t-m.t+L[j-1].t)<.25;
      if((same&&s>=.2||first[j]>1&&first[j]>first[i]&&s>=(near?(l.u?.33:.6):.78))&&s+same>bs){bs=s+same;best=j}});
    if(best<0){if(sure.has(K[i]))delete l.u;return}
    const n=l.x.split(' ').length,w=L[best].w;l.x=L[best].x;if(l.x.split(' ').length!==n){if(w&&bs>1)l.w=[...w];else delete l.w} // gleiche Stelle im Refrain: auch die Einsätze übernehmen
  });
  return L;
}
