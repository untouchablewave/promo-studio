/* Rahmen über der Vorschau: So liegen die Knöpfe und Texte von TikTok und Instagram Reels später über dem Video.
   Nur zum Anschauen, ins fertige Video kommt davon nichts. Maße im Videoraster 1080×1920 */
const RAHMEN={art:'tiktok',NAMEN:{tiktok:'TikTok',reels:'Reels',aus:'Aus'},
  I:{herz:'M12 20.8S3.4 15.6 3.4 9.5A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 8.6 2.9c0 6.1-8.6 11.3-8.6 11.3z',blase:'M12 3.4c5 0 9 3.3 9 7.6s-4 7.7-9 7.7l-1.5-.1-4 2.5v-3.7C4.3 16 3 13.7 3 11c0-4.3 4-7.6 9-7.6z',merken:'M6 3h12v18l-6-4.6L6 21z',pfeil:'M13 5l8.4 7L13 19v-4.3c-5 .1-8 1.7-10 4.8.3-5.6 3.6-9.6 10-10.4z',
    rund:'M20.2 20.4l-1.1-3.9a8.6 8.6 0 1 0-2.6 2.6z',flieger:'M21.5 3.5 2.5 10l7.6 3.7L14 21.5zM21.5 3.5 10.1 13.7',nochmal:'M3.5 8.5 7 5l3.5 3.5M7 5v9.5a3 3 0 0 0 3 3h4M20.5 15.5 17 19l-3.5-3.5M17 19V9.5a3 3 0 0 0-3-3h-4',lupe:'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.4 15.4 20.5 20.5',kamera:'M4 7.5h3.5L9 5h6l1.5 2.5H20a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8.5a1 1 0 0 1 1-1zM12 9.3a3.7 3.7 0 1 1 0 7.4 3.7 3.7 0 0 1 0-7.4z',note:'M9 17.5V5l10-2v12.5M9 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 15.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z'},
  // Symbol mit Mitte x,y und Größe g. voll: weiß gefüllt, sonst nur Linie
  i(n,x,y,g,voll){const z=g/24;return `<path transform="translate(${x-g/2} ${y-g/2}) scale(${z})" d="${this.I[n]}" ${voll?'fill="#fff"':`fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`}/>`},
  t(s,x,y,g,b=600,a='start',o=1){return `<text x="${x}" y="${y}" font-size="${g}" font-weight="${b}" text-anchor="${a}" fill-opacity="${o}">${s}</text>`},
  kopf(x,y,r){return `<circle cx="${x}" cy="${y}" r="${r}" fill="#5b5b68" stroke="#fff" stroke-width="4"/><circle cx="${x}" cy="${y-r*.2}" r="${r*.32}" fill="#e8e8ee"/><path d="M${x-r*.55} ${y+r*.62}a${r*.55} ${r*.48} 0 0 1 ${r*1.1} 0z" fill="#e8e8ee"/>`},
  bild(){
    const roh=typeof S==='undefined'||S.demo?'Dein Track':S.name,kurz=n=>(roh.length>n?roh.slice(0,n-1).trim()+'…':roh).replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`),{i,t}=this,I=i.bind(this),T=t.bind(this);
    const grund=`<defs><linearGradient id="rU" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient><linearGradient id="rO" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient></defs><path fill="url(#rU)" d="M0 1480h1080v440H0z"/><path fill="url(#rO)" d="M0 0h1080v240H0z"/>`;
    if(this.art==='tiktok')return grund+T('Folge ich',430,92,42,600,'middle',.72)+T('Für dich',650,92,42,750,'middle')+'<path d="M622 112h56" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'+I('lupe',1010,78,62)
      +this.kopf(1012,888,48)+'<circle cx="1012" cy="940" r="20" fill="#fe2c55"/><path d="M1003 940h18M1012 931v18" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'
      +I('herz',1012,1040,84,1)+T('24,8K',1012,1112,30,600,'middle')+I('blase',1012,1184,80,1)+T('312',1012,1254,30,600,'middle')+I('merken',1012,1326,72,1)+T('1894',1012,1394,30,600,'middle')+I('pfeil',1012,1464,80,1)+T('741',1012,1532,30,600,'middle')
      +'<circle cx="1012" cy="1822" r="48" fill="#17171c" stroke="#3a3a44" stroke-width="14"/><circle cx="1012" cy="1822" r="19" fill="#fe2c55"/>'
      +T('deinname',44,1668,44,750)+T(kurz(38),44,1728,38,500)+T('#techno #rave #newmusic',44,1782,38,700)+I('note',62,1836,38)+T('Originalton – deinname',94,1849,36,500);
    return grund+T('Reels',48,134,58,800)+I('kamera',1006,114,72)
      +I('herz',1014,1070,78)+T('24,8K',1014,1142,30,600,'middle')+I('rund',1014,1212,72)+T('312',1014,1282,30,600,'middle')+I('nochmal',1014,1350,76)+T('96',1014,1420,30,600,'middle')+I('flieger',1014,1488,72)+T('741',1014,1558,30,600,'middle')
      +'<g fill="#fff"><circle cx="994" cy="1636" r="6"/><circle cx="1014" cy="1636" r="6"/><circle cx="1034" cy="1636" r="6"/></g><rect x="981" y="1764" width="66" height="66" rx="14" fill="#5b5b68" stroke="#fff" stroke-width="5"/>'
      +this.kopf(84,1672,38)+T('deinname',142,1687,40,700)+'<rect x="352" y="1640" width="168" height="62" rx="16" fill="none" stroke="#fff" stroke-width="3.5"/>'+T('Folgen',436,1684,34,650,'middle')
      +T(kurz(30)+' #techno …',46,1764,38,500)+'<rect x="44" y="1792" width="452" height="58" rx="29" fill="#fff" fill-opacity=".2"/>'+I('note',78,1821,32)+T('deinname · Originalton',106,1833,32,550);
  },
  // Nur neu malen, wenn sich etwas geändert hat
  zeig(){
    const k=this.art+(S.demo?'':S.name);if(k===this.alt)return;this.alt=k;const v=$('rahmen'),an=this.art!=='aus';v.innerHTML=an?this.bild():'';v.style.display=an?'':'none';$('screen').classList.toggle('gerahmt',an);
    $('rahmenB').lastChild.textContent=this.NAMEN[this.art];$('rahmenB').setAttribute('aria-pressed',String(an));$('rahmenB').setAttribute('aria-label','Rahmen in der Vorschau: '+this.NAMEN[this.art]);
  },
  weiter(){const L=Object.keys(this.NAMEN);this.art=L[(L.indexOf(this.art)+1)%L.length];this.zeig()}
};
$('rahmenB').onclick=()=>RAHMEN.weiter();
