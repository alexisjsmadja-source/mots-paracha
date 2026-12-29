// Les mots de la paracha — tout le code de l'appli.
// Données : lexique.json [clé, hébreu, sens, racine, nb, 'n' si nom propre, formes[[forme, morph, nb]], versets[[livre,ch,v]]]
//           gen…deut.json [ch, v, texte (préfixes/suffixes séparés par « / »), index lexique, index morph, פ ou ס]
{
const $=s=>document.querySelector(s),main=$('#main'),dlg=$('#dlg');
const BK=['gen','exod','lev','num','deut'],BF=['Genèse','Exode','Lévitique','Nombres','Deutéronome'],SEF=['Genesis','Exodus','Leviticus','Numbers','Deuteronomy'];
let LEX,MOR,PAR,CAL,T={},IX={},FAM={},TOT=0;
const ls={get(k,d){try{return JSON.parse(localStorage.getItem('mdp-'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('mdp-'+k,JSON.stringify(v))}catch{}}};
let P=ls.get('prog',{r:0,w:{}});               // w : clé → [boîte, jour de révision, horodatage]
let O=Object.assign({aide:'new',voy:true,taam:false,fs:28,nb:8},ls.get('opt',{}));
let par,ali=0,view='home',S=null,cloud='local';
const today=()=>{const d=new Date();return Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)};
const IV=[0,1,3,7,16,35,90];                   // jours avant la révision suivante, par boîte
const box=i=>(P.w[LEX[i][0]]||[-1])[0],isName=i=>LEX[i][5]==='n',acq=i=>box(i)>=2;
const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt()+';');
const pl=(n,s,p)=>n.toLocaleString('fr-FR')+' '+(n>1?p||s+'s':s);

/* ---------- enregistrement ---------- */
let doc=null,timer=0,busy=false,again=false;
const put=(i,b,d)=>{P.w[LEX[i][0]]=[b,d,Date.now()];save()};
const drop=i=>{P.w[LEX[i][0]]=[-1,0,Date.now()];save()};
function save(){ls.set('prog',P);clearTimeout(timer);timer=setTimeout(push,1500)}
function merge(q){if(!q)return;const r=Math.max(P.r||0,q.r||0),w={};
  for(const s of[P.w,q.w||{}])for(const k in s)if(s[k][2]>r&&(!w[k]||s[k][2]>w[k][2]))w[k]=s[k];
  P={r,w};ls.set('prog',P)}
async function push(){if(!doc)return;if(busy){again=true;return}busy=true;
  try{const s=await doc.get();const old=s.exists?s.data().j:'';if(old)merge(JSON.parse(old));
    if(!s.metadata?.fromCache){const j=JSON.stringify(P);if(j!==old)await doc.set({j});cloud='cloud'}}catch{cloud='local'}
  busy=false;if(again){again=false;push()}}
async function connect(){try{const db=await window.claude?.use?.('db'),u=await window.claude?.use?.('user');const id=await u?.id();if(!db||!id)return;
  doc=db.doc('data/users/'+id+'/progress');await push();if(view==='home'&&!dlg.open)render()}catch{}}
addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(timer);push()}});

/* ---------- textes ---------- */
const book=async b=>T[b]||(T[b]=await(await fetch(BK[b]+'.json')).json());
const before=(a,c,v)=>a[0]<c||(a[0]===c&&a[1]<v);
function verses(p,a){const[,,b,al]=PAR[p],s=a==null?[al[0][0],al[0][1]]:al[a],e=a==null?al[6]:al[a];
  return T[b].filter(v=>!before(v,s[0],s[1])&&!before([e[2],e[3]],v[0],v[1]))}
