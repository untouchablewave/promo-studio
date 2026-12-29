/* Projekt-Datei: sichern, weitergeben, wieder öffnen. Nur auf Knopfdruck, die Seite selbst merkt sich weiterhin nichts.
   Drin sind alle Einstellungen und der Song. Clips stehen nur als Verweis darin (Drive, Dropbox oder Dateiname), damit die Datei klein bleibt.
   Aufbau: "PROMO1\n", Länge der Angaben (4 Bytes), Angaben als JSON, danach der Song */
const QUELL=new WeakMap(); // Datei → {from:'dropbox',url}
let songFile=null;
const PROJ={
  art:/\.promo$/i,
  name(){return (S.name.replace(/[\\/:*?"<>|]+/g,' ').trim()||'Promo')+'.promo'},
  datei(){
    const c=S.clips.map(c=>({id:c.id,...(M.get(c.id)||{}).quelle})),j=new TextEncoder().encode(JSON.stringify({S,clips:c,song:songFile&&{name:songFile.name,type:songFile.type}})),n=new Uint8Array(4);new DataView(n.buffer).setUint32(0,j.length);
    return new File(['PROMO1\n',n,j,...(songFile?[songFile]:[])],this.name(),{type:'application/octet-stream'});
  },
  sichern(){
    if(S.demo)return say('Lade zuerst deinen Song oder deine Clips.');const f=this.datei(),dl=()=>{const u=URL.createObjectURL(f),a=el('a',{href:u,download:f.name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);say('Projekt gesichert. Du findest es bei deinen Downloads.')};this.sauber=JSON.stringify(S);
    if(PHONE&&navigator.canShare&&navigator.canShare({files:[f]}))navigator.share({files:[f]}).catch(e=>{if(e.name!=='AbortError')dl();else this.sauber=''});else dl();
  },
  waehlen(){const i=el('input',{type:'file'});i.onchange=()=>{const f=i.files[0];if(f)this.oeffnen(f)};i.click()}, // ohne Dateifilter, sonst ist die Datei am iPhone grau
  async lies(f){
    const a=new Uint8Array(await f.slice(0,11).arrayBuffer());if(new TextDecoder().decode(a.subarray(0,7))!=='PROMO1\n')throw new Error('art');
    const n=new DataView(a.buffer).getUint32(7),j=JSON.parse(await f.slice(11,11+n).text());if(!j.S||!Array.isArray(j.S.clips)||!Array.isArray(j.S.scenes))throw new Error('art');
    return {...j,ton:j.song?new File([f.slice(11+n)],j.song.name,{type:j.song.type||''}):null};
  },
  // Clips, die auf dem Gerät lagen, muss der Mensch einmal selbst zeigen
  fragen(L){return new Promise(r=>{
    const i=el('input',{type:'file',accept:'video/*,.mov,.mp4,.m4v,.webm',multiple:true}),m=el('p',{className:'warn',role:'alert'}),li=el('ul',{}),mal=()=>li.replaceChildren(...L.filter(l=>!l.file).map(l=>el('li',{textContent:l.name})));mal();
    i.onchange=()=>{for(const f of i.files){const l=L.find(l=>!l.file&&l.name===f.name&&l.size===f.size)||L.find(l=>!l.file&&l.name===f.name)||L.find(l=>!l.file&&l.size===f.size);if(l)l.file=f}mal();const n=L.filter(l=>!l.file).length;if(!n)dlg.close();else m.textContent=n===1?'Einer fehlt noch.':n+' fehlen noch.'};
    show(h2('Wo sind diese Clips?'),para('Sie lagen auf deinem Gerät und stecken nicht in der Projekt-Datei. Wähl sie einmal aus.'),el('div',{className:'songs'},li),m,row(btn('Clips auswählen',()=>i.click(),'go'),btn('Ohne sie weiter',()=>dlg.close(),'w')));dlg.addEventListener('close',r,{once:true})})},
  async oeffnen(f){
    await opened;if(busy||HOL.an)return say('Einen Moment, hier wird noch geladen.');START.weg();P.stop();LYR.stop();await shut();let p;
    try{p=await this.lies(f)}catch(e){console.warn('Projekt:',e.message);return say('Das ist keine Projekt-Datei vom Promo-Studio.')}
    const rec=new Map(p.S.clips.map(c=>[c.id,c])),L=p.clips.filter(q=>rec.has(q.id)&&q.name).map(q=>{
      const l={name:String(q.name),size:+q.size||0,sek:+q.sek||0,fest:q.fest||null,alt:rec.get(q.id),u:{ganz:true}};
      if(q.from==='drive'&&/^[\w-]+$/.test(q.drive))Object.assign(l,{from:'drive',id:q.drive,rk:q.rk||'',url:`${DAPI}/${q.drive}?alt=media&supportsAllDrives=true`});
      else if(q.from==='dropbox'&&/^https:\/\/[\w.-]+\.dropboxusercontent\.com\//.test(q.url))Object.assign(l,{from:'dropbox',url:q.url});return l});
    const hier=L.filter(l=>!l.url);if(hier.length)await this.fragen(hier);
    const im=new Set(p.S.scenes.map(s=>s.clip)),da=L.filter(l=>l.url||l.file),erst=da.filter(l=>im.has(l.alt.id)),rest=da.filter(l=>!im.has(l.alt.id)),vorher=HOL.L;
    busy=true;const ctl=job=new AbortController(),bar=el('div'),m=el('p',{textContent:'Song wird gelesen …'});show(h2('Projekt wird geöffnet'),el('div',{className:'pg'},bar),m,row(btn('Abbrechen',()=>ctl.abort(),'w')));
    try{
      const b=p.ton?await decodeSong(p.ton):demoSong(),an=await analyse(b);let tor=Promise.resolve(),n=0;const offen=[...erst];HOL.erste=true;
      const einer=async()=>{while(offen.length&&!ctl.signal.aborted){const l=offen.shift();try{const f=await HOL.hole(l,ctl.signal),d=tor.catch(()=>{}).then(()=>HOL.sieh(l,f,ctl.signal));tor=d;await d}catch(e){if(ctl.signal.aborted)return;console.warn('Clip:',l.name,e&&e.message||e);l.weh=e||new Error('?')}
        n++;bar.style.width=n/erst.length*100+'%';m.textContent=`${n} von ${erst.length} Clips sind da`}};
      m.textContent='Clips werden geholt …';await Promise.all([1,2,PHONE?0:3].filter(Boolean).map(einer));HOL.erste=false;
      if(ctl.signal.aborted){for(const l of erst)if(l.da)HOL.werfe(l.alt.id);busy=false;job=null;await shut();return say('Abgebrochen.')}
      for(const c of S.clips)if(!rec.has(c.id)&&!String(c.id).startsWith('demo'))HOL.werfe(c.id);
      song=b;A=an;songFile=p.ton;mixKey='';past=[];future=[];S={...S,...p.S,demo:false};regrid();busy=false;job=null;HOL.L=erst;await shut();
      if(S.scenes.some(s=>!M.has(s.clip)))cutScenes(false);sel=0;P.t=0;ui();changed();panel();this.sauber=JSON.stringify(S);
      const f=erst.filter(l=>l.weh).length+hier.filter(l=>!l.file).length;say(f?`Projekt geöffnet. ${f===1?'Ein Clip fehlt':f+' Clips fehlen'}, dort steht jetzt ein anderer.`:'Projekt geöffnet, du kannst weitermachen.');FILM.bauen();if(rest.length)HOL.start(rest,true);
    }catch(e){console.error(e);HOL.erste=false;HOL.L=vorher;busy=false;job=null;await shut();say('Das Projekt ließ sich nicht öffnen.')}
  },
  sauber:''
};
// Vor dem Schließen oder Neuladen nachfragen, solange etwas Eigenes drin ist, das nicht gesichert wurde
addEventListener('beforeunload',e=>{if(!S.demo&&!PROJ.weg&&PROJ.sauber!==JSON.stringify(S)){e.preventDefault();e.returnValue=''}});
