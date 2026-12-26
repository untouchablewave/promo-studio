/* Fertiges MP4 rechnen (H.264 + AAC), komplett auf dem Gerät */
const lib=src=>new Promise((r,j)=>{if(document.querySelector(`script[src="${src}"]`))return r();const s=document.createElement('script');s.src=src;s.onload=r;s.onerror=()=>{s.remove();j(new Error('lib'))};document.head.append(s)});
async function openReader(m,w,h){
  const B=Mediabunny;
  try{
    const input=new B.Input({source:new B.BlobSource(m.file),formats:B.ALL_FORMATS}),tr=await input.getPrimaryVideoTrack();
    if(!tr||!await tr.canDecode())throw new Error('decode');
    const t0=Math.max(0,await tr.getFirstTimestamp()),sink=new B.CanvasSink(tr,{width:w,height:h,fit:'cover',poolSize:4});
    return {async*frames(ts){for await(const f of sink.canvasesAtTimestamps(ts.map(t=>t+t0)))yield f?{src:f.canvas,w,h}:null},close(){input.dispose&&input.dispose()}};
  }catch(e){
    // Ausweichweg: Bild für Bild über das normale Video-Element
    const v=mkVideo(m.url);v.load();if(v.readyState<2)await once(v,'loadeddata',15000);
    return {single:true,async*frames(ts){for(const t of ts){try{await seekTo(v,t)}catch(_){}yield {src:v,w:v.videoWidth,h:v.videoHeight}}},close(){v.removeAttribute('src');v.load();v.remove()}};
  }
}
async function renderVideo(S,A,mix,size,onProgress,signal){
  if(typeof VideoEncoder==='undefined')throw new Error('noencoder');
  await lib('vendor/mediabunny.min.js');const B=Mediabunny;
  if(!await B.canEncodeAudio('aac',{numberOfChannels:2,sampleRate:48000,bitrate:192000})){await lib('vendor/mediabunny-aac-encoder.min.js');MediabunnyAacEncoder.registerAacEncoder()}
  let w=size===720?720:1080,h=w/9*16,rate=w===1080?12e6:6e6;
  if(w===1080&&!await B.canEncodeVideo('avc',{width:w,height:h,bitrate:rate})){w=720;h=1280;rate=6e6}
  if(!await B.canEncodeVideo('avc',{width:w,height:h,bitrate:rate}))throw new Error('noencoder');
  await needStyle(S.style);
  const cv=newCanvas(w,h),g=makeStage(cv),FPS=30,N=Math.round(S.len*FPS);
  const out=new B.Output({format:new B.Mp4OutputFormat({fastStart:'in-memory'}),target:new B.BufferTarget()});
  const vs=new B.CanvasSource(cv,{codec:'avc',bitrate:rate,keyFrameInterval:1}),as=new B.AudioBufferSource({codec:'aac',bitrate:192000});
  out.addVideoTrack(vs,{frameRate:FPS});out.addAudioTrack(as);
  const readers=new Map();let n=0,old=null,oldIt=null; // old: vorige Szene, läuft im Übergang weiter
  try{
    await out.start();
    const sound=as.add(mix).then(()=>as.close());sound.catch(()=>{});
    for(const [i,sc] of S.scenes.entries()){
      const m=M.get(sc.clip),ts=[],nx=S.scenes[i+1],T=f=>(f+.5)/FPS,end=nx?nx.a-trPre(S,nx,sc):sc.b; // Bildmitte zählt: so liegt der Wechsel höchstens ein halbes Bild neben dem Schlag
      for(let f=n;f<N&&T(f)<end-1e-6;f++)ts.push(T(f));
      if(sc===S.scenes[S.scenes.length-1])for(let f=n+ts.length;f<N;f++)ts.push(T(f));
      const at=t=>m?Math.min(clipT(sc,t,m.dur),Math.max(0,m.dur-.06)):0;
      const tail=[];if(hasTr(nx)&&outRuns(sc))for(let f=n+ts.length;f<N&&trX(S,nx,T(f),sc)!==null;f++)tail.push(T(f));
      let it=null,dc=null,keep=false;
      if(m&&m.demo==null){
        let r=readers.get(sc.clip);
        if(!r){if(readers.size>=(PHONE?2:6)){const k=[...readers.keys()].find(k=>!old||k!==old.clip);readers.get(k).close();readers.delete(k)}r=await openReader(m,w,h);readers.set(sc.clip,r)}
        keep=tail.length>0&&!(r.single&&nx.clip===sc.clip);
        it=r.frames(ts.map(at).concat(keep?tail.map(t=>Math.min(oldT(sc,t,m.dur),Math.max(0,m.dur-.06))):[]));
      }else if(m){dc=newCanvas(w,h)}
      for(const t of ts){
        if(signal.aborted)throw new DOMException('','AbortError');
        let img=null;
        if(it){const x=await it.next();img=x.value||null}
        else if(dc){demoDraw(m.demo,dc.getContext('2d'),at(t),w,h);img={src:dc,w,h}}
        let out=null;
        if(old&&trX(S,sc,t,old)!==null){const mo=M.get(old.clip);if(oldIt){const x=await oldIt.next();if(x.value)out={sc:old,img:x.value}}else if(mo&&mo.demo!=null){const o=g.dc2||(g.dc2=newCanvas(w,h));demoDraw(mo.demo,o.getContext('2d'),oldT(old,t,mo.dur),w,h);out={sc:old,img:{src:o,w,h}}}}
        drawFrame(g,S,A,sc,t,img,true,out,S.scenes[i-1]);
        await vs.add(n/FPS,1/FPS);n++;
        if(n%5===0){onProgress(n/N);await new Promise(r=>setTimeout(r))}
      }
      if(oldIt)await oldIt.return();oldIt=null;old=tail.length?sc:null;
      if(it){if(keep)oldIt=it;else await it.return()}
    }
    vs.close();await sound;await out.finalize();onProgress(1);
    return {blob:new Blob([out.target.buffer],{type:'video/mp4'}),w,h};
  }catch(e){try{await out.cancel()}catch(_){}throw e}
  finally{readers.forEach(r=>r.close());if(g.gl)g.gl.free()}
}
