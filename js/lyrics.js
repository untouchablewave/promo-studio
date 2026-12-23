/* Liedtext erkennen: übernommen aus dem Track-Visualizer. Der Song verlässt das Gerät nicht. */
const norm=x=>x.toLowerCase().replace(/ß/g,'ss').normalize('NFD').replace(/[^\p{L}\p{N}]/gu,'');
function lev(a,b){
  let p=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){let d=p[0];p[0]=i;for(let j=1;j<=b.length;j++){const c=p[j];p[j]=Math.min(p[j]+1,p[j-1]+1,d+(a[i-1]===b[j-1]?0:1));d=c}}
  return p[b.length];
}
function lyrMatchText(rows,lines){
  const w=[];
  lines.forEach(l=>{const a=l.split(/\s+/);a.forEach((x,i)=>w.push({x,n:norm(x),s:i===0,z:i===a.length-1}))});
  let hit=0;
  for(const r of rows){
    const q=norm(r.x);if(q.length<4)continue;
    let best=0,bx='';
    for(let i=0;i<w.length;i++){
      let c='';
      for(let j=i;j<w.length&&j<i+24;j++){
        c+=w[j].n;
        if(c.length<q.length*.65)continue;if(c.length>q.length*1.45)break;
        const sc=1-lev(q,c)/Math.max(q.length,c.length)+(w[i].s?.05:0)+(w[j].z?.05:0);
        if(sc>best){best=sc;bx=w.slice(i,j+1).map(k=>k.x).join(' ')}
      }
    }
    if(best>=.52){r.x=bx;hit++}
  }
  return hit;
}
const LYR_WORKER=`
import {pipeline,env} from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js';
env.allowLocalModels=false;
if(typeof caches==='undefined')env.useBrowserCache=false;
onmessage=async({data:{pcm,model,language}})=>{
  try{
    const f={};
    const p=await pipeline('automatic-speech-recognition',model,{dtype:'q8',device:'wasm',progress_callback:x=>{
      if(x.status==='progress'&&x.total){f[x.file]=[x.loaded,x.total];let a=0,b=0;for(const k in f){a+=f[k][0];b+=f[k][1]}postMessage({load:a,total:b})}
    }});
    postMessage({ready:1});
    const SR=16000,N=pcm.length;let o=0;
    while(o<N-SR){
      const seg=pcm.slice(o,o+30*SR),len=seg.length/SR;let e=0;for(const v of seg)e+=v*v;
      let adv=len,out=[];
      if(Math.sqrt(e/seg.length)>.004){
        // Whispers eigene Sperrliste (Noten, Klammern …): ohne sie kommt bei Musik nur "*Musik*" heraus
        const opt={language,task:'transcribe',return_timestamps:true,max_new_tokens:200,bad_words_ids:(p.model.generation_config.suppress_tokens||[]).map(k=>[k])};
        let r=await p(seg,opt);
        const ws=(r.text||'').toLowerCase().split(' ').filter(Boolean);
        if(ws.length>30&&new Set(ws).size/ws.length<.2)r=await p(seg,{...opt,no_repeat_ngram_size:4});
        let c=(r.chunks||[]).map(k=>({t:k.timestamp[0]??0,e:k.timestamp[1],x:k.text}));
        const l=c[c.length-1];
        if(l&&o+30*SR<N&&(l.e==null||l.e>=len-.3)&&l.t>8){c.pop();adv=l.t}
        else if(l&&l.e!=null&&l.e>15)adv=l.e;
        out=c.map(k=>({t:k.t+o/SR,e:Math.min(k.e??k.t+4,len)+o/SR,x:k.x}));
      }
      o+=Math.round(adv*SR);
      postMessage({rows:out,done:Math.min(1,o/N)});
    }
    postMessage({end:1});
  }catch(err){postMessage({err:String(err&&err.message||err)})}
};`;
// Typische Fehl-Ausgaben bei reiner Musik
const JUNK=/^(musik|music|applaus|untertitel.*|.*amara\.org.*|vielen dank.*|thanks? (you )?for watching.*|copyright.*|.*(zdf|swr|wdr|ard text|funk).*20\d\d.*|bis zum n(ä|a)chsten mal.*|you|\.+)[.!\s]*$/i;
function lyrClean(rows){
  const out=[];
  for(const r of rows){
    let x=r.x.replace(/[♪♫#*]+/g,' ').replace(/\[[^\]]*\]|\([^)]*\)/g,' ').replace(/\s+/g,' ').trim();
    x=x.replace(/((?:[^\s]+\s+){0,5}?[^\s]+?)[,.!]?(?:\s+\1[,.!]?){3,}(?=\s|$)/gi,'$1 $1 $1');
    if(!norm(x)||JUNK.test(x))continue;
    // lange Zeilen teilen, Zeit nach Textlänge
    const ws=x.split(' '),n=Math.max(1,Math.ceil(x.length/46)),per=x.length/n;
    let cur='',t=r.t;const parts=[];
    for(const w of ws){cur+=(cur?' ':'')+w;if(parts.length<n-1&&(cur.length>=per||(cur.length>per*.7&&/[,.!?]$/.test(w)))){parts.push(cur);cur=''}}
    if(cur)parts.push(cur);
    for(const q of parts){const d=(r.e-r.t)*q.length/x.length;out.push({t:+t.toFixed(2),e:+(t+d).toFixed(2),x:q.replace(/[,;]$/,'')});t+=d}
  }
  return out;
}

async function lyrPcm(buf,start,len){
  const n=Math.ceil(len*16000),oc=new OAC(1,n,16000),s=oc.createBufferSource();
  s.buffer=buf;s.connect(oc.destination);s.start(0,start,len);
  const d=(await oc.startRendering()).getChannelData(0);
  let m=0;for(const v of d)m=Math.max(m,Math.abs(v));
  if(m>0){const g=.95/m;for(let i=0;i<d.length;i++)d[i]*=g}
  return d;
}