const pct=vs=>{let n=0,k=0;for(const v of vs)for(const i of v[3])if(!isName(i)){n++;acq(i)&&k++}return n?k/n:0};
const counts=vs=>{const c=new Map;for(const v of vs)for(const i of v[3])if(!isName(i))c.set(i,(c.get(i)||0)+1);return c};
const p100=x=>Math.floor(x*100)+' %';
const TA=/[\u0591-\u05af\u05bd\u05bf\u05c0\u05c4\u05c5\u034f\u200d]/g,PT=/[\u0591-\u05bd\u05bf-\u05c7\u034f\u200d]/g;
const cons=s=>s.replace(/[^א-ת]/g,'');
const shape=s=>{s=s.replace(/\//g,'');if(!O.voy)return s.replace(PT,'');return O.taam?s:s.replace(TA,'')};
const plain=s=>s.replace(TA,'');
const short=g=>g.split(';')[0].replace(/\([^)]*\)/g,'').split(',')[0].replace(/[!?…]/g,'').trim();

/* ---------- grammaire ---------- */
const PRE={'ו':['et','et'],'ה':['le, la, les','le'],'ב':['dans, en, avec','dans'],'ל':['à, pour','à'],'מ':['de, depuis','de'],'כ':['comme','comme'],'ש':['que, qui','que']};
const PO={'1cs':['mon, ma, mes','moi','mon'],'2ms':['ton, ta, tes (à un homme)','toi','ton'],'2fs':['ton, ta, tes (à une femme)','toi','ton'],'3ms':['son, sa, ses (à lui)','lui','son'],'3fs':['son, sa, ses (à elle)','elle','son'],'1cp':['notre, nos','nous','notre'],'2mp':['votre, vos','vous','votre'],'2fp':['votre, vos (féminin)','vous','votre'],'3mp':['leur, leurs','eux','leur'],'3fp':['leur, leurs (à elles)','elles','leur']};
const PE={'1cs':'je','2ms':'tu (masc.)','2fs':'tu (fém.)','3ms':'il','3fs':'elle','3cs':'il / elle','1cp':'nous','2mp':'vous','2fp':'vous (fém.)','3mp':'ils','3fp':'elles','3cp':'ils / elles','2cp':'vous','2cs':'tu'};
const BI={q:'paal',N:'nifal (souvent passif)',p:'piel (souvent intensif)',P:'poual (passif du piel)',h:'hifil (souvent « faire faire »)',H:'houfal (passif du hifil)',t:'hitpael (souvent réfléchi)',v:'hichtafel (réfléchi)'};
const TE={p:'passé',q:'vav + passé, à lire au futur',i:'futur',w:'vav + futur, à lire au passé (récit)',h:'volonté : « que je… »',j:'souhait : « qu’il… »',v:'impératif',r:'participe : en train de…',s:'participe passif : … (fait)',a:'infinitif d’insistance',c:'infinitif'};
const GE={m:'masculin',f:'féminin',b:'masc. ou fém.',c:'commun'},NB={s:'singulier',p:'pluriel',d:'duel (paire)'};
const mainIx=ms=>{let k=ms.length-1;while(k>0&&ms[k][0]==='S')k--;return k};
function gram(m){const t=m[0],u=m[1];
  if(t==='V'){const f=m[2],pg='pqiwhjv'.includes(f)?PE[m.slice(3,6)]:'';return'Verbe, '+(BI[u]||'forme rare')+' · '+(TE[f]||'')+(pg?' · '+pg:'rs'.includes(f)?' · '+[GE[m[3]],NB[m[4]]].filter(Boolean).join(' '):'')}
  if(t==='N'){if(u==='p')return'Nom propre';if(u==='g')return'Nom de peuple ou de famille';return'Nom '+[GE[m[2]],NB[m[3]]].filter(Boolean).join(' ')+(m[4]==='c'?' · état construit : « … de »':'')}
  if(t==='A')return(u==='c'?'Nombre ':u==='o'?'Nombre ordinal ':'Adjectif ')+[GE[m[2]],NB[m[3]]].filter(Boolean).join(' ');
  return{R:'Préposition',C:'Conjonction',D:'Adverbe',P:'Pronom',T:'Particule'}[t]||''}
function parse(raw,mi,i){const s=raw.replace('־','').split('/'),ms=MOR[mi].split('/');
  if(s.length!==ms.length)return[{t:raw.replace(/\//g,''),k:'main',l:LEX[i][2],s:short(LEX[i][2]),g:gram(ms[mainIx(ms)])}];
  const k=mainIx(ms),M=ms[k];
  return s.map((t,j)=>{const m=ms[j];
    if(j===k)return{t,k:'main',l:LEX[i][2],s:LEX[i][0]==='853'?'(objet)':short(LEX[i][2]),g:gram(m)};
    if(j<k){const c=cons(t)[0];let[l,h]=m==='Ti'?['est-ce que…','est-ce que']:PRE[c]||['préfixe',''];
      if(m==='Td'&&M[0]==='V'){l='celui qui, ceux qui';h='qui :'}if(m==='Rd'){l=(PRE[c]||[''])[0].split(',')[0]+' + le, la, les';h+=' le'}
      if(c==='ו'&&M[0]==='V'&&M[2]==='w')l='et ; ce vav fait passer le futur au passé';if(c==='ו'&&M[0]==='V'&&M[2]==='q')l='et ; ce vav fait passer le passé au futur';
      return{t,k:'pre',l,s:h}}
    if(m==='Sd')return{t,k:'suf',l:'vers (direction)',s:''};const o=PO[m.slice(2)];
    if(!o)return{t,k:'suf',l:'lettre d’insistance',s:''};
    const n=M[0]==='N'||M[0]==='A'||(M[0]==='V'&&'rs'.includes(M[2]));return{t,k:'suf',l:n?o[0]:o[1],s:o[n?2:1],n}})}
function hint(raw,mi,i){const q=parse(raw,mi,i),m=q.find(x=>x.k==='main'),p=q.filter(x=>x.k==='pre').map(x=>x.s),s=q.find(x=>x.k==='suf'&&x.s);
  const M=MOR[mi].split('/'),v=M[mainIx(M)];let t=m.s;
  if(s)t=s.n?s.s+' '+t:LEX[i][0]==='853'?s.s:t+' '+s.s;
  if(v[0]==='V'&&'pqiwhj'.includes(v[2])){const e=PE[v.slice(3,6)];if(e)t='('+e.replace(/ [(\/].*/,'')+') '+t}
  return[...p,t].join(' ')}
const colored=(raw,mi,i)=>parse(raw,mi,i).map(x=>`<span class="${x.k==='main'?'':x.k}">${plain(x.t)}</span>`).join('');
const partsHtml=(raw,mi,i)=>`<ul class="parts">${parse(raw,mi,i).map(x=>`<li><span>${x.k==='main'?`<b>${esc(x.l)}</b><span class="soft small">${x.g}</span>`:`<b class="${x.k}">${x.l}</b><span class="soft small">${x.k==='pre'?'préfixe':'suffixe'}</span>`}</span><span class="he ${x.k==='main'?'':x.k}">${plain(x.t)}</span></li>`).join('')}</ul>`;

/* ---------- voix ---------- */
let voice=null;const sy=window.speechSynthesis;
const findVoice=()=>{try{voice=sy?.getVoices().find(v=>/^(he|iw)/i.test(v.lang))||null}catch{}};findVoice();sy?.addEventListener?.('voiceschanged',findVoice);
function say(t,i){const k=LEX[i][0];if(['3068','3069','3050'].includes(k))t='השם';else if(k==='430')t='אלוקים';else if(k==='136')t='השם';
  try{sy.cancel();const u=new SpeechSynthesisUtterance(plain(t).replace(/[\/־]/g,''));u.voice=voice;u.lang='he-IL';u.rate=.8;sy.speak(u)}catch{}}
const sayBtn=(t,i)=>voice?`<button class="alt" data-say="${i}" data-t="${esc(t)}">Écouter</button>`:'';

/* ---------- fiche d’un mot ---------- */
const stat=i=>{const b=box(i);return b===9?'Connu':b>=2?'Acquis':b>=0?'En cours d’apprentissage':'Pas encore vu'};
function card(i,raw,mi,ref){const L=LEX[i],n=isName(i),here=T[PAR[par][2]]?counts(verses(par)).get(i)||0:0;
  const fam=(FAM[L[3]]||[]).filter(j=>j!==i).slice(0,8);
  dlg.innerHTML=`<div class="sh"><button class="x" data-close aria-label="Fermer">×</button>
  <div class="he big">${raw?colored(raw,mi,i):L[1]}</div>
  ${raw?partsHtml(raw,mi,i):`<p style="text-align:center;font-size:20px;font-weight:600;margin-bottom:12px">${esc(L[2])}</p>`}
  ${raw?`<p>Forme du dictionnaire : <span class="he" style="font-size:22px">${L[1]}</span></p>`:''}
  <p class="soft">${pl(L[4],'fois','fois')} dans la Torah${here?`, ${here} dans ${PAR[par][0]}`:''}${n?'':' · '+stat(i)}</p>
  <div class="row" style="margin:14px 0">${sayBtn(raw||L[1],i)}${n?'':acq(i)?`<button class="alt" data-set="0" data-i="${i}">À réapprendre</button>`:`<button class="go" data-set="9" data-i="${i}">Je le connais</button>${box(i)<0?`<button class="alt" data-set="0" data-i="${i}">À apprendre</button>`:''}`}</div>
  ${fam.length?`<h3>Même racine <span class="he">${[...L[3]].join('־')}</span></h3><div class="fam">${fam.map(j=>`<button data-lem="${j}"><span class="he">${LEX[j][1]}</span><small>${esc(short(LEX[j][2])||LEX[j][2])}</small></button>`).join('')}</div>`:''}
  ${L[6].length>1?`<h3 style="margin-top:18px">Formes les plus fréquentes</h3><div class="fam">${L[6].map(f=>`<span class="he" style="font-size:22px">${f[0].replace(/[\/־]/g,'')}<small style="font-family:'Instrument Sans',sans-serif"> ${f[2]}</small></span>`).join('')}</div>`:''}
  <p class="small" style="margin-top:18px">${ref?`<a style="color:var(--link)" href="https://www.sefaria.org/${SEF[ref[0]]}.${ref[1]}.${ref[2]}" target="_blank" rel="noopener">Vérifier ce verset sur Sefaria</a>`:'Exemples : '+L[7].map(r=>`${BF[r[0]]} ${r[1]}:${r[2]}`).join(', ')}</p></div>`;
  if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
dlg.addEventListener('close',()=>{document.querySelector('.w.on')?.classList.remove('on')});

/* ---------- accueil ---------- */
function goal(){const c=counts(verses(par));let n=0,k=0;const u=[];for(const[i,x]of c){n+=x;acq(i)?k+=x:u.push(x)}
  u.sort((a,b)=>b-a);const g=Math.min(1,(Math.floor(k/n*10+1e-9)+1)/10);let m=0;while(k<g*n-1e-9&&m<u.length)k+=u[m++];return[m,Math.round(g*100)]}
const dueList=()=>{const t=today();return LEX.map((_,i)=>i).filter(i=>{const w=P.w[LEX[i][0]];return w&&w[0]>=1&&w[0]<9&&w[1]<=t})};
function thisWeek(){const d=new Date();d.setHours(0,0,0,0);for(const r of CAL){const[y,m,j]=r[0].split('-').map(Number),x=new Date(y,m-1,j);if(x>=d)return{d:x,p:r.slice(1)}}return{p:[0]}}
function home(){const vs=verses(par),x=pct(vs),w=thisWeek(),[m,g]=goal(),due=dueList().length,seen=Object.values(P.w).filter(w=>w[0]>=0).length;
  let ac=0,tk=0;LEX.forEach((L,i)=>{if(!isName(i)&&acq(i)){ac++;tk+=L[4]}});
  const cur=w.p.includes(par);
  main.innerHTML=`<div class="top"><div class="wrap"><p>${cur&&w.d?'Chabbat '+w.d.toLocaleDateString('fr-FR',{day:'numeric',month:'long'}):BF[PAR[par][2]]}</p><div class="he">${PAR[par][1]}</div><h1>${PAR[par][0]}</h1>
  <div class="bar"><i style="width:${x*100}%"></i></div><p><span class="pct">${p100(x)}</span> du texte compris</p></div></div>
  <div class="wrap"><section class="card">${seen?`<h2>${x>=1?'Tu as tous les mots de cette paracha':`${pl(m,'mot')} de plus et tu comprends ${g} % de ${PAR[par][0]}`}</h2><p class="soft" style="margin:6px 0 14px">${due?pl(due,'mot')+' à revoir aujourd’hui.':'Aucune révision en attente aujourd’hui.'}</p><div class="row"><button class="go" data-v="learn">Apprendre</button><button class="alt" data-act="level">Cocher les mots que je connais</button></div>`
   :`<h2>Commence par cocher les mots que tu connais</h2><p class="soft" style="margin:6px 0 14px">Deux minutes suffisent. L’appli saura ensuite quoi t’apprendre, et ne traduira plus ces mots dans le texte.</p><div class="row"><button class="go" data-act="level">Cocher mes mots</button><button class="alt" data-v="learn">Partir de zéro</button></div>`}</section>
  <section><h2>Lire la paracha</h2>${PAR[par][3].map((a,j)=>{const q=pct(verses(par,j));return`<button class="ali" data-ali="${j}"><span><b>${j+1}${j?'ᵉ':'ʳᵉ'} aliya</b><span class="soft small">${a[0]}:${a[1]} à ${a[2]}:${a[3]}</span></span><span class="bar"><i style="width:${q*100}%"></i></span><em>${p100(q)}</em></button>`}).join('')}</section>
  <section><label for="pick"><h3 style="margin-bottom:8px">Changer de paracha</h3></label><div class="row"><select id="pick">${BF.map((b,k)=>`<optgroup label="${b}">${PAR.map((p,j)=>p[2]===k?`<option value="${j}" ${j===par?'selected':''}>${p[0]}${w.p.includes(j)?' (cette semaine)':''}</option>`:'').join('')}</optgroup>`).join('')}</select>${cur?'':'<button class="alt" data-act="week">Cette semaine</button>'}</div></section>
  <section><h2>Dans toute la Torah</h2><p style="margin:6px 0 10px"><b>${p100(tk/TOT)}</b> du texte compris, avec ${pl(ac,'mot acquis','mots acquis')} sur ${LEX.filter(L=>L[5]!=='n').length.toLocaleString('fr-FR')}.</p><div class="bar"><i style="width:${tk/TOT*100}%"></i></div>
  <p class="soft small" style="margin-top:14px">${cloud==='cloud'?'Progression enregistrée sur ton compte, retrouvée sur tes autres appareils.':'Progression enregistrée sur cet appareil.'} Calendrier de la diaspora. Les pourcentages ne comptent pas les noms propres.</p>
  <p class="row" style="margin-top:10px"><button class="alt" data-act="copy">Copier ma progression</button><button class="alt" data-act="paste">Reprendre une progression</button></p><div id="mv" role="status"></div>
  ${seen?'<p id="rz"><button class="small" style="color:var(--red)" data-act="reset">Effacer ma progression</button></p>':''}
  <p class="soft small" style="margin-top:8px">Texte : codex de Leningrad ; analyse des mots : Open Scriptures Hebrew Bible (CC BY 4.0). Sens français rédigés par Claude, à vérifier en cas de doute.</p></section></div>`}

/* ---------- lecture ---------- */
function read(){const vs=verses(par,ali),b=PAR[par][2],A=PAR[par][3][ali];
  main.innerHTML=`<div class="tools"><div class="wrap"><button class="chip" data-v="home" aria-label="Retour à la paracha">‹ ${PAR[par][0]}</button>${[['new','Aide : mots nouveaux'],['all','Tout'],['no','Sans aide']].map(([k,l])=>`<button class="chip" data-aide="${k}" aria-pressed="${O.aide===k}">${l}</button>`).join('')}<button class="chip" data-opt="voy" aria-pressed="${O.voy}">Voyelles</button><button class="chip" data-opt="taam" aria-pressed="${O.taam}">Téamim</button><button class="chip" data-fs="-3" aria-label="Texte plus petit">A−</button><button class="chip" data-fs="3" aria-label="Texte plus grand">A+</button></div></div>
  <div class="wrap" style="--fs:${O.fs}px"><h2>${ali+1}${ali?'ᵉ':'ʳᵉ'} aliya</h2><p class="soft" style="margin-bottom:10px">${BF[b]} ${A[0]}:${A[1]} à ${A[2]}:${A[3]}. Touche un mot pour l’ouvrir.</p>
  ${vs.map((v,n)=>{const ws=v[2].split(' ');return`<div class="v"><span class="num">${v[0]}:${v[1]}</span>${ws.map((r,j)=>{const i=v[3][j],k=acq(i),nm=isName(i),h=O.aide==='all'||(O.aide==='new'&&!k);
    return`<button class="w${nm?' nm':''}${k||nm?' ok':''}" data-w="${n},${j}"><span>${shape(r)}${j===ws.length-1?'׃':''}</span>${h?`<small>${esc(hint(r,v[4][j],i))}</small>`:''}</button>`}).join('')}${v[5]?`<span class="num">${v[5]}</span>`:''}</div>`}).join('')}
  <div class="row" style="margin-top:20px">${ali<6?`<button class="go" data-ali="${ali+1}">Aliya suivante</button>`:''}${ali?`<button class="alt" data-ali="${ali-1}">Aliya précédente</button>`:''}</div></div>`;
  main._vs=vs}

/* ---------- test de niveau ---------- */
let LV=null;
function level(){const pool=LV.pool.slice(LV.p*24,LV.p*24+24);
  main.innerHTML=`<div class="wrap"><h2>Touche les mots que tu connais</h2><p class="soft" style="margin:6px 0 14px">Le sens s’affiche quand tu touches : si tu t’es trompé de sens, touche encore pour décocher. Page ${LV.p+1} sur ${Math.ceil(LV.pool.length/24)}, du plus fréquent au plus rare.</p>
  <div class="lvl">${pool.map(i=>`<button data-lv="${i}" aria-pressed="${LV.on.has(i)}"><span class="he">${LEX[i][1]}</span><small>${LV.on.has(i)?esc(LEX[i][2]):''}</small></button>`).join('')}</div>
  <div class="row" style="margin-top:18px"><button class="go" data-act="lvnext">Page suivante</button><button class="alt" data-act="lvend">Terminer</button></div></div>`;main.scrollTop=0}
function lvSave(){for(const i of LV.pool.slice(LV.p*24,LV.p*24+24)){if(LV.on.has(i)){if(!acq(i))put(i,9,0)}else if(acq(i))put(i,1,today())}}

/* ---------- séance ---------- */
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function occ(i){const r=[];for(const v of verses(par))v[3].forEach((x,j)=>x===i&&r.push([v,j]));return r.length?r[Math.random()*r.length|0]:null}
function start(){const c=counts(verses(par)),due=shuf(dueList()).sort((a,b)=>(c.get(b)||0)-(c.get(a)||0)).slice(0,20);
  const want=LEX.map((_,i)=>i).filter(i=>!isName(i)&&box(i)===0);
  const nw=[...c.keys()].filter(i=>box(i)<0).sort((a,b)=>c.get(b)-c.get(a)||LEX[b][4]-LEX[a][4]);
  const rest=nw.length<O.nb?LEX.map((_,i)=>i).filter(i=>!isName(i)&&box(i)<0&&!c.has(i)).sort((a,b)=>LEX[b][4]-LEX[a][4]):[];
  const N=[...want,...nw,...rest].slice(0,O.nb),q=due.map(i=>({t:box(i)>=3?'flip':'fr',i}));
  for(let k=0;k<N.length;k+=4){const g=N.slice(k,k+4);q.push(...g.map(i=>({t:'intro',i})),...shuf([...g]).map(i=>({t:'fr',i})))}
  q.push(...shuf([...N]).map(i=>({t:'he',i,last:1})));
  S={q,p:0,miss:new Set,skip:new Set,isNew:new Set(N),due,N,base:pct(verses(par))};step()}
function learn(){if(S&&S.p<S.q.length)return step();const c=counts(verses(par)),due=dueList().length,left=[...c.keys()].filter(i=>box(i)<0).length;
  main.innerHTML=`<div class="wrap"><h2>Séance du jour</h2><p class="soft" style="margin:6px 0 18px">Les mots viennent de ${PAR[par][0]}, en commençant par ceux qui reviennent le plus souvent.</p>
  <div class="card"><p style="font-size:20px;font-weight:600">${pl(due,'mot')} à revoir</p><p style="font-size:20px;font-weight:600;margin-bottom:14px">${pl(left,'mot nouveau','mots nouveaux')} dans cette paracha</p>
  <p id="nl" style="margin-bottom:8px">Mots nouveaux par séance</p><div class="row" role="group" aria-labelledby="nl">${[0,4,8,12,20].map(n=>`<button class="chip" data-nb="${n}" aria-pressed="${O.nb===n}">${n}</button>`).join('')}</div>
  <div class="row" style="margin-top:18px"><button class="go" data-act="start">Commencer</button></div></div>
  <section style="margin-top:28px"><h3>Comment ça marche</h3><p class="soft">Un mot réussi revient le lendemain, puis après 3, 7, 16 et 35 jours. Dès la deuxième réussite, il est acquis et sa traduction disparaît du texte.</p></section></div>`}
function ctxHtml(o){const[v,j]=o,w=v[2].split(' '),a=Math.max(0,j-3),z=Math.min(w.length,j+4);
  return`<p class="he ctx">${a?'… ':''}${w.slice(a,z).map((x,k)=>k+a===j?`<mark>${plain(x).replace(/\//g,'')}</mark>`:plain(x).replace(/\//g,'')).join(' ').replace(/־ /g,'־').replace(/־<\/mark> /g,'־</mark>')}${z<w.length?' …':''}</p><p class="soft small" style="text-align:center">${BF[PAR[par][2]]} ${v[0]}:${v[1]}</p>`}
function options(i){const kind=j=>(MOR[LEX[j][6][0][1]].split('/').find(x=>'VNA'.includes(x[0]))||'x')[0],k=kind(i),g=LEX[i][2],near=LEX.map((_,j)=>j).filter(j=>j!==i&&!isName(j)&&kind(j)===k&&short(LEX[j][2])&&short(LEX[j][2])!==short(g)&&!LEX[j][2].split(/[,;] */).some(x=>g.includes(x)||x.includes(short(g)))).sort((a,b)=>LEX[b][4]-LEX[a][4]);
  const pos=near.findIndex(j=>LEX[j][4]<=LEX[i][4]),lo=Math.max(0,(pos<0?near.length:pos)-15);const out=[],used=new Set;for(const j of shuf(near.slice(lo,lo+40))){const s=short(LEX[j][2]);if(!used.has(s)){used.add(s);out.push(j)}if(out.length===3)break}return shuf([i,...out])}
function step(){if(S.p>=S.q.length)return end();const s=S.q[S.p],i=s.i,L=LEX[i];s.o??=occ(i);const raw=s.o?s.o[0][2].split(' ')[s.o[1]]:null,mi=s.o?s.o[0][4][s.o[1]]:0;s.raw=raw;s.mi=mi;
  const head=`<div class="row" style="flex-wrap:nowrap"><button class="small soft" data-act="quit">Quitter</button><div class="bar" style="flex:1"><i style="width:${S.p/S.q.length*100}%"></i></div></div>`;
  let h='';
  if(s.t==='intro')h=`<div class="face"><p>Mot nouveau</p><div class="he">${L[1]}</div><p style="font-size:22px;font-weight:600">${esc(L[2])}</p></div>${s.o?ctxHtml(s.o)+partsHtml(raw,mi,i):''}<p class="soft">${pl(L[4],'fois','fois')} dans la Torah.</p><div class="row">${sayBtn(raw||L[1],i)}</div><div class="two"><button class="alt" data-act="skip">Déjà connu</button><button class="go" data-act="next">Suivant</button></div>`;
  else if(s.t==='he'){s.op??=options(i);h=`<div class="face"><p>Quel mot veut dire…</p><p style="font-size:28px;font-weight:700;padding:18px 0">${esc(L[2])}</p></div><div class="opts" style="grid-template-columns:1fr 1fr">${s.op.map(j=>`<button class="he" data-op="${j}">${LEX[j][1]}</button>`).join('')}</div><div id="fb"></div>`}
  else{h=`<div class="face"><p>${s.t==='flip'?'T’en souviens-tu ?':'Que veut dire ce mot ?'}</p><div class="he">${raw?plain(raw).replace(/[\/־]/g,''):L[1]}</div></div>${s.o?ctxHtml(s.o):''}`;
    if(s.t==='flip')h+=`<div id="fb"><button class="go" style="width:100%" data-act="show">Voir la réponse</button></div>`;
    else{s.op??=options(i);h+=`<div class="opts">${s.op.map(j=>`<button data-op="${j}">${esc(LEX[j][2])}</button>`).join('')}</div><div id="fb"></div>`}}
  main.innerHTML=`<div class="wrap ses">${head}${h}</div>`;main.scrollTop=0}
function grade(ok){const s=S.q[S.p],i=s.i,L=LEX[i];if(s.done)return;s.done=1;
  if(!ok){S.miss.add(i);S.q.splice(Math.min(S.q.length,S.p+4),0,{t:s.t==='flip'?'fr':s.t,i,re:1,last:s.last})}
  const isN=S.isNew.has(i);
  if(isN){if(ok&&s.last)put(i,1,today()+1);else if(box(i)<0)put(i,0,today())}
  else if(ok&&!s.re){const b=Math.min(6,box(i)+1);put(i,b,today()+IV[b])}
  else if(!ok)put(i,1,today()+1)}
function answer(btn){const s=S.q[S.p];if(s.done)return;const j=+btn.dataset.op,ok=j===s.i;grade(ok);
  main.querySelectorAll('[data-op]').forEach(b=>{if(+b.dataset.op===s.i)b.classList.add('good');else if(b===btn)b.classList.add('bad')});
  $('#fb').innerHTML=`<p style="font-weight:700;color:var(${ok?'--ok':'--red'});margin-bottom:4px" role="status">${ok?'Exact':'C’était : '+esc(LEX[s.i][2])+'. Ce mot va revenir.'}</p>${s.raw&&s.t!=='he'?partsHtml(s.raw,s.mi,s.i):''}<button class="go" style="width:100%" data-act="next">Continuer</button>`;
  $('#fb [data-act=next]').focus({preventScroll:true});$('#fb').scrollIntoView({block:'nearest'})}
function end(){const n=S.N.filter(i=>!S.skip.has(i)),x=pct(verses(par));const all=[...S.due,...S.N];
  main.innerHTML=`<div class="wrap"><h2>${all.length?'Séance terminée':'Rien à revoir pour l’instant'}</h2><p style="margin:8px 0 16px">${all.length?`${[n.length&&pl(n.length,'mot nouveau','mots nouveaux'),S.due.length&&pl(S.due.length,'mot revu','mots revus')].filter(Boolean).join(', ')||'Tout était déjà connu'}. ${x>S.base?`Tu passes de ${p100(S.base)} à ${p100(x)} de ${PAR[par][0]}.`:'Les mots nouveaux reviennent demain : une réussite de plus et ils seront acquis.'}`:'Choisis un nombre de mots nouveaux pour continuer.'}</p>
  <div class="row"><button class="go" data-ali="${ali}">Lire la ${ali+1}${ali?'ᵉ':'ʳᵉ'} aliya</button><button class="alt" data-act="again">Autre séance</button></div>
  <section style="margin-top:22px">${all.map(i=>row(i)).join('')}</section></div>`;S=null;main.scrollTop=0}

/* ---------- lexique ---------- */
let F={q:'',f:'all',n:60};
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g,'').replace(/œ/g,'oe');
const row=i=>`<button class="lx" data-lem="${i}"><span><b>${esc(LEX[i][2])}</b><span class="soft small">${pl(LEX[i][4],'fois','fois')}${isName(i)?' · nom propre':' · '+stat(i).toLowerCase()}</span></span><span class="he">${LEX[i][1]}</span></button>`;
function lexList(){const c=F.f==='par'?counts(verses(par)):null,h=cons(F.q),q=norm(F.q.trim());
  let r=LEX.map((_,i)=>i).filter(i=>{const L=LEX[i],b=box(i);if(F.f==='name'?!isName(i):isName(i)&&!q)return false;if(c&&!c.has(i))return false;if(F.f==='ok'&&b<2||F.f==='on'&&(b<0||b>1)||F.f==='new'&&b>=0)return false;
    if(h)return cons(L[1]).includes(h)||L[6].some(f=>cons(f[0]).includes(h));return!q||norm(L[2]).includes(q)});
  const ex=i=>h?+(cons(LEX[i][1])===h||LEX[i][6].some(f=>cons(f[0])===h)):q?+(norm(LEX[i][2]).split(/[,;] */).some(x=>x===q)):0;
  r.sort((a,b)=>ex(b)-ex(a)||(c?c.get(b)-c.get(a):0)||LEX[b][4]-LEX[a][4]);
  $('#res').innerHTML=`<p class="soft small">${pl(r.length,'mot')}</p>${r.slice(0,F.n).map(row).join('')}${r.length>F.n?'<p style="margin-top:16px"><button class="alt" data-act="more">Afficher la suite</button></p>':''}`}
function lex(){main.innerHTML=`<div class="wrap"><h2 style="margin-bottom:12px">Lexique de la Torah</h2><input type="search" id="q" placeholder="Hébreu ou français" aria-label="Chercher un mot en hébreu ou en français" value="${esc(F.q)}"><div class="scr">${[['all','Tous'],['par',PAR[par][0]],['new','À découvrir'],['on','En cours'],['ok','Acquis'],['name','Noms propres']].map(([k,l])=>`<button class="chip" data-f="${k}" aria-pressed="${F.f===k}">${l}</button>`).join('')}</div><div id="res"></div></div>`;lexList()}
main.addEventListener('input',e=>{if(e.target.id==='q'){F.q=e.target.value;F.n=60;lexList()}});
main.addEventListener('change',async e=>{if(e.target.id==='pick'){await setPar(+e.target.value);render();main.scrollTop=0}});

/* ---------- clés ---------- */
const K=(t,a)=>`<section><h2>${t[0]}</h2><p class="soft" style="margin:6px 0 4px">${t[1]}</p>${a.map(([h,l,x])=>`<div class="k"><span class="he">${h}</span><p><b>${l}</b><br><span class="soft">${x}</span></p></div>`).join('')}</section>`,H=s=>`<span class="he">${s}</span>`;
function keys(){main.innerHTML=`<div class="wrap">`+
K(['Les petites lettres collées devant','Plus d’un mot de la Torah sur trois commence par l’une d’elles. Retire-les, et le mot connu apparaît.'],[['וְ','et','Le plus fréquent : 13 768 fois. '+H('וְהָאָרֶץ')+' et la terre'],['הַ','le, la, les','7 450 fois. '+H('הַמֶּלֶךְ')+' le roi'],['לְ','à, pour','4 419 fois. '+H('לְאַבְרָהָם')+' à Avraham'],['בְּ','dans, en, avec','3 520 fois. '+H('בְּרֵאשִׁית')+' au commencement'],['מִ','de, depuis','1 599 fois. '+H('מִמִּצְרַיִם')+' d’Égypte'],['כְּ','comme','568 fois. '+H('כַּחוֹל')+' comme le sable'],['הֲ','est-ce que ?','95 fois. '+H('הֲשֹׁמֵר אָחִי אָנֹכִי')+' suis-je le gardien de mon frère ?']])+
K(['Le vav qui inverse le temps','C’est la clé des récits : devant un verbe, le vav fait souvent basculer le temps.'],[['וַיֹּאמֶר','et il dit','Sans vav, '+H('יֹאמַר')+' veut dire « il dira ». Avec '+H('וַ')+', on passe au passé.'],['וְאָהַבְתָּ','et tu aimeras','Sans vav, '+H('אָהַבְתָּ')+' veut dire « tu as aimé ». Avec '+H('וְ')+', on passe au futur.']])+
K(['Les terminaisons : à qui ?','Exemple avec le mot '+H('אָב')+', père, ou '+H('יָד')+', main.'],[['־ִי','mon, ma','<span class="he">אָבִי</span> mon père'],['־ְךָ','ton, ta','<span class="he">יָדְךָ</span> ta main'],['־וֹ','son, sa (à lui)','<span class="he">יָדוֹ</span> sa main'],['־ָהּ','son, sa (à elle)','<span class="he">יָדָהּ</span> sa main'],['־ֵנוּ','notre','<span class="he">אָבִינוּ</span> notre père'],['־כֶם','votre','<span class="he">אֲבִיכֶם</span> votre père'],['־ָם','leur','<span class="he">יָדָם</span> leur main'],['־ָה','vers','Sans accent sur la fin : <span class="he">מִצְרַיְמָה</span> vers l’Égypte']])+
K(['Qui fait l’action ?','Au passé, la marque est à la fin ; au futur, elle est au début. Exemple : garder, '+H('שָׁמַר')+'.'],[['שָׁמַרְתִּי','j’ai gardé','futur : '+H('אֶשְׁמֹר')+' je garderai'],['שָׁמַרְתָּ','tu as gardé','futur : '+H('תִּשְׁמֹר')+' tu garderas'],['שָׁמַר','il a gardé','futur : '+H('יִשְׁמֹר')+' il gardera'],['שָׁמְרָה','elle a gardé','futur : '+H('תִּשְׁמֹר')+' elle gardera'],['שָׁמַרְנוּ','nous avons gardé','futur : '+H('נִשְׁמֹר')+' nous garderons'],['שְׁמַרְתֶּם','vous avez gardé','futur : '+H('תִּשְׁמְרוּ')+' vous garderez'],['שָׁמְרוּ','ils ont gardé','futur : '+H('יִשְׁמְרוּ')+' ils garderont']])+
K(['Une racine, plusieurs formes de verbe','La même racine change de sens selon son moule, le binyan.'],[['אָכַל','paal : manger','L’action simple.'],['נֶאֱכַל','nifal : être mangé','Souvent le passif, repérable au noun.'],['דִּבֶּר','piel : parler','La lettre du milieu porte un point.'],['הֶאֱכִיל','hifil : faire manger','Un hé devant, et souvent « faire faire ».'],['הִתְהַלֵּךְ','hitpael : aller et venir','Souvent une action sur soi-même.']])+
K(['Deux noms collés : « … de »','Le premier nom se raccourcit, et « de » n’est jamais écrit.'],[['בֵּית','la maison de','<span class="he">בַּיִת</span> devient <span class="he">בֵּית יַעֲקֹב</span> la maison de Yaakov'],['בְּנֵי','les fils de','<span class="he">בָּנִים</span> devient <span class="he">בְּנֵי יִשְׂרָאֵל</span> les fils d’Israël'],['דְּבַר','la parole de','<span class="he">דָּבָר</span> devient <span class="he">דְּבַר מֹשֶׁה</span> la parole de Moché']])+'</div>'}

/* ---------- navigation ---------- */
const V={home,read,learn,lex,keys,level};
function render(){V[view]();document.querySelectorAll('#nav button').forEach(b=>{const on=b.dataset.v===(view==='read'||view==='level'?'home':view);on?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')})}
function go(v){view=v;render();main.scrollTop=0;ls.set('ui',{view:v==='level'?'home':v,par,ali,wk:thisWeek().p[0]})}
async function setPar(p){await book(PAR[p][2]);par=p;ali=0;S=null;ls.set('ui',{view,par,ali,wk:thisWeek().p[0]})}
const opt=()=>ls.set('opt',O);
const keep=f=>{const y=main.scrollTop;f();render();main.scrollTop=y};
document.addEventListener('click',async e=>{if(e.target===dlg)return dlg.close();const b=e.target.closest('button');if(!b||!LEX)return;const d=b.dataset;
  if('close'in d)return dlg.close();
  if(d.say)return say(d.t,+d.say);
  if(d.set){const n=+d.set,i=+d.i;n===9?put(i,9,0):put(i,0,today());dlg.close();if(S&&view==='learn')return;const y=main.scrollTop;view==='lex'?lexList():render();main.scrollTop=y;return}
  if(d.lem)return card(+d.lem);
  if(d.v)return go(d.v);
  if(d.ali){ali=+d.ali;return go('read')}
  if(d.w){const[n,j]=d.w.split(',').map(Number),v=main._vs[n];b.classList.add('on');return card(v[3][j],v[2].split(' ')[j],v[4][j],[PAR[par][2],v[0],v[1]])}
  if(d.aide)return keep(()=>{O.aide=d.aide;opt()});
  if(d.opt)return keep(()=>{O[d.opt]=!O[d.opt];if(d.opt==='taam'&&O.taam)O.voy=true;opt()});
  if(d.fs)return keep(()=>{O.fs=Math.min(46,Math.max(20,O.fs+ +d.fs));opt()});
  if(d.nb){O.nb=+d.nb;opt();return learn()}
  if(d.f){F.f=d.f;F.n=60;return lex()}
  if(d.lv){const i=+d.lv;LV.on.has(i)?LV.on.delete(i):LV.on.add(i);b.setAttribute('aria-pressed',LV.on.has(i));b.querySelector('small').textContent=LV.on.has(i)?LEX[i][2]:'';return}
  if(d.op)return answer(b);
  switch(d.act){
    case'level':{const pool=LEX.map((_,i)=>i).filter(i=>!isName(i)).sort((a,b)=>LEX[b][4]-LEX[a][4]).slice(0,480);LV={p:0,pool,on:new Set(pool.filter(acq))};return go('level')}
    case'lvnext':lvSave();LV.p++;return LV.p*24>=LV.pool.length?go('home'):level();
    case'lvend':lvSave();return go('home');
    case'week':await setPar(thisWeek().p[0]);return go('home');
    case'start':case'again':view='learn';if(d.act==='again')S=null;return start();
    case'next':S.p++;return step();
    case'show':{const s=S.q[S.p];$('#fb').innerHTML=`<p style="font-size:22px;font-weight:700;text-align:center">${esc(LEX[s.i][2])}</p>${s.raw?partsHtml(s.raw,s.mi,s.i):''}<div class="two"><button class="alt" data-act="no">À revoir</button><button class="go" data-act="yes">Je savais</button></div>`;return}
    case'yes':grade(true);S.p++;return step();
    case'no':grade(false);S.p++;return step();
    case'skip':{const i=S.q[S.p].i;put(i,9,0);S.skip.add(i);S.q=S.q.filter((s,k)=>k<S.p||s.i!==i);return step()}
    case'quit':S=null;return go('home');
    case'more':F.n+=60;return lexList();
    case'copy':{const t=JSON.stringify(P);try{await navigator.clipboard.writeText(t);$('#mv').innerHTML='<p style="margin-top:8px">Progression copiée. Sur l’autre appareil, touche « Reprendre une progression » et colle.</p>'}catch{$('#mv').innerHTML='<p style="margin:8px 0">Sélectionne tout ce texte et copie-le :</p><textarea id="mt" readonly rows="4" style="width:100%;font-size:16px"></textarea>';$('#mt').value=t;$('#mt').select()}return}
    case'paste':$('#mv').innerHTML='<label for="mt" style="display:block;margin:8px 0">Colle ici la progression copiée. Elle s’ajoute à celle de cet appareil.</label><textarea id="mt" rows="4" style="width:100%;font-size:16px"></textarea><p><button class="go" data-act="paste2">Ajouter</button> <span id="me"></span></p>';$('#mt').focus();return;
    case'paste2':try{const q=JSON.parse($('#mt').value.trim()),w={};if(!q||typeof q.w!=='object')throw 0;const ok=new Set(LEX.map(L=>L[0]));for(const k in q.w){const a=q.w[k];if(ok.has(k)&&Array.isArray(a)&&a.length===3&&a.every(Number.isFinite))w[k]=a}
      if(!Object.keys(w).length)throw 0;merge({r:0,w});save();render();$('#mv').innerHTML='<p style="margin-top:8px">Progression ajoutée.</p>'}catch{$('#me').textContent='Ce texte n’est pas une progression valide. Recopie-le en entier.'}return;
    case'reset':$('#rz').innerHTML='<b>Tout effacer, sans retour possible ?</b> <span class="row" style="margin-top:8px"><button class="go" style="background:light-dark(#c0271c,#a3261c)" data-act="reset2">Effacer</button><button class="alt" data-v="home">Annuler</button></span>';return;
    case'reset2':P={r:Date.now(),w:{}};save();return go('home')}});

(async()=>{try{
  const J=f=>fetch(f).then(r=>r.json());const[a,b,c]=await Promise.all([J('lexique.json'),J('morph.json'),J('parachiot.json')]);LEX=a;MOR=b;PAR=c.par;CAL=c.cal;
  LEX.forEach((L,i)=>{if(L[5]!=='n'){TOT+=L[4];if(L[3])(FAM[L[3]]??=[]).push(i)}});for(const k in FAM)FAM[k].sort((x,y)=>LEX[y][4]-LEX[x][4]);
  const u=ls.get('ui',{}),w=thisWeek().p[0];const same=u.wk===w&&PAR[u.par];par=same?u.par:w;
  await book(PAR[par][2]);ali=same?u.ali||0:0;view=same&&V[u.view]&&u.view!=='level'?u.view:'home';render();connect();
 }catch(e){main.innerHTML='<div class="wrap"><h2>Le texte n’a pas pu être chargé</h2><p style="margin:8px 0 16px">Vérifie ta connexion, puis ferme et rouvre la page.</p></div>';console.error(e)}})();
}
