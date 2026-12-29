/* Song und Clips über Freigabe-Links von Dropbox und Google Drive holen. Alles läuft direkt vom Dienst ins Gerät.
   Einzelne Dateien gibt Dropbox an Webseiten heraus. Ganze Ordner nicht, und Google Drive antwortet
   fremden Webseiten nur über die Drive API mit Schlüssel. Wo das nicht klappt, gibt es zwei Schritte: herunterladen, dann auswählen. ZIP-Dateien packt take() aus */
const NODRIVE='Google Drive gibt das nicht heraus. Tippe dort auf „Teilen“, stell „Jeder, der über den Link verfügt“ ein und versuch es nochmal.';
const SHUT='Dropbox gibt diese Datei nicht heraus. Tippe dort auf „Teilen“, stell „Jeder mit dem Link“ ein und kopier den Link neu.';
/* Google Drive. Der Schlüssel ist absichtlich öffentlich: Google nimmt ihn nur von dieser Webseite und nur für die Drive API an,
   und er öffnet nur Dateien, die ohnehin für jeden mit Link freigegeben sind. Ein selbst eingefügter Schlüssel hat Vorrang und bleibt in diesem Browser */
const GOWN='AIzaSyC4vU_ri58z64sVb2Lau18OIS_pZHGdNtc',GKEY='promo-gkey',gkey=()=>{try{return localStorage.getItem(GKEY)||GOWN}catch(_){return GOWN}};
const keyIn=t=>/^[\w.-]{30,120}$/.test(t.trim())?t.trim():'';
const DAPI='https://www.googleapis.com/drive/v3/files';
const dhead=(l,key=gkey())=>({'X-Goog-Api-Key':key,...(l&&l.rk?{'X-Goog-Drive-Resource-Keys':l.id+'/'+l.rk}:{})});
async function drive(path,l,signal,key){
  let r;for(let i=1;;i++)try{r=await fetch(DAPI+path,{signal,credentials:'omit',referrerPolicy:'origin',headers:dhead(l,key)});break}catch(e){if(i>3||signal&&signal.aborted||!navigator.onLine)throw e;await new Promise(r=>setTimeout(r,900*i))} // Google weist zwischendurch einzelne Anfragen ab
  if(r.ok)return r.json();
  let why='',e={};try{e=(await r.json()).error;why=((e.details||[]).find(x=>x.reason)||{}).reason||((e.errors||[])[0]||{}).reason||''}catch(_){}
  throw Object.assign(new Error(why||'drive'),{code:r.status,why});
}
// Prüft den Schlüssel mit einer Datei, die es nicht gibt: „nicht gefunden“ heißt, der Schlüssel darf fragen
async function testKey(key){
  try{await drive('/promo-studio-test?fields=id',null,undefined,key);return ''}
  catch(e){
    if(e.code===404)return '';if(!e.code)return 'Google ist gerade nicht erreichbar. Prüfe deine Internetverbindung.';
    return {API_KEY_INVALID:'Google kennt diesen Schlüssel nicht. Kopier ihn nochmal ganz. Ist er ganz neu, warte 5 Minuten.',
      SERVICE_DISABLED:'Der Schlüssel stimmt, aber die „Google Drive API“ ist noch nicht aktiviert.',accessNotConfigured:'Der Schlüssel stimmt, aber die „Google Drive API“ ist noch nicht aktiviert.',
      API_KEY_SERVICE_BLOCKED:'Der Schlüssel ist nicht für die „Google Drive API“ freigegeben. Wähl sie bei den API-Einschränkungen aus.',
      API_KEY_HTTP_REFERRER_BLOCKED:`Der Schlüssel ist nicht für diese Seite freigegeben. Trag bei den Websites ein: ${location.origin}/*`}[e.why]||`Google lehnt den Schlüssel ab (${e.why||e.code}). Änderungen brauchen bis zu 5 Minuten.`;
  }
}
// Alle Songs und Clips in einem Drive-Ordner, auch in Unterordnern
async function driveList(l,signal,deep=0,dir=''){
  const out=[],subs=[];let page='';
  do{const q=new URLSearchParams({q:`'${l.id}' in parents and trashed=false`,fields:'nextPageToken,files(id,name,mimeType,size,resourceKey,shortcutDetails,videoMediaMetadata)',pageSize:'1000',orderBy:'name_natural',supportsAllDrives:'true',includeItemsFromAllDrives:'true',...(page?{pageToken:page}:{})}),r=await drive('?'+q,l,signal);
    for(const f of r.files||[]){const s=f.shortcutDetails||{},x={from:'drive',id:s.targetId||f.id,rk:s.targetResourceKey||f.resourceKey||'',name:f.name,show:f.name,size:+f.size||0,dir},t=s.targetMimeType||f.mimeType||'';x.sek=((f.videoMediaMetadata||{}).durationMillis||0)/1000;x.mime=t;
      if(t==='application/vnd.google-apps.folder')subs.push(x);else if(mimeOf(f.name)||/^(audio|video)\//.test(t)||/\.zip$/i.test(f.name))out.push(x)}
    page=r.nextPageToken||''}while(page);
  // Verknüpfungen nennen keine Größe, also beim Ziel nachfragen
  await Promise.all(out.filter(x=>!x.size).slice(0,60).map(async x=>{try{const f=await drive(`/${x.id}?fields=size,videoMediaMetadata&supportsAllDrives=true`,x,signal);x.size=+f.size||0;x.sek=((f.videoMediaMetadata||{}).durationMillis||0)/1000}catch(_){}}));
  if(deep<3)for(const s of subs)out.push(...await driveList(s,signal,deep+1,(dir?dir+' / ':'')+s.name));return out;
}
const isVid=l=>/^video\//.test(l.mime||'')||/^video\//.test(mimeOf(l.name)||'');
const dec=s=>{try{return decodeURIComponent(s.replace(/\+/g,' '))}catch(_){return s}};
// Sucht alle Links im Text. Ergebnis je Link: from, url und name, sonst open (selbst herunterladen) oder why (geht so nicht)
function readLinks(txt){
  const out=[],seen=new Set();
  for(let s of txt.replace(/(\S)(?=https?:\/\/)/gi,'$1 ').match(/(?:https?:\/\/|(?:www\.)?dropbox\.com\/|drive\.google\.com\/)[^\s<>"']+/gi)||[]){
    s=s.replace(/[),.;]+$/,'');let u;try{u=new URL(/^https?:/i.test(s)?s:'https://'+s)}catch(_){continue}
    const h=u.hostname.replace(/^www\./,''),p=u.pathname,q=u.searchParams,l={from:'',name:''};
    if(h==='dropbox.com'||h==='dl.dropbox.com'||h.endsWith('dropboxusercontent.com')){
      l.from='dropbox';u.protocol='https:';q.delete('raw');q.set('dl','1');l.id=p+(q.get('preview')||'');
      const file=/\.\w{2,5}$/.test(p),own=h!=='dropbox.com';
      if(!own&&!/^\/(scl\/f[io]|sh?)\//.test(p))l.why='Das ist kein Freigabe-Link. Tippe in Dropbox bei der Datei auf „Teilen“, dann „Link kopieren“.';
      else if(/^\/(scl\/fo|sh)\//.test(p)&&!file){u.hostname='www.dropbox.com';l.open=u.href}
      else{if(!h.startsWith('uc'))u.hostname='dl.dropboxusercontent.com';l.url=u.href;l.name=dec(p.split('/').pop())}
    }else if(/(^|\.)google\.com$/.test(h)){
      l.from='drive';const f=p.match(/\/folders\/([\w-]+)/),d=p.match(/\/d\/([\w-]+)/),id=(f||d||[])[1]||q.get('id');
      if(/^docs\./.test(h)&&!/^\/(uc|file)\b/.test(p))l.why='Das ist ein Google-Dokument, kein Song und kein Clip.';
      else if(!id)l.why='Das ist kein Freigabe-Link. Tippe in Google Drive bei der Datei auf „Teilen“, dann „Link kopieren“.';
      l.id=id;l.folder=!!f;const k=l.rk=q.get('resourcekey')||'';
      l.open=f?u.href:`https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t${k?'&resourcekey='+encodeURIComponent(k):''}`;
    }else l.why='Es gehen nur Links von Dropbox und Google Drive.';
    l.show=l.name||s.replace(/^https?:\/\/(www\.)?/,'').slice(0,40)+(s.length>48?'…':'');
    const k=l.from+(l.id||s);if(!seen.has(k)){seen.add(k);out.push(l)}
  }
  return out;
}
// Herunterladen mit Fortschritt. Reißt die Verbindung ab, geht es an derselben Stelle weiter
async function pull(url,tell,signal,head={}){
  const google=url.startsWith(DAPI);let done=[],part=[],n=0,k=0,all=0,miss=0;
  for(;;){
    const c=new AbortController(),zu=()=>c.abort();let uhr=0,steht=false;const wach=()=>{clearTimeout(uhr);uhr=setTimeout(()=>{steht=true;zu()},25000)};signal.addEventListener('abort',zu); // kommt 25 Sekunden nichts, neu verbinden
    try{
      wach();const r=await fetch(url,{signal:c.signal,credentials:'omit',referrerPolicy:url.startsWith(DAPI)?'origin':'no-referrer',headers:{...head,...(n?{Range:`bytes=${n}-`}:{})}});
      if(!r.ok)throw Object.assign(new Error('http'),{code:r.status});
      if(r.status!==206){done=[];part=[];n=k=0;all=+r.headers.get('content-length')||0;if(all>(PHONE?1.5e9:4e9)){r.body.cancel().catch(()=>{});throw Object.assign(new Error('big'),{code:'big',size:all})}}
      const rd=r.body.getReader();
      for(;;){wach();const x=await rd.read();if(x.done)break;part.push(x.value);n+=x.value.length;k+=x.value.length;if(k>8e6){done.push(new Blob(part));part=[];k=0}tell(n,all)}
      if(all&&n<all)throw new Error('short');
      return new Blob([...done,...part]);
    }catch(e){if(signal.aborted||typeof e.code==='string'||e.code>99&&!(google&&(e.code===429||e.code>=500)&&miss<4)||!n&&!steht&&!google)throw e;if(++miss>4)throw e.code?e:new Error('short');await new Promise(r=>setTimeout(r,(google?1500:800)*miss))}finally{clearTimeout(uhr);signal.removeEventListener('abort',zu)}
  }
}
// Was ist in der Datei? Der Anfang verrät es sicherer als Name oder Angabe des Dienstes
async function kindOf(b){
  const a=new Uint8Array(await b.slice(0,512).arrayBuffer()),s=String.fromCharCode(...a),m=s.slice(4,8),br=s.slice(8,12);
  if(m==='ftyp')return /^M4[AB]/.test(br)?['audio/mp4','m4a']:br==='qt  '?['video/quicktime','mov']:/^(hei|mif|avif|msf)/.test(br)?null:['video/mp4','mp4'];
  if(/^(moov|mdat|wide|free|skip)$/.test(m))return ['video/quicktime','mov'];
  if(s.startsWith('\x1aE\xdf\xa3'))return ['video/webm','webm'];
  if(s.startsWith('RIFF')&&br==='WAVE')return ['audio/wav','wav'];
  if(s.startsWith('FORM')&&/^AIF/.test(br))return ['audio/aiff','aiff'];
  if(s.startsWith('fLaC'))return ['audio/flac','flac'];if(s.startsWith('OggS'))return ['audio/ogg','ogg'];
  if(s.startsWith('ID3')||(a[0]===255&&(a[1]&224)===224))return (a[1]&246)===240&&!s.startsWith('ID3')?['audio/aac','aac']:['audio/mpeg','mp3'];
  if(s.startsWith('PK\x03\x04'))return ['application/zip','zip'];
  if(/^\s*<(!doctype|html|\?xml)/i.test(s))return ['text/html',''];
  return null;
}
const MIME={mov:'video/quicktime',mp4:'video/mp4',m4v:'video/mp4',webm:'video/webm',mp3:'audio/mpeg',wav:'audio/wav',m4a:'audio/mp4',aac:'audio/aac',flac:'audio/flac',aif:'audio/aiff',aiff:'audio/aiff',ogg:'audio/ogg'};
const mimeOf=n=>MIME[(n.match(/\.(\w+)$/)||[])[1]?.toLowerCase()];
// ZIP öffnen, ohne sie ganz in den Speicher zu laden. Das Verzeichnis steht am Ende der Datei
async function unzip(b){
  const read=async(a,n)=>new DataView(await b.slice(a,a+n).arrayBuffer()),big=(d,p)=>Number(d.getBigUint64(p,true));
  const tl=Math.min(b.size,65557),t=await read(b.size-tl,tl);let e=tl-22;while(e>=0&&t.getUint32(e,true)!==0x06054b50)e--;
  if(e<0)throw new Error('zip');
  let n=t.getUint16(e+10,true),len=t.getUint32(e+12,true),at=t.getUint32(e+16,true);
  if(n===65535||len===0xffffffff||at===0xffffffff){const z=await read(big(t,e-12),56);n=big(z,32);len=big(z,40);at=big(z,48)} // über 4 GB
  const d=await read(at,len),out=[];
  for(let p=0;n--&&p+46<=len;){
    const m=d.getUint16(p+10,true),nl=d.getUint16(p+28,true),xl=d.getUint16(p+30,true),end=p+46+nl+xl;let size=d.getUint32(p+20,true),off=d.getUint32(p+42,true);
    const full=d.getUint32(p+24,true),name=new TextDecoder().decode(new Uint8Array(d.buffer,p+46,nl)),base=name.split('/').pop();
    for(let x=p+46+nl;x+4<=end;x+=4+d.getUint16(x+2,true))if(d.getUint16(x,true)===1){let y=x+4;if(full===0xffffffff)y+=8;if(size===0xffffffff){size=big(d,y);y+=8}if(off===0xffffffff)off=big(d,y)}
    p=end+d.getUint16(p+32,true);const type=mimeOf(base);if(!type||base.startsWith('._')||(m!==0&&m!==8))continue;
    const h=await read(off,30),a=off+30+h.getUint16(26,true)+h.getUint16(28,true),raw=b.slice(a,a+size);
    out.push(new File([m?await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob():raw],base,{type}));
  }
  return out;
}
// Verteilt Dateien aus Auswahl, Ablegen, Links und ZIP auf Song und Clips
async function take(fs){
  await opened;const pr=[...fs].find(f=>PROJ.art.test(f.name));if(pr)return PROJ.oeffnen(pr);if(busy)return;let zip=false,bad=false;const all=[];
  for(const f of fs)if(/\.zip$/i.test(f.name)){zip=true;say('Die ZIP-Datei wird geöffnet …');try{all.push(...await unzip(f))}catch(e){console.error(f.name,e);bad=true}}else all.push(f);
  const a=all.filter(isAudio),v=all.filter(f=>!isAudio(f)&&(/^video\//.test(f.type)||mimeOf(f.name)));let s=a[0];
  if(a.length>1||(s&&zip&&!S.demo))s=await askSong(a);
  if(s)await addSong(s);if(v.length)await addClips(v);
  if(bad)say('Diese ZIP-Datei lässt sich nicht öffnen. Lade sie nochmal herunter.');else if(!a.length&&!v.length)say('Darin sind weder Song noch Clips.');
}
const show=(...k)=>{dlg.replaceChildren(...k.flat().filter(Boolean));if(!dlg.open)dlg.showModal();dlg.scrollTop=0};
const shut=()=>new Promise(r=>{if(!dlg.open)return r();dlg.addEventListener('close',r,{once:true});dlg.close()});
const askSong=a=>new Promise(r=>{let s=null;show(h2('Welcher Song?'),el('div',{className:'songs'},...a.map(f=>btn(f.name,()=>{s=f;dlg.close()}))),row(btn(S.demo?'Keinen davon':'Meinen Song behalten',()=>dlg.close(),'w')));dlg.addEventListener('close',()=>r(s),{once:true})});
// Was aus dem Ordner soll geholt werden? Alles ist angehakt
const askFiles=list=>new Promise(r=>{
  let ok=false;const D=[...new Set(list.map(f=>f.dir||''))],roh=D.some(d=>/clip|aufnahme|footage|roh|video|material/i.test(d)&&list.some(f=>f.dir===d&&isVid(f)));
  // Gibt es einen Ordner mit Clips, sind Videos lose daneben meist schon fertige: die bleiben erst mal ohne Haken
  const C=list.map(f=>el('input',{type:'checkbox',checked:!(roh&&!f.dir&&isVid(f)),onchange:()=>sum()})),b=btn('',()=>{ok=true;dlg.close()},'go'),info=para(''),G=[];
  const sum=()=>{const s=list.filter((_,i)=>C[i].checked),v=s.filter(f=>isVid(f)&&f.from==='drive'),alle=s.reduce((a,f)=>a+f.size,0),n=alle-v.reduce((a,f)=>a+f.size,0)+(v.length?HOL.menge(v):0),teil=n<alle*.9;
    b.textContent=s.length?`${s.length} holen (${teil?'etwa ':''}${gb(n)})`:'Nichts ausgewählt';b.disabled=!s.length;info.textContent=teil?`Zusammen wären das ${gb(alle)}. Geholt wird von jedem Clip nur die beste Stelle, in voller Qualität.${PHONE&&n>2e8?' Am besten im WLAN.':''}`:PHONE&&n>2e8?'Am besten im WLAN.':'';info.hidden=!info.textContent;
    for(const [k,I] of G){const m=I.filter(i=>C[i].checked).length;k.checked=m===I.length;k.indeterminate=m>0&&m<I.length}};
  const zeile=i=>el('label',{},C[i],el('span',{textContent:list[i].name}),el('small',{textContent:list[i].size?mb(list[i].size)+' MB':''}));
  const teile=D.length<2?list.map((_,i)=>zeile(i)):D.flatMap(d=>{const I=list.map((_,i)=>i).filter(i=>(list[i].dir||'')===d),k=el('input',{type:'checkbox',onchange:()=>{for(const i of I)C[i].checked=k.checked;sum()}});G.push([k,I]);return [el('label',{className:'ord'},k,el('span',{textContent:d||'Lose im Ordner'}),el('small',{textContent:I.length+(I.length===1?' Datei':' Dateien')})),...I.map(zeile)]});
  show(h2('Was soll geholt werden?'),el('div',{className:'songs'},...teile),info,row(b,btn('Abbrechen',()=>dlg.close(),'w')));sum();
  dlg.addEventListener('close',()=>r(ok?list.filter((_,i)=>C[i].checked):null),{once:true})});
const mb=n=>n<1e7?(n/1e6).toFixed(1).replace('.',','):String(Math.round(n/1e6));

function linkDlg(txt=''){
  P.stop();if(busy)return say('Einen Moment, hier wird noch geladen.');
  const ta=el('textarea',{value:txt,placeholder:'https://www.dropbox.com/…',inputMode:'url',spellcheck:false,autocapitalize:'off','aria-label':'Deine Links'}),m=el('p',{className:'warn',role:'alert'});
  const paste=navigator.clipboard&&navigator.clipboard.readText?btn('Einfügen',async()=>{try{const t=(await navigator.clipboard.readText()).trim();if(t)ta.value=[ta.value.trim(),t].filter(Boolean).join('\n');m.textContent=''}catch(_){ta.focus();m.textContent=PHONE?'Halt den Finger auf das Feld und wähl „Einsetzen“.':'Klick in das Feld und füg den Link mit der Tastatur ein.'}},'w',{autofocus:true}):null;
  const go=async()=>{const k=keyIn(ta.value);
    if(k){m.textContent='Schlüssel wird geprüft …';const w=await testKey(k);if(!w){try{localStorage.setItem(GKEY,k)}catch(_){}linkDlg();dlg.querySelector('.warn').textContent='Der Google-Schlüssel funktioniert. Drive-Links laden jetzt von allein.'}else m.textContent=w;return}
    const L=readLinks(ta.value);if(!L.length){m.textContent=ta.value.trim()?'Das ist kein Link von Dropbox oder Google Drive.':'Füg zuerst einen Link ein.';return}getLinks(L)};
  show(h2('Von Dropbox oder Drive holen'),para('Links zu Song und Clips einfügen, gern mehrere auf einmal.'),ta,m,row(...[paste,btn('Holen',go,'go')].filter(Boolean)),
    el('ul',{className:'how'},el('li',{textContent:'Dropbox-Dateien kommen von allein: dort auf „Teilen“, dann „Link kopieren“.'}),gkey()?el('li',{textContent:'Google Drive, auch ganze Ordner: „Teilen“, auf „Jeder, der über den Link verfügt“ stellen, „Link kopieren“.'}):null,el('li',{textContent:(gkey()?'Ganze Dropbox-Ordner':'Google Drive und ganze Ordner')+': Du lädst sie mit einem Tipp herunter und wählst sie dann hier aus.'})),row(btn('Zurück',()=>dlg.close(),'w')));
}
async function getLinks(L){
  // Mit Schlüssel: Drive-Ordner auflisten und Drive-Dateien direkt holen. Klappt das nicht, bleiben die zwei Schritte
  const lost=[];
  if(gkey()&&L.some(l=>l.from==='drive'&&!l.why)){
    show(h2('Wird geholt'),para('Google Drive wird gefragt …'));const all=[];
    for(const l of L){
      if(l.from!=='drive'||l.why){all.push(l);continue}
      try{
        if(!l.folder){const f=await drive(`/${l.id}?fields=name,size,mimeType,videoMediaMetadata&supportsAllDrives=true`,l);all.push({...l,name:f.name,show:f.name,size:+f.size||0,mime:f.mimeType||'',sek:((f.videoMediaMetadata||{}).durationMillis||0)/1000,open:''});continue}
        const f=await driveList(l);if(!f.length){lost.push([l.show,'In diesem Ordner sind weder Song noch Clips, oder er ist nicht für „Jeder, der über den Link verfügt“ freigegeben.']);continue}
        const s=f.length>1?await askFiles(f):f;if(!s)return say('Abgebrochen.');all.push(...s);if(f.length>1)show(h2('Wird geholt'),para('Google Drive wird gefragt …'));
      }catch(e){console.warn('drive',e.message,e.code||'');if(e.code===404)lost.push([l.show,NODRIVE]);else all.push(l)}
    }
    L=all;for(const l of L)if(l.from==='drive'&&!l.open&&!l.why)l.url=`${DAPI}/${l.id}?alt=media&supportsAllDrives=true`;
  }
  const V=L.filter(l=>l.from==='drive'&&l.url&&l.size&&isVid(l));L=L.filter(l=>!V.includes(l)); // Clips aus Drive holt HOL in Teilstücken
  const bar=el('div'),m=el('p',{textContent:'Verbindung wird aufgebaut …'}),ctl=job=new AbortController(),got=[],bad=lost,hand=L.filter(l=>l.open&&!l.why),F=L.filter(l=>!hand.includes(l));let lock=null;
  if(F.some(l=>l.url))show(h2('Wird geholt'),el('div',{className:'pg'},bar),m,para(PHONE?'Lass die Seite offen und das Display an.':'Lass dieses Fenster offen.'),row(btn('Abbrechen',()=>ctl.abort(),'w')));
  try{lock=await navigator.wakeLock.request('screen')}catch(_){}
  for(let i=0;i<F.length&&!ctl.signal.aborted;i++){
    const l=F[i],no=w=>bad.push([l.show,w]);if(l.why){no(l.why);continue}
    try{
      const b=await pull(l.url,(n,all)=>{bar.style.width=(i+(all?n/all:.5))/F.length*100+'%';m.textContent=(F.length>1?`${i+1} von ${F.length}: `:'')+(all?`${mb(n)} von ${mb(all)} MB`:`${mb(n)} MB`)},ctl.signal,l.from==='drive'?dhead(l):{}),k=await kindOf(b);
      if(!k||k[0]==='text/html'){no(k?(l.from==='drive'?NODRIVE:SHUT):'Das ist weder ein Song noch ein Video.');continue}
      got.push(new File([b],/\.\w{2,4}$/.test(l.name)?l.name:`${l.name||(k[0].startsWith('audio')?'Mein Song':'Clip '+(i+1))}.${k[1]}`,{type:k[0]}));if(l.from==='dropbox')QUELL.set(got[got.length-1],{from:'dropbox',url:l.url});
    }catch(e){
      if(ctl.signal.aborted)break;console.warn(l.from,e.message,e.code||'');
      no(!navigator.onLine?'Keine Internetverbindung.':e.code==='big'?`Mit ${(e.size/1e9).toFixed(1).replace('.',',')} GB zu groß für dieses Gerät. Kürz den Clip vorher.`:e.code===429?'Dieser Link wurde heute zu oft geladen und ist für eine Weile gesperrt.':e.code===404||e.code===410?'Unter diesem Link liegt nichts mehr.':e.message==='short'?'Die Verbindung ist abgerissen. Versuch es nochmal.':l.from==='drive'?NODRIVE:SHUT);
    }
  }
  job=null;try{lock&&lock.release()}catch(_){}
  if(ctl.signal.aborted){await shut();return say('Abgebrochen.')}
  if(got.length){await shut();await take(got)}
  if(V.length){await HOL.start(V);if(!HOL.L.length)return}
  let at=0;const load=btn('',()=>{window.open(hand[at].open,'_blank','noopener,noreferrer');at=(at+1)%hand.length;label()},'w'),label=()=>load.textContent='1. Herunterladen'+(hand.length>1?` (${at+1} von ${hand.length})`:'');label();
  if(hand.length||bad.length)show(
    ...(hand.length?[h2('Noch zwei Schritte'),para([hand.some(l=>l.from==='dropbox')&&'Ganze Ordner gibt Dropbox nur als ZIP-Datei heraus.',hand.some(l=>l.from==='drive')&&'Google Drive lässt Webseiten nicht direkt an deine Dateien.',hand.some(l=>l.folder)&&'Tippe im Drive-Ordner auf „Alle herunterladen“.','Auspacken musst du nichts.'].filter(Boolean).join(' ')),
      row(load),row(btn('2. Auswählen',()=>$('fZip').click(),'go'))]:[]),
    ...(bad.length?[h2(got.length||hand.length||V.some(l=>l.da)?'Nicht alles hat geklappt':'Das hat nicht geklappt'),el('ul',{},...bad.map(([n,w])=>el('li',{},el('b',{textContent:n}),el('br'),w)))]:[]),
    row(bad.length?btn('Anderen Link einfügen',()=>linkDlg(),hand.length?'w':'go'):null,btn('Schließen',()=>dlg.close(),'w')));
}
// Link irgendwo auf der Seite eingefügt (Strg+V): gleich das Fenster damit öffnen
addEventListener('paste',e=>{if(dlg.open||/INPUT|TEXTAREA/.test(e.target.tagName))return;const t=e.clipboardData.getData('text');if(readLinks(t).some(l=>l.from)){e.preventDefault();linkDlg(t.trim())}});
