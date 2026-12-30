// Les mots de la paracha — tout le code de l'appli.
// Données : lexique.json [clé, hébreu, sens, racine, nb, 'n' si nom propre, formes[[forme, morph, nb]], versets[[livre,ch,v]]]
//           gen…deut.json [ch, v, texte (préfixes/suffixes séparés par « / »), index lexique, index morph, פ ou ס]
{
const $=s=>document.querySelector(s),main=$('#main'),dlg=$('#dlg');
// Complétés au chargement par les livres des Nevim et des Ketouvim (parachiot.json, « nk »).
const BK=['gen','exod','lev','num','deut'],BF=['Genèse','Exode','Lévitique','Nombres','Deutéronome'],SEF=['Genesis','Exodus','Leviticus','Numbers','Deuteronomy'];
let LEX,MOR,PAR,CAL,T={},IX={},FAM={},TOT=0;
const ls={get(k,d){try{return JSON.parse(localStorage.getItem('mdp-'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('mdp-'+k,JSON.stringify(v))}catch{}}};
let P=ls.get('prog',{r:0,w:{}});               // w : clé → [boîte, jour de révision, horodatage]
let O=Object.assign({aide:'new',voy:true,taam:false,fs:28,nb:8,qd:'mix',qs:'all',qn:20},ls.get('opt',{}));
let par,ali=0,view='home',S=null,cloud='local';
const today=()=>{const d=new Date();return Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)};
const IV=[0,1,3,7,16,35,90];                   // jours avant la révision suivante, par boîte
const box=i=>(P.w[LEX[i][0]]||[-1])[0],isNm=i=>LEX[i][5]==='n',isName=i=>LEX[i][5]!=='' /* noms propres et mots absents de la Torah : hors apprentissage */,acq=i=>box(i)>=2;
const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt()+';');
const pl=(n,s,p)=>n.toLocaleString('fr-FR')+' '+(n>1?p||s+'s':s);

/* ---------- enregistrement ---------- */
let doc=null,timer=0,busy=false,again=false;
const put=(i,b,d)=>{P.w[LEX[i][0]]=[b,d,Date.now()];save()};
const drop=i=>{P.w[LEX[i][0]]=[-1,0,Date.now()];save()};
function save(){ls.set('prog',P);clearTimeout(timer);timer=setTimeout(push,1500)}
function merge(q){if(!q)return;const r=Math.max(P.r||0,q.r||0),w={};
  for(const s of[P.w,q.w||{}])for(const k in s)if(s[k][2]>r&&(!w[k]||s[k][2]>w[k][2]))w[k]=s[k];
  const g={};for(const s of[P.g||{},q.g||{}])for(const k in s)if(s[k][1]>r&&(!g[k]||s[k][0]>g[k][0]))g[k]=s[k];
  const z=[...new Map([...(P.z||[]),...(q.z||[])].filter(x=>x[0]>r).map(x=>[x[0],x])).values()].sort((a,b)=>a[0]-b[0]).slice(-60);
  P={r,w,g,z};ls.set('prog',P)}
async function push(){if(!doc)return;if(busy){again=true;return}busy=true;
  try{const s=await doc.get();const old=s.exists?s.data().j:'';if(old)merge(JSON.parse(old));
    if(!s.metadata?.fromCache){const j=JSON.stringify(P);if(j!==old)await doc.set({j});cloud='cloud'}}catch{cloud='local'}
  busy=false;if(again){again=false;push()}}
async function connect(){window.claude?.use?.('sample').then(s=>{ask=s}).catch(()=>{});try{const db=await window.claude?.use?.('db'),u=await window.claude?.use?.('user');const id=await u?.id();if(!db||!id)return;
  doc=db.doc('data/users/'+id+'/progress');await push();if(view==='home'&&!dlg.open)render()}catch{}}
addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(timer);push()}});

/* ---------- textes ---------- */
// Livres 0 à 4 : Torah ; puis 21 Nevim et 13 Ketouvim, chargés à la demande avec leurs mots (lexique2.json, ajouté à la suite de LEX).
const SEC=[['Torah',0,5],['Nevim',5,26],['Ketouvim',26,39]],NCH=[];let nk2=null;
const getJ=async f=>{const r=await fetch(f);if(!r.ok)throw Error(f);return r.json()};
const needNk=()=>nk2??=getJ('lexique2.json').then(a=>{for(const x of a)LEX.push(x)}).catch(e=>{nk2=null;throw e});
const book=async b=>{if(b>4)await needNk();return T[b]||(T[b]=await getJ(BK[b]+'.json'))};
const secN=i=>[LEX[i][4],...LEX[i][8]],allN=i=>secN(i).reduce((a,b)=>a+b,0);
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
const BI={A:'araméen',q:'paal',N:'nifal (souvent passif)',p:'piel (souvent intensif)',P:'poual (passif du piel)',h:'hifil (souvent « faire faire »)',H:'houfal (passif du hifil)',t:'hitpael (souvent réfléchi)',v:'hichtafel (réfléchi)'};
const TE={p:'passé',q:'vav + passé, à lire au futur',i:'futur',w:'vav + futur, à lire au passé (récit)',h:'volonté : « que je… »',j:'souhait : « qu’il… »',v:'impératif',r:'participe : en train de…',s:'participe passif : … (fait)',a:'infinitif d’insistance',c:'infinitif'};
const GE={m:'masculin',f:'féminin',b:'masc. ou fém.',c:'commun'},NB={s:'singulier',p:'pluriel',d:'duel (paire)'};
const mainIx=ms=>{let k=ms.length-1;while(k>0&&ms[k][0]==='S')k--;return k};
function gram(m){const t=m[0],u=m[1];
  if(t==='V'){const f=m[2],pg='pqiwhjv'.includes(f)?PE[m.slice(3,6)]:'';return'Verbe, '+(BI[u]||'forme rare')+' · '+(TE[f]||'')+(pg?' · '+pg:'rs'.includes(f)?' · '+[GE[m[3]],NB[m[4]]].filter(Boolean).join(' '):'')}
  if(t==='N'){if(u==='p')return'Nom propre';if(u==='g')return'Nom de peuple ou de famille';return'Nom '+[GE[m[2]],NB[m[3]]].filter(Boolean).join(' ')+(m[4]==='c'?' · état construit : « … de »':'')}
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
  if(LEX[i][5]==='x'&&!m.s)t='…';if(LEX[i][0]==='834 d')p.pop();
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
function card(i,raw,mi,ref){const L=LEX[i],n=isName(i),here=view!=='chap'&&T[PAR[par][2]]?counts(verses(par)).get(i)||0:0;
  const fam=(FAM[L[3]]||[]).filter(j=>j!==i).slice(0,8);
  dlg.innerHTML=`<div class="sh"><button class="x" data-close aria-label="Fermer">×</button>
  <div class="he big">${raw?colored(raw,mi,i):L[1]}</div>
  ${raw?partsHtml(raw,mi,i):`<p style="text-align:center;font-size:20px;font-weight:600;margin-bottom:12px">${esc(L[2])}</p>`}
  ${ref&&ref[3]!=null?'<div id="vt" class="vt"><p class="soft">Chargement des traductions…</p></div>':''}${raw?rulesHtml(mi):''}${raw?`<p>Forme du dictionnaire : <span class="he" style="font-size:22px">${L[1]}</span></p>`:''}
  <p class="soft">${[L[4]&&`${pl(L[4],'fois','fois')} dans la Torah${here?` (${here} dans ${PAR[par][0]})`:''}`,L[8][0]&&`${pl(L[8][0],'fois','fois')} dans les Nevim`,L[8][1]&&`${pl(L[8][1],'fois','fois')} dans les Ketouvim`].filter(Boolean).join(', ')}.${n?'':' '+stat(i)+'.'}</p>
  <div class="row" style="margin-top:10px">${occBtn(i,raw)}</div>
  <div class="row" style="margin:14px 0">${sayBtn(raw||L[1],i)}${n?'':acq(i)?`<button class="alt" data-set="0" data-i="${i}">À réapprendre</button>`:`<button class="go" data-set="9" data-i="${i}">Je le connais</button>${box(i)<0?`<button class="alt" data-set="0" data-i="${i}">À apprendre</button>`:''}`}</div>
  ${fam.length?`<h3>Même racine <span class="he">${[...L[3]].join('־')}</span></h3><div class="fam">${fam.map(j=>`<button data-lem="${j}"><span class="he">${LEX[j][1]}</span><small>${esc(short(LEX[j][2])||LEX[j][2])}</small></button>`).join('')}</div>`:''}
  ${L[6].length>1?`<h3 style="margin-top:18px">Formes les plus fréquentes</h3><div class="fam">${L[6].map(f=>`<span class="he" style="font-size:22px">${f[0].replace(/[\/־]/g,'')}<small style="font-family:'Instrument Sans',sans-serif"> ${f[2]}</small></span>`).join('')}</div>`:''}
  <p class="small" style="margin-top:14px">${ref?`<a style="color:var(--link)" href="https://www.sefaria.org/${SEF[ref[0]]}.${ref[1]}.${ref[2]}" target="_blank" rel="noopener">Vérifier ce verset sur Sefaria</a>`:''}</p></div>`;
  if(!dlg.open)dlg.showModal();dlg.scrollTop=0;if(ref&&ref[3]!=null)sense(ref[0],ref[1],ref[2],ref[3],i);else vq++}
dlg.addEventListener('close',()=>{document.querySelector('.w.on')?.classList.remove('on')});

/* ---------- le verset traduit et Rachi ---------- */
// tr-LIVRE.json : [ch, v, Rabbinat, Cahen] ; rachi-LIVRE.json : [ch, v, [[mots commentés, texte hébreu, français], …]]
const TR=[],RA=[];let ask=null,vq=0;
const side=async(A,b,p)=>A[b]||(A[b]=new Map((await getJ(p+BK[b]+'.json')).map(x=>[x[0]+':'+x[1],x])));
const IRR={dire:'dis dit dites disait disant dirent dira diras diront dirai',faire:'fais fait faits faite fit firent fera feras feront ferai faisait faisant',venir:'viens vient vint vinrent venu venus venue viendra viendront venait',entrer:'',aller:'va vais vas alla allait allaient allerent ira iras iront irai allez allons',voir:'vois voit vit virent vu vue verra verras verront voyant voyait voyez',prendre:'prends prend prit prirent pris prise prendra prenez prenait prenant',mettre:'mets met mit mirent mis mise mettra',savoir:'sais sait sut savait su saura sache',connaitre:'connais connait connu connut connaissait',mourir:'meurs meurt mourut moururent mort mourra mourir',entendre:'entends entend entendit entendu entendra',envoyer:'envoie envoies enverrai enverra',etre:'',sortir:'sors sort sortit sortirent sorti sortis',craindre:'crains craint craignit craignirent craignait craignaient',tenir:'tient tint',ecrire:'ecrit ecrivit',descendre:'descendit descendu descends',naitre:'naquit ne',batir:'batit batirent bati',mordre:'',vivre:'vit vecut vecurent vivra vivront vivre',servir:'sert servit servirent servira',battre:'battu battit battus bat'};
function hl(t,g){const S=new Set,V=[];norm(g.replace(/\([^)]*\)/g,'')).split(/[^a-z]+/).forEach(w=>{if(w.length<3||STOP.has(w))return;S.add(stem(w));(IRR[w]||'').split(' ').forEach(x=>x&&S.add(stem(x)));if(/[^aeiouy].*er$/.test(w)&&w.length>4)V.push(w.slice(0,-2))});
  const ok=w=>{const n=norm(w);return S.has(stem(n))||V.some(r=>n.startsWith(r)&&/^(e|es|ent|ez|ons|ai|as|a|ait|ais|aient|ions|iez|ames|at|erent|ant|er|era|eras|erai|eront|erez|erons|ees?)$/.test(n.slice(r.length)))};
  return t.split(/([^\p{L}]+)/u).map(w=>/\p{L}/u.test(w)&&ok(w)?`<mark>${esc(w)}</mark>`:esc(w)).join('')}
// Positions, dans le verset, des mots que Rachi commente
function dhPos(dh,v){const k=s=>{const n=nrm(s);return n?skel(n):''},q=dh.split(/[\s־]+/).map(k).filter(x=>x&&x!=='גו'),w=v[2].split(' ').map(k);let best=[];
  for(let a=0;a<w.length&&q.length;a++){let n=0;while(n<q.length&&w[a+n]===q[n])n++;if(n>best.length)best=Array.from({length:n},(_,x)=>a+x)}return best}
const rCache=ls.get('rfr',{}),rKey=(b,c,v,n)=>[b,c,v,n].join(':');
const rashiHtml=(x,b,c,v,n)=>{const f=x[2]||rCache[rKey(b,c,v,n)];return`<div class="ra"><p class="he ht"><b>${esc(x[0])}</b> ${esc(x[1])}</p>${f?`<p class="fr">${esc(f)}</p>`:ask?`<button class="alt small" data-rf="${b},${c},${v},${n}">Mettre en français avec Claude</button>`:''}</div>`};
// ‘Hovot HaLevavot (Ba’hya ibn Pakouda) — hovot.json : [porte, chapitre, paragraphe, [[livre, ch, v]…], français, hébreu]
const PORTE=['Introduction','Porte de l’unité de Dieu','Porte de l’examen de la création','Porte du service de Dieu','Porte de la confiance','Porte de l’action pour Dieu seul','Porte de l’humilité','Porte du retour (techouva)','Porte de l’examen de conscience','Porte de la sobriété','Porte de l’amour de Dieu'];
const PSEF=['Introduction_of_the_Author','First_Treatise_on_Unity','Second_Treatise_on_Examination','Third_Treatise_on_Service_of_God','Fourth_Treatise_on_Trust','Fifth_Treatise_on_Devotion','Sixth_Treatise_on_Submission','Seventh_Treatise_on_Repentance','Eighth_Treatise_on_Examining_the_Soul','Ninth_Treatise_on_Abstinence','Tenth_Treatise_on_Devotion_to_God'];
// hovot.json : passages qui citent la Torah ; hovot2.json : ceux qui ne citent que les Nevim et les Ketouvim, chargés à la demande
let HV=null,hvP=null,hvP2=null;
const hvAdd=a=>{HV??=new Map;for(const x of a)for(const k of new Set(x[3].map(v=>v.join(':'))))HV.has(k)?HV.get(k).push(x):HV.set(k,[x])};
const needHv=()=>hvP??=getJ('hovot.json').then(hvAdd).catch(e=>{hvP=null;throw e});
const needHv2=()=>hvP2??=Promise.all([needHv(),getJ('hovot2.json')]).then(r=>hvAdd(r[1])).catch(e=>{hvP2=null;throw e});
const hvHtml=x=>`<div class="ra"><p class="soft small">${PORTE[x[0]]}${x[0]?x[1]?', chapitre '+x[1]:', introduction':''}</p><p class="he ht">${esc(x[5])}</p><p class="fr"><b>En français, l’essentiel.</b> ${esc(x[4])}</p><p class="small"><a style="color:var(--link)" href="https://www.sefaria.org/Duties_of_the_Heart%2C_${PSEF[x[0]]}${x[0]&&!x[1]?'%2C_Introduction':''}.${x[1]?x[1]+'.':''}${x[2]}" target="_blank" rel="noopener">Lire sur Sefaria</a></p></div>`;
function hvSection(b,c,v,open){const a=HV?.get([b,c,v].join(':'));if(!a)return'';const h='‘Hovot HaLevavot sur ce verset',n=a.length>1?` (${a.length})`:'';return open?`<h3 style="margin-top:18px">${h}${n}</h3>${a.map(hvHtml).join('')}`:`<details style="margin-top:8px"><summary>${h}${n}</summary>${a.map(hvHtml).join('')}</details>`}
// Versets de la paracha cités par Ba’hya, pour l'accueil
function hvHome(){if(!HV)return'';const b=PAR[par][2],a=verses(par).filter(v=>HV.has([b,v[0],v[1]].join(':')));return a.length?`<section><h2>‘Hovot HaLevavot</h2><p class="soft" style="margin:6px 0 10px">${a.length>1?`${a.length} versets de ${PAR[par][0]} sont cités`:`Un verset de ${PAR[par][0]} est cité`} par Ba’hya ibn Pakouda.</p><div class="row">${a.map(v=>`<button class="chip" data-hv="${b},${v[0]},${v[1]}">${v[0]}:${v[1]}</button>`).join('')}</div></section>`:''}
// Même chose sous le titre d'un chapitre des Nevim ou des Ketouvim
function hvChap(b,c){const cs=new Map;for(const v of T[b])if(HV.has([b,v[0],v[1]].join(':')))cs.set(v[0],[...cs.get(v[0])||[],v[1]]);
  const m=cs.get(c)||[],w=b===26?'psaume':'chapitre',o=[...cs.keys()].filter(x=>x!==c),box=(t,h)=>`<details class="hvc"><summary>${t}</summary>${h}</details>`,
    list=o.length?`<p class="soft small" style="margin:12px 0 8px">${m.length?'Autres '+w+'s cités':cap(w)+'s cités'}${b===26?'':' dans ce livre'}</p><div class="row">${o.map(x=>`<button class="chip" data-hc="${b},${x}">${x}</button>`).join('')}</div>`:'';
  if(!cs.size)return`<p class="soft small" style="margin-bottom:14px">‘Hovot HaLevavot ne cite pas ce livre.</p>`;
  return m.length?box(`‘Hovot HaLevavot : ${m.length>1?m.length+' versets cités':'un verset cité'}`,`<div class="row" style="margin-top:10px">${m.map(v=>`<button class="chip" data-hv="${b},${c},${v}">${c}:${v}</button>`).join('')}</div>${list}`):box(`‘Hovot HaLevavot ne cite pas ce ${w}. Voir ${o.length>1?`les ${o.length} ${w}s cités`:`le seul ${w} cité`}`,list)}
const cap=s=>s[0].toUpperCase()+s.slice(1);
// Remplit la zone « Dans ce verset » ; j = position du mot, ou null pour tout le verset
async function sense(b,c,v,j,i){const me=++vq,box=()=>me===vq&&dlg.open?$('#vt'):null,k=c+':'+v,k2=b===3&&k==='25:19'?'26:1':k;let t,r;
  try{[t,r]=await Promise.all([side(TR,b,'tr-'),b<5?side(RA,b,'rachi-'):null]);await(b<5?needHv():needHv2()).catch(()=>{})}catch{const e=box();if(e)e.innerHTML='<p class="soft small">Traductions indisponibles sans connexion pour ce livre.</p>';return}
  await book(b);const e=box();if(!e)return;const V=T[b].find(x=>x[0]===c&&x[1]===v),q=t.get(k2),cs=r?.get(k2)?.[2]||[],g=i==null?'':LEX[i][2],mine=[],other=[];
  cs.forEach((x,n)=>(j!=null&&dhPos(x[0],V).includes(j)?mine:other).push(rashiHtml(x,b,c,v===19&&k2!==k?1:v,n)));const rk=k2.replace(':','.');
  e.innerHTML=`<h3>Dans ce verset</h3>${q?.[2]?`<p class="tr">${hl(q[2],g)}</p><p class="soft small">Bible du Rabbinat, 1899 · ${BF[b]} ${c}:${v}</p>`:''}${q?.[3]?`<p class="tr">${hl(q[3],g)}</p><p class="soft small">Samuel Cahen, 1831</p>`:''}
  ${b<5?j==null?cs.length?`<h3 style="margin-top:16px">Rachi</h3>${other.join('')}`:'<p class="soft" style="margin-top:14px">Rachi ne commente pas ce verset.</p>':`${mine.length?`<h3 style="margin-top:16px">Rachi sur ce mot</h3>${mine.join('')}`:`<p class="soft" style="margin-top:14px">Rachi ne commente pas ce mot${other.length?' en particulier':''}.</p>`}${other.length?`<details style="margin-top:8px"><summary>${other.length>1?`Les ${other.length} autres commentaires`:'L’autre commentaire'} de Rachi sur ce verset</summary>${other.join('')}</details>`:''}`:''}
  ${hvSection(b,c,v,j==null)}
  ${ask&&j!=null?`<p style="margin-top:12px"><button class="alt" data-ex2="${b},${c},${v},${j}">Expliquer ce mot ici avec Claude</button></p><div id="xp" role="status"></div>`:''}
  ${cs.length?`<p class="small" style="margin-top:12px"><a style="color:var(--link)" href="https://www.sefaria.org/Rashi_on_${SEF[b]}.${rk}" target="_blank" rel="noopener">Rachi sur Sefaria</a></p>`:''}`}
function verseCard(b,c,v){const V=T[b].find(x=>x[0]===c&&x[1]===v);dlg.innerHTML=`<div class="sh"><button class="x" data-close aria-label="Fermer">×</button><h3>${BF[b]} ${c}:${v}</h3><p class="he" style="font-size:25px;line-height:1.9;margin:10px 0 14px">${V[2].split(' ').map(shape).join(' ').replace(/־ /g,'־')}׃</p><div id="vt"><p class="soft">Chargement des traductions…</p></div></div>`;if(!dlg.open)dlg.showModal();dlg.scrollTop=0;sense(b,c,v,null,null)}
const senseBtn=(raw,mi,i,b,v,j)=>`<button class="alt" data-sn="${b},${v[0]},${v[1]},${j}">Sens dans le verset et Rachi</button>`;
async function claudeSay(btn,out,prompt,done){btn.disabled=true;out.textContent='Claude réfléchit…';try{const r=await ask([{role:'user',content:prompt}],{onText:({text})=>{out.textContent=text}});out.textContent=r.text;if(!r.truncated)done?.(r.text)}catch(e){out.textContent=e?.code==='rate_limited'?'Limite atteinte pour le moment. Réessaie plus tard.':'Claude n’a pas pu répondre. Réessaie plus tard.';btn.disabled=false}}
function rashiFr(btn){const[b,c,v,n]=btn.dataset.rf.split(',').map(Number),x=RA[b].get(c+':'+v)[2][n],p=document.createElement('p');btn.after(p);
  claudeSay(btn,p,`Traduis en français clair ce commentaire de Rachi sur ${BF[b]} ${c}:${v}, pour une personne qui apprend l’hébreu. Reste fidèle au sens, sans rien ajouter. Résume les longues démonstrations de grammaire. Réponds seulement par la traduction, en texte simple.\n\nMots commentés : ${x[0]}\nRachi : ${x[1]}\nTraduction du verset : ${TR[b].get(c+':'+v)?.[2]||''}`,t=>{rCache[rKey(b,c,v,n)]=t;ls.set('rfr',rCache);btn.remove()})}
function explain(btn){const[b,c,v,j]=btn.dataset.ex2.split(',').map(Number),V=T[b].find(x=>x[0]===c&&x[1]===v),k=c+':'+v,w=bare(V[2].split(' ')[j]),q=TR[b].get(k)||[],cs=RA[b]?.get(k)?.[2]||[];
  claudeSay(btn,$('#xp'),`Explique en français, en 3 phrases au plus, ce que veut dire le mot « ${w} » dans ce verset précis (${BF[b]} ${c}:${v}) : son sens dans le contexte, et la nuance par rapport à son sens courant « ${LEX[V[3][j]][2]} ». Appuie-toi sur Rachi s’il est donné ; si les commentateurs divergent ou si tu n’es pas sûr, dis-le. N’attribue rien à un commentateur qui n’est pas cité ici. Texte simple.\n\nVerset : ${V[2].split(' ').map(bare).join(' ')}\nRabbinat : ${q[2]||''}\nCahen : ${q[3]||''}\nRachi : ${cs.map(x=>x[0]+' : '+x[1]).join('\n')||'pas de commentaire fourni'}`)}

/* ---------- tous les passages d'un mot ---------- */
let C=null,BACK=null,HIT=null,CH=null;
const OCC={};
const occBtn=(i,raw)=>`<button class="alt" data-occ="${i}"${raw?` data-t="${esc(raw)}"`:''}>${allN(i)>1?`Voir les ${allN(i).toLocaleString('fr-FR')} passages`:'Voir son seul passage'}</button>`;
async function occAll(i,s){const[,a,z]=SEC[s],bs=[];for(let b=a;b<z;b++)bs.push(b);await Promise.all(bs.map(book));const key=i+'-'+s;if(OCC[key])return OCC[key];const r=[];
  for(const b of bs)for(const v of T[b]){if(!v[3].includes(i))continue;const js=[];v[3].forEach((x,j)=>x===i&&js.push(j));r.push({b,v,js})}return OCC[key]=r}
// Paracha et aliya qui contiennent un verset
function where(b,v){for(let p=0;p<PAR.length;p++){if(PAR[p][2]!==b)continue;const al=PAR[p][3];for(let a=0;a<7;a++)if(!before(v,al[a][0],al[a][1])&&!before([al[a][2],al[a][3]],v[0],v[1]))return[p,a]}return null}
function occOpen(i,raw){const n=secN(i);C={i,raw,s:n.findIndex(x=>x),b:-1,ex:false,n:30};return occLoad()}
async function occLoad(){const me=C,s=C.s;C.r=null;dlg.innerHTML=`<div class="sh"><button class="x" data-close aria-label="Fermer">×</button><p style="padding:30px 0" role="status">Recherche dans ${s?'les '+SEC[s][0]:'la Torah'}…</p></div>`;if(!dlg.open)dlg.showModal();dlg.scrollTop=0;
  try{const r=await occAll(me.i,s);if(C!==me||me.s!==s||!dlg.open)return;me.r=r;occList()}catch{if(C===me&&dlg.open)dlg.innerHTML=`<div class="sh"><button class="x" data-close aria-label="Fermer">×</button><p style="padding:30px 0 14px">Ces livres n’ont pas pu être chargés. Vérifie ta connexion.</p><button class="go" data-cs="${s}">Réessayer</button></div>`}}
function snippet(v,js){const w=v[2].split(' '),a=Math.max(0,js[0]-4),z=Math.min(w.length,js[0]+6);
  return(a?'… ':'')+w.slice(a,z).map((x,k)=>{const t=shape(x),m=t.endsWith('־'),c=m?t.slice(0,-1):t;return(js.includes(k+a)?`<mark>${c}</mark>`:c)+(m?'־':' ')}).join('').trim()+(z<w.length?' …':'׃')}
function occList(keepTop){const{i,raw,r}=C,L=LEX[i],f=raw&&bare(raw),top=keepTop?dlg.scrollTop:0;
  const base=C.ex?r.map(o=>({...o,js:o.js.filter(j=>bare(o.v[2].split(' ')[j])===f)})).filter(o=>o.js.length):r,nb=BK.map((_,b)=>base.filter(o=>o.b===b).reduce((n,o)=>n+o.js.length,0));
  if(C.b>=0&&!nb[C.b])C.b=-1;const list=C.b<0?base:base.filter(o=>o.b===C.b),tot=C.b<0?nb.reduce((a,b)=>a+b,0):nb[C.b];C.list=list;let last=null;
  dlg.innerHTML=`<div class="sh"><button class="x" data-close aria-label="Fermer">×</button><button class="chip" data-lem="${i}"${raw?` data-t="${esc(raw)}"`:''}>‹ Fiche du mot</button>
  <div class="he" style="font-size:40px;font-weight:600;line-height:1.6;text-align:right;margin-top:6px">${L[1]}</div><p><b>${esc(L[2])}</b></p><p class="soft">${pl(tot,'fois','fois')} dans ${C.b>=0?BF[C.b]:C.s?'les '+SEC[C.s][0]:'la Torah'}, sur ${pl(list.length,'verset')}.</p>
  ${raw&&bare(L[1])!==f||C.ex?`<div class="row" style="margin-top:12px"><button class="chip" data-cx="0" aria-pressed="${!C.ex}">Toutes les formes</button><button class="chip" data-cx="1" aria-pressed="${C.ex}">Seulement <span class="he" style="font-size:20px">${f}</span></button></div>`:''}
  <div class="row" style="margin-top:12px">${SEC.map(([t],s)=>secN(i)[s]?`<button class="chip" data-cs="${s}" aria-pressed="${C.s===s}">${t}${C.ex?'':' '+secN(i)[s].toLocaleString('fr-FR')}</button>`:'').join('')}</div>
  ${nb.filter(Boolean).length>1?`<div class="scr"><button class="chip" data-cb="-1" aria-pressed="${C.b<0}">Tous les livres</button>${BF.map((t,b)=>nb[b]?`<button class="chip" data-cb="${b}" aria-pressed="${C.b===b}">${t} ${nb[b]}</button>`:'').join('')}</div>`:''}
  ${tot?'':'<p style="margin-top:16px">Cette forme exacte n’y apparaît pas.</p>'}
  ${list.slice(0,C.n).map((o,k)=>{const w=where(o.b,o.v),p=w?w[0]:'b'+o.b,h=p!==last?`<h3 class="oh">${w?`${PAR[p][0]} <span class="soft small">${BF[o.b]}</span>`:BF[o.b]}</h3>`:'';last=p;
    return`${h}<button class="oc" data-ref="${k}"><span class="num">${o.v[0]}:${o.v[1]}</span><span class="he">${snippet(o.v,o.js)}</span></button>`}).join('')}
  ${list.length>C.n?`<p style="margin-top:16px"><button class="alt" data-act="cmore">Afficher la suite (${(list.length-C.n).toLocaleString('fr-FR')} versets)</button></p>`:''}</div>`;dlg.scrollTop=top}
// Ouvre le verset dans la lecture. L'écran quitté est gardé tel quel, séance ou quiz compris.
function jump(o){const w=where(o.b,o.v);BACK??={b:main._b,ch:CH,view,par,ali,top:main.scrollTop,vs:main._vs,ex:main._ex,nodes:[...main.childNodes]};
  if(dlg.open)dlg.close();if(w){[par,ali]=w;view='read'}else{CH=[o.b,o.v[0]];view='chap'}HIT={c:o.v[0],v:o.v[1],i:o.js0?-1:C.i,js:o.js0};render();main.querySelector('.hit')?.scrollIntoView({block:'center'})}
function goBack(){const b=BACK;BACK=HIT=null;({view,par,ali}=b);main.replaceChildren(...b.nodes);main._vs=b.vs;main._ex=b.ex;main._b=b.b;CH=b.ch;nav();main.scrollTop=b.top}

/* ---------- accueil ---------- */
const nkSel=()=>O.nk||[5,1],chOpts=(b,c)=>Array.from({length:NCH[b]},(_,k)=>`<option ${k+1===c?'selected':''}>${k+1}</option>`).join('');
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
  ${quizDue()?`<section><h2>Quiz de la semaine</h2><p class="soft" style="margin:6px 0 12px">${lastQ()?'Une semaine est passée : vérifie':'Vérifie'} que tes mots sont toujours là.</p><button class="go" data-act="qweek">Lancer le quiz (${O.qn} questions au plus)</button></section>`:''}
  <section><h2>Lire la paracha</h2>${PAR[par][3].map((a,j)=>{const q=pct(verses(par,j));return`<button class="ali" data-ali="${j}"><span><b>${j+1}${j?'ᵉ':'ʳᵉ'} aliya</b><span class="soft small">${a[0]}:${a[1]} à ${a[2]}:${a[3]}</span></span><span class="bar"><i style="width:${q*100}%"></i></span><em>${p100(q)}</em></button>`}).join('')}</section>
  ${hvHome()}
  ${(l=>l?`<section><h2 style="margin-bottom:4px">Grammaire</h2>${lesBtn(l)}</section>`:'')(LES.find(l=>!done(l.id)))}
  <section><label for="pick"><h3 style="margin-bottom:8px">Changer de paracha</h3></label><div class="row"><select id="pick">${BF.slice(0,5).map((b,k)=>`<optgroup label="${b}">${PAR.map((p,j)=>p[2]===k?`<option value="${j}" ${j===par?'selected':''}>${p[0]}${w.p.includes(j)?' (cette semaine)':''}</option>`:'').join('')}</optgroup>`).join('')}</select>${cur?'':'<button class="alt" data-act="week">Cette semaine</button>'}</div></section>
  <section><h2>Nevim et Ketouvim</h2><p class="soft" style="margin:6px 0 10px">Pour lire un chapitre, avec la même aide sous les mots.</p><div class="row"><select id="nkb" aria-label="Livre">${[1,2].map(s=>`<optgroup label="${SEC[s][0]}">${BF.map((t,b)=>b>=SEC[s][1]&&b<SEC[s][2]?`<option value="${b}" ${b===nkSel()[0]?'selected':''}>${t}</option>`:'').join('')}</optgroup>`).join('')}</select><select id="nkc" aria-label="Chapitre">${chOpts(...nkSel())}</select><button class="alt" data-act="nkgo">Lire</button></div></section>
  <section><h2>Dans toute la Torah</h2><p style="margin:6px 0 10px"><b>${p100(tk/TOT)}</b> du texte compris, avec ${pl(ac,'mot acquis','mots acquis')} sur ${LEX.filter(L=>!L[5]).length.toLocaleString('fr-FR')}.</p><div class="bar"><i style="width:${tk/TOT*100}%"></i></div>
  <p class="soft small" style="margin-top:14px">${cloud==='cloud'?'Progression enregistrée sur ton compte, retrouvée sur tes autres appareils.':'Progression enregistrée sur cet appareil.'} Calendrier de la diaspora. Les pourcentages ne comptent pas les noms propres.</p>
  <p class="row" style="margin-top:10px"><button class="alt" data-act="copy">Copier ma progression</button><button class="alt" data-act="paste">Reprendre une progression</button></p><div id="mv" role="status"></div>
  ${seen||Object.keys(P.g||{}).length?'<p id="rz"><button class="small" style="color:var(--red)" data-act="reset">Effacer ma progression</button></p>':''}
  <p class="soft small" style="margin-top:8px">Texte : codex de Leningrad ; analyse des mots : Open Scriptures Hebrew Bible (CC BY 4.0). Traductions des versets : Bible du Rabbinat (1899) et Samuel Cahen (1831), via Sefaria. Rachi : édition Rosenbaum et Silbermann et « On Your Way », via Sefaria. ‘Hovot HaLevavot : édition de Varsovie (1875), via Sefaria. Sens des mots et résumés français de Rachi et de ‘Hovot HaLevavot rédigés par Claude, à vérifier en cas de doute.</p></section></div>`}

/* ---------- lecture ---------- */
const toolsHtml=t=>`<div class="tools"><div class="wrap">${BACK?'<button class="chip" data-act="back" style="font-weight:700">‹ Retour</button>':`<button class="chip" data-v="home" aria-label="Retour à la paracha">‹ ${t}</button>`}${[['new','Aide : mots nouveaux'],['all','Tout'],['no','Sans aide']].map(([k,l])=>`<button class="chip" data-aide="${k}" aria-pressed="${O.aide===k}">${l}</button>`).join('')}<button class="chip" data-opt="voy" aria-pressed="${O.voy}">Voyelles</button><button class="chip" data-opt="taam" aria-pressed="${O.taam}">Téamim</button><button class="chip" data-fs="-3" aria-label="Texte plus petit">A−</button><button class="chip" data-fs="3" aria-label="Texte plus grand">A+</button></div></div>`;
const versesHtml=vs=>vs.map((v,n)=>{const ws=v[2].split(' ');const hv=HIT&&HIT.c===v[0]&&HIT.v===v[1];return`<div class="v${hv?' hit':''}"><button class="num" data-vn="${n}" aria-label="Traduction et commentaires, verset ${v[0]}:${v[1]}">${v[0]}:${v[1]}</button>${ws.map((r,j)=>{const i=v[3][j],k=acq(i),nm=isNm(i),h=O.aide==='all'||(O.aide==='new'&&!k);
    return`<button class="w${hv&&(HIT.js?HIT.js.includes(j):i===HIT.i)?' me':''}${nm?' nm':''}${k||nm?' ok':''}" data-w="${n},${j}"><span>${shape(r)}${j===ws.length-1?'׃':''}</span>${h?`<small>${esc(hint(r,v[4][j],i))}</small>`:''}</button>`}).join('')}${v[5]?`<span class="num">${v[5]}</span>`:''}</div>`}).join('');
// Un chapitre des Nevim ou des Ketouvim
function chap(){const[b,c]=CH,vs=T[b].filter(v=>v[0]===c),n=NCH[b],go=(b,c,t,k)=>`<button class="${k}" data-ch="${b},${c}">${t}</button>`;
  main.innerHTML=`${toolsHtml('Accueil')}
  <div class="wrap" style="--fs:${O.fs}px"><h2>${BF[b]}, ${b===26?'psaume':'chapitre'} ${c}</h2><p class="soft" style="margin-bottom:10px">Touche un mot pour l’ouvrir, ou un numéro de verset pour sa traduction et les passages de ‘Hovot HaLevavot qui le citent. Les mots absents de la Torah gardent toujours leur traduction.</p><div id="hvc"></div>
  ${versesHtml(vs)}
  <div class="row" style="margin-top:20px">${c<n?go(b,c+1,'Chapitre suivant','go'):b<38?go(b+1,1,BF[b+1],'go'):''}${c>1?go(b,c-1,'Chapitre précédent','alt'):''}</div></div>`;
  main._vs=vs;main._b=b;const e=$('#hvc');needHv2().then(()=>{if(!e.isConnected)return;const w=main.querySelector('.v'),y=w.getBoundingClientRect().top,s=main.scrollTop;e.innerHTML=hvChap(b,c);if(s)main.scrollTop+=w.getBoundingClientRect().top-y}).catch(()=>{e.innerHTML='<p class="soft small" style="margin-bottom:14px">‘Hovot HaLevavot : indisponible sans connexion pour l’instant.</p>'})}
async function openChap(b,c,btn){const t=btn?.textContent;if(btn&&!T[b])btn.textContent='Chargement…';try{await book(b)}catch{if(btn)btn.textContent='Connexion impossible, réessayer';return}
  if(btn&&t)btn.textContent=t;if(btn&&!btn.isConnected)return;CH=[b,c];HIT=null;O.nk=[b,c];opt();if(BACK||view==='chap'){render();main.scrollTop=0}else go('chap')}
function read(){const vs=verses(par,ali),b=PAR[par][2],A=PAR[par][3][ali];
  main.innerHTML=`${toolsHtml(PAR[par][0])}
  <div class="wrap" style="--fs:${O.fs}px"><h2>${BACK?PAR[par][0]+', ':''}${ali+1}${ali?'ᵉ':'ʳᵉ'} aliya</h2><p class="soft" style="margin-bottom:10px">${BF[b]} ${A[0]}:${A[1]} à ${A[2]}:${A[3]}. Touche un mot pour l’ouvrir, ou un numéro de verset pour sa traduction et Rachi.</p>
  ${versesHtml(vs)}
  <div class="row" style="margin-top:20px">${ali<6?`<button class="go" data-ali="${ali+1}">Aliya suivante</button>`:''}${ali?`<button class="alt" data-ali="${ali-1}">Aliya précédente</button>`:''}</div></div>`;
  main._vs=vs;main._b=b}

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
function learn(){if(S)return step();const c=counts(verses(par)),due=dueList().length,left=[...c.keys()].filter(i=>box(i)<0).length;
  main.innerHTML=`<div class="wrap"><h2>Séance du jour</h2><p class="soft" style="margin:6px 0 18px">Les mots viennent de ${PAR[par][0]}, en commençant par ceux qui reviennent le plus souvent.</p>
  <div class="card"><p style="font-size:20px;font-weight:600">${pl(due,'mot')} à revoir</p><p style="font-size:20px;font-weight:600;margin-bottom:14px">${pl(left,'mot nouveau','mots nouveaux')} dans cette paracha</p>
  <p id="nl" style="margin-bottom:8px">Mots nouveaux par séance</p><div class="row" role="group" aria-labelledby="nl">${[0,4,8,12,20].map(n=>`<button class="chip" data-nb="${n}" aria-pressed="${O.nb===n}">${n}</button>`).join('')}</div>
  <div class="row" style="margin-top:18px"><button class="go" data-act="start">Commencer</button></div></div>
  <button class="lx" style="margin-top:20px" data-v="quiz"><span><b style="font-size:18px">Quiz</b><span class="soft small">${lastQ()?'Dernier quiz le '+new Date(lastQ()).toLocaleDateString('fr-FR',{day:'numeric',month:'long'}):'Vérifier que tu as bien retenu tes mots'}</span></span><span aria-hidden="true">›</span></button>
  <section style="margin-top:28px"><h3>Comment ça marche</h3><p class="soft">Un mot réussi revient le lendemain, puis après 3, 7, 16 et 35 jours. Dès la deuxième réussite, il est acquis et sa traduction disparaît du texte.</p></section></div>`}
function ctxHtml(o){const[v,j]=o,w=v[2].split(' '),a=Math.max(0,j-3),z=Math.min(w.length,j+4);
  return`<p class="he ctx">${a?'… ':''}${w.slice(a,z).map((x,k)=>k+a===j?`<mark>${plain(x).replace(/\//g,'')}</mark>`:plain(x).replace(/\//g,'')).join(' ').replace(/־ /g,'־').replace(/־<\/mark> /g,'־</mark>')}${z<w.length?' …':''}</p><p class="soft small" style="text-align:center">${BF[PAR[par][2]]} ${v[0]}:${v[1]}</p>`}
function options(i){const kind=j=>(MOR[LEX[j][6][0][1]].split('/').find(x=>'VNA'.includes(x[0]))||'x')[0],k=kind(i),g=LEX[i][2],sg=short(g)||g,hw=cons(LEX[i][1]),near=LEX.map((_,j)=>j).filter(j=>j!==i&&!isName(j)&&kind(j)===k&&short(LEX[j][2])&&short(LEX[j][2])!==sg&&cons(LEX[j][1])!==hw&&!LEX[j][2].split(/[,;] */).some(x=>g.includes(x)||x.includes(sg))).sort((a,b)=>LEX[b][4]-LEX[a][4]);
  const pos=near.findIndex(j=>LEX[j][4]<=LEX[i][4]),lo=Math.max(0,(pos<0?near.length:pos)-15);const out=[],used=new Set;for(const j of shuf(near.slice(lo,lo+40))){const s=short(LEX[j][2]);if(!used.has(s)){used.add(s);out.push(j)}if(out.length===3)break}return shuf([i,...out])}
function step(){if(S.p>=S.q.length)return end();const s=S.q[S.p],i=s.i,L=LEX[i];s.o??=occ(i);const raw=s.o?s.o[0][2].split(' ')[s.o[1]]:null,mi=s.o?s.o[0][4][s.o[1]]:0;s.raw=raw;s.mi=mi;
  const head=`<div class="row" style="flex-wrap:nowrap"><button class="small soft" data-act="quit">Quitter</button><div class="bar" style="flex:1"><i style="width:${S.p/S.q.length*100}%"></i></div></div>`;
  let h='';
  if(s.t==='intro')h=`<div class="face"><p>Mot nouveau</p><div class="he">${L[1]}</div><p style="font-size:22px;font-weight:600">${esc(L[2])}</p></div>${s.o?ctxHtml(s.o)+partsHtml(raw,mi,i):''}<p class="soft">${pl(L[4],'fois','fois')} dans la Torah.</p><div class="row">${sayBtn(raw||L[1],i)}${s.o?senseBtn(raw,mi,i,PAR[par][2],s.o[0],s.o[1]):''}${occBtn(i,raw)}</div><div class="two"><button class="alt" data-act="skip">Déjà connu</button><button class="go" data-act="next">Suivant</button></div>`;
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
  $('#fb').innerHTML=`<p style="font-weight:700;color:var(${ok?'--ok':'--red'});margin-bottom:4px" role="status">${ok?'Exact':'C’était : '+esc(LEX[s.i][2])+'. Ce mot va revenir.'}</p>${s.raw&&s.t!=='he'?partsHtml(s.raw,s.mi,s.i):''}<button class="go" style="width:100%" data-act="next">Continuer</button><div class="row" style="margin-top:10px">${s.o?senseBtn(s.raw,s.mi,s.i,PAR[par][2],s.o[0],s.o[1]):''}${occBtn(s.i,s.raw)}</div>`;
  $('#fb [data-act=next]').focus({preventScroll:true});$('#fb').scrollIntoView({block:'nearest'})}
function end(){const n=S.N.filter(i=>!S.skip.has(i)),x=pct(verses(par));const all=[...S.due,...S.N];
  main.innerHTML=`<div class="wrap"><h2>${all.length?'Séance terminée':'Rien à revoir pour l’instant'}</h2><p style="margin:8px 0 16px">${all.length?`${[n.length&&pl(n.length,'mot nouveau','mots nouveaux'),S.due.length&&pl(S.due.length,'mot revu','mots revus')].filter(Boolean).join(', ')||'Tout était déjà connu'}. ${x>S.base?`Tu passes de ${p100(S.base)} à ${p100(x)} de ${PAR[par][0]}.`:'Les mots nouveaux reviennent demain : une réussite de plus et ils seront acquis.'}`:'Choisis un nombre de mots nouveaux pour continuer.'}</p>
  <div class="row"><button class="go" data-ali="${ali}">Lire la ${ali+1}${ali?'ᵉ':'ʳᵉ'} aliya</button><button class="alt" data-act="again">Autre séance</button></div>
  <section style="margin-top:22px">${all.map(i=>row(i)).join('')}</section></div>`;S=null;main.scrollTop=0}

/* ---------- quiz de contrôle ---------- */
// P.z : historique [[horodatage, bonnes réponses, questions]]. Porte sur les mots en boîte 1 et plus, y compris ceux cochés « connus ».
let Q=null;
const learned=()=>{const c=O.qs==='par'?counts(verses(par)):null;return LEX.map((_,i)=>i).filter(i=>!isName(i)&&box(i)>=1&&(!c||c.has(i)))};
const lastQ=()=>(P.z||[]).reduce((m,z)=>Math.max(m,z[0]),0);
const quizDue=()=>{const n=LEX.reduce((n,_,i)=>n+(!isName(i)&&box(i)>=1),0);return n>=10&&Date.now()-lastQ()>=6.5*864e5};
const chips=(k,a,l)=>`<p style="margin:14px 0 8px" id="l${k}">${l}</p><div class="row" role="group" aria-labelledby="l${k}">${a.map(([v,t])=>`<button class="chip" data-qo="${k}" data-qv="${v}" aria-pressed="${String(O[k])===String(v)}">${t}</button>`).join('')}</div>`;
function quiz(){if(Q)return Q.p<Q.q.length?qstep():qend();const n=learned().length,z=(P.z||[]).slice().sort((a,b)=>b[0]-a[0]).slice(0,8);
  main.innerHTML=`<div class="wrap"><button class="chip" data-v="learn">‹ Apprendre</button><h2 style="margin:16px 0 6px;font-size:28px">Quiz</h2><p class="soft">Le quiz interroge d’abord les mots que tu n’as pas revus depuis longtemps, y compris ceux que tu as cochés comme connus. Un mot raté repart en apprentissage.</p>
  <div class="card" style="margin-top:16px">${chips('qd',[['mix','Mélangé'],['fr','Hébreu → français'],['he','Français → hébreu']],'Sens des questions')}${chips('qs',[['all','Tous mes mots'],['par',PAR[par][0]]],'Mots à vérifier')}${chips('qn',[[10,'10'],[20,'20'],[40,'40']],'Nombre de questions')}
  <div style="margin-top:18px">${n>=5?`<button class="go" data-act="qstart">Commencer</button><p class="soft small" style="margin-top:8px">${pl(n,'mot à vérifier','mots à vérifier')}${n<O.qn?`, donc ${n} questions`:''}.</p>`:`<p><b>Il faut au moins 5 mots appris${O.qs==='par'?' dans cette paracha':''}.</b> Tu en as ${n}.</p><div class="row" style="margin-top:10px"><button class="go" data-v="learn">Apprendre des mots</button><button class="alt" data-act="level">Cocher ceux que je connais</button></div>`}</div></div>
  ${z.length?`<section style="margin-top:28px"><h3 style="margin-bottom:6px">Tes derniers résultats</h3>${z.map(([t,o,n])=>`<div class="ali" style="grid-template-columns:104px 1fr 64px"><span>${new Date(t).toLocaleDateString('fr-FR',{day:'numeric',month:'short'})}</span><span class="bar"><i style="width:${o/n*100}%"></i></span><em>${o} / ${n}</em></div>`).join('')}</section>`:''}</div>`}
function qstart(){const a=learned().sort((x,y)=>P.w[LEX[x][0]][2]-P.w[LEX[y][0]][2]),n=Math.min(O.qn,a.length),pick=shuf(a.slice(0,Math.ceil(n*1.5))).slice(0,n);
  Q={p:0,ok:0,bad:[],q:pick.map((i,k)=>({i,d:O.qd==='mix'?(k%2?'he':'fr'):O.qd}))};view='quiz';render();main.scrollTop=0}
function qstep(){const s=Q.q[Q.p],L=LEX[s.i];s.op??=options(s.i);const he=s.d==='he';
  main.innerHTML=`<div class="wrap ses"><div class="row" style="flex-wrap:nowrap"><button class="small soft" data-act="qquit">Quitter</button><div class="bar" style="flex:1"><i style="width:${Q.p/Q.q.length*100}%"></i></div><span class="small soft">${Q.p+1} / ${Q.q.length}</span></div>
  <div class="face"><p>${he?'Quel est le mot en hébreu ?':'Que veut dire ce mot ?'}</p>${he?`<p style="font-size:28px;font-weight:700;padding:18px 0">${esc(L[2])}</p>`:`<div class="he">${L[1]}</div>`}</div>
  <div class="opts"${he?' style="grid-template-columns:1fr 1fr"':''}>${s.op.map((j,k)=>`<button data-qa="${k}"${he?' class="he"':''}>${he?LEX[j][1]:esc(LEX[j][2])}</button>`).join('')}</div><div id="fb"></div></div>`;main.scrollTop=0}
function qans(b){const s=Q.q[Q.p];if(s.done)return;s.done=1;const i=s.i,L=LEX[i],j=s.op[+b.dataset.qa],ok=j===i,w=P.w[L[0]]||[1,0],t=today();
  if(ok){Q.ok++;if(w[0]<9&&w[1]<=t){const n=Math.min(6,w[0]+1);put(i,n,t+IV[n])}else put(i,w[0],w[1])}else{Q.bad.push(i);put(i,1,t+1)}
  main.querySelectorAll('[data-qa]').forEach(c=>{if(s.op[+c.dataset.qa]===i)c.classList.add('good');else if(c===b)c.classList.add('bad')});
  $('#fb').innerHTML=`<p style="font-weight:700;color:var(${ok?'--ok':'--red'});margin-bottom:8px" role="status">${ok?'Exact':`C’était <span class="he" style="font-size:22px">${L[1]}</span>, ${esc(L[2])}`}</p>${ok?'':`<p class="soft" style="margin-bottom:10px">Tu as choisi <span class="he" style="font-size:20px">${LEX[j][1]}</span>, ${esc(LEX[j][2])}.</p>`}<div class="row" style="flex-wrap:nowrap">${sayBtn(L[1],i)}<button class="go" style="flex:1" data-act="qnext">Continuer</button></div><p style="margin-top:10px">${occBtn(i)}</p>`;
  $('#fb [data-act]').focus({preventScroll:true});$('#fb').scrollIntoView({block:'nearest'})}
function qend(){const n=Q.q.length,bad=Q.bad,r=Q.ok/n;P.z=[...(P.z||[]),[Date.now(),Q.ok,n]].slice(-60);save();const ok=Q.ok;Q=null;
  main.innerHTML=`<div class="wrap"><h2 style="font-size:28px">${ok} sur ${n}</h2><p style="margin:8px 0 16px">${r===1?'Aucune erreur : tous ces mots sont bien en place.':`${pl(bad.length,'mot repart','mots repartent')} en apprentissage. ${bad.length>1?'Ils reviendront':'Il reviendra'} demain dans ta séance, et ${bad.length>1?'leur':'sa'} traduction réapparaît dans le texte.`}</p>
  <div class="row"><button class="go" data-act="qstart">Autre quiz</button><button class="alt" data-v="home">Retour à la paracha</button></div>
  ${bad.length?`<section style="margin-top:24px"><h3>À revoir</h3>${bad.map(row).join('')}</section>`:''}</div>`;main.scrollTop=0}

/* ---------- lexique ---------- */
let F={q:'',f:'all',n:60};
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g,'').replace(/œ/g,'oe');
const row=i=>`<button class="lx" data-lem="${i}"><span><b>${esc(LEX[i][2])}</b><span class="soft small">${pl(LEX[i][4]||allN(i),'fois','fois')}${isNm(i)?' · nom propre':isName(i)?' · Nevim et Ketouvim':' · '+stat(i).toLowerCase()}</span></span><span class="he">${LEX[i][1]}</span></button>`;
function lexList(){const c=F.f==='par'?counts(verses(par)):null,h=cons(F.q),q=norm(F.q.trim());
  let r=LEX.map((_,i)=>i).filter(i=>{const L=LEX[i],b=box(i);if(F.f==='name'?!isNm(i):isName(i)&&!q&&!h)return false;if(c&&!c.has(i))return false;if(F.f==='ok'&&b<2||F.f==='on'&&(b<0||b>1)||F.f==='new'&&b>=0)return false;
    if(h)return cons(L[1]).includes(h)||L[6].some(f=>cons(f[0]).includes(h));return!q||norm(L[2]).includes(q)});
  const ex=i=>h?+(cons(LEX[i][1])===h||LEX[i][6].some(f=>cons(f[0])===h)):q?+(norm(LEX[i][2]).split(/[,;] */).some(x=>x===q)):0;
  r.sort((a,b)=>ex(b)-ex(a)||(c?c.get(b)-c.get(a):0)||LEX[b][4]-LEX[a][4]||allN(b)-allN(a));
  $('#res').innerHTML=`<p class="soft small">${pl(r.length,'mot')}</p>${r.slice(0,F.n).map(row).join('')}${r.length>F.n?'<p style="margin-top:16px"><button class="alt" data-act="more">Afficher la suite</button></p>':''}`}
function lex(){main.innerHTML=`<div class="wrap">${lexTabs()}<h2 style="margin-bottom:12px">Lexique de la Torah</h2><input type="search" id="q" placeholder="Hébreu ou français" aria-label="Chercher un mot en hébreu ou en français" value="${esc(F.q)}"><div class="scr">${[['all','Tous'],['par',PAR[par][0]],['new','À découvrir'],['on','En cours'],['ok','Acquis'],['name','Noms propres']].map(([k,l])=>`<button class="chip" data-f="${k}" aria-pressed="${F.f===k}">${l}</button>`).join('')}</div><div id="res"></div></div>`;lexList();
  if(!nk2)needNk().then(()=>{if(view==='lex'&&$('#res')&&F.q)lexList()}).catch(()=>{})}
main.addEventListener('input',e=>{if(e.target.id==='q'){F.q=e.target.value;F.n=60;lexList()}});
main.addEventListener('change',async e=>{if(e.target.id==='nkb')$('#nkc').innerHTML=chOpts(+e.target.value,1);if(e.target.id==='pick'){await setPar(+e.target.value);render();main.scrollTop=0}});

/* ---------- recherche de plusieurs mots ou d'un passage ---------- */
let R=null;
const FIN={'ך':'כ','ם':'מ','ן':'נ','ף':'פ','ץ':'צ'};
const nrm=s=>{let r='';for(const c of s)if(c>='א'&&c<='ת')r+=FIN[c]||c;return r};
const skel=s=>s[0]+s.slice(1).replace(/[וי]/g,''); // sans les voyelles-lettres : שולחן = שלחן
// Suite des mots de chaque livre, et index forme → mots du lexique
const ST=[],FX=new Map,SK=new Map;let DX=null;
function stream(b){if(ST[b])return ST[b];const w=[],at=[];T[b].forEach((v,n)=>{v[2].split(' ').forEach((r,j)=>{const f=nrm(r),i=v[3][j];w.push(f);at.push([n,j]);let m=FX.get(f);if(!m){FX.set(f,m=new Map);const k=skel(f);SK.has(k)?SK.get(k).push(f):SK.set(k,[f])}m.set(i,(m.get(i)||0)+1)})});return ST[b]={w,at}}
// Écritures usuelles du Nom et de « Elokim »
function clean(t){const m=t.match(/^([ולבכמש]{0,2})(ה['’׳´`]|יי|ידוד|הוי['’׳]?ה?)$/);if(m)return m[1]+'יהוה';return nrm(t).replace(/^([ובלכמה]{0,2})אלו?ק(?=י)/,'$1אלה')}
const STOP=new Set('le la les l de des du d un une et a au aux en dans que qui qu ce se s il elle ils elles son sa ses mon ma mes ton ta tes je tu nous vous leur leurs est sont pour par sur avec'.split(' '));
const stem=w=>w.length>3?w.replace(/(s|x)$/,''):w;
function lookHe(f){const pick=m=>{let t=0;for(const n of m.values())t+=n;return[...m].filter(([,n])=>n>=t*.1).map(x=>x[0])},out=new Set,add=f=>{const m=FX.get(f);if(m)pick(m).forEach(i=>out.add(i));(DX.get(f)||[]).forEach(i=>out.add(i))};
  add(f);if(!out.size)(SK.get(skel(f))||[]).forEach(add);
  for(let k=1;k<3&&!out.size&&f.length-k>1&&'והבלכמש'.includes(f[k-1]);k++){add(f.slice(k));if(!out.size)(SK.get(skel(f.slice(k)))||[]).forEach(add)}return[...out]}
function lookFr(t){const w=stem(t),r=[];LEX.forEach((L,i)=>{if(L[2].startsWith('('))return;if((L.fr??=norm(isNm(i)?L[2]:L[2].replace(/\([^)]*\)/g,'')).split(/[^a-z0-9]+/).map(stem)).includes(w))r.push(i)});return r}
function parseQ(q){const raw=q.replace(/[\u0591-\u05bd\u05bf-\u05c2\u05c4-\u05c7\u034f\u200d-\u200f]/g,'').split(/[\s־\-–—,.;:!?׃׀|()«»"“”״]+/).filter(Boolean),he=[],tk=[];
  for(const t of raw){if(/[א-ת]/.test(t)){const f=clean(t);if(f){he.push(f);tk.push({t,f})}}else for(const x of norm(t.replace(/['’]/g,' ')).split(/[^a-z0-9]+/).filter(Boolean))if(!/^\d+$/.test(x))tk.push({t:x,fr:1})}
  const keep=tk.filter(x=>!x.fr||!STOP.has(x.t)),use=keep.length?keep:tk,seen=new Set;return{he:tk.some(x=>x.fr)?[]:he,tk:use.filter(x=>{const k=x.f||x.t;return seen.has(k)?false:seen.add(k)}).slice(0,30)}}
async function search(q){q=q.trim().slice(0,1500);if(!q)return;const me=R={q,load:1};const tell=t=>{if(R===me&&$('#fr'))$('#fr').innerHTML=`<p role="status" style="padding:18px 0">${t}</p>`};
  const miss=[];let ok=0;const need=BK.filter((_,b)=>!T[b]).length;tell(need?'Ouverture des livres…':'Recherche…');
  await Promise.all(BK.map((_,b)=>book(b).then(()=>{ok++;if(need)tell(`Ouverture des livres : ${ok} sur ${BK.length}`)},()=>miss.push(b))));
  if(R!==me)return;tell('Recherche…');await new Promise(r=>setTimeout(r,20));if(R!==me)return;
  if(!DX){DX=new Map;LEX.forEach((L,i)=>{const f=nrm(L[1]);DX.has(f)?DX.get(f).push(i):DX.set(f,[i])})}
  const bs=BK.map((_,b)=>b).filter(b=>T[b]);bs.forEach(stream);
  const Z=parseQ(q),ex=[],hit=new Set;
  // 1. les mots écrits exactement ainsi, à la suite, même à cheval sur plusieurs versets
  if(Z.he.length)for(const b of bs){const{w,at}=ST[b],h=Z.he,n=h.length;for(let k=0;k+n<=w.length;k++){if(w[k]!==h[0])continue;let j=1;while(j<n&&w[k+j]===h[j])j++;if(j<n)continue;
      const s=at[k],e=at[k+n-1],js=[];for(let x=k;x<k+n&&at[x][0]===s[0];x++)js.push(at[x][1]);const key=b+'-'+s[0],o=ex.length&&ex[ex.length-1];
      if(o&&o.key===key)o.js.push(...js.filter(x=>!o.js.includes(x)));else ex.push({b,v:T[b][s[0]],js,key,to:e[0]!==s[0]?T[b][e[0]]:null});hit.add(key)}}
  // 2. tous les mots dans le même verset, sous n'importe quelle forme
  const by=new Map;Z.tk.forEach((x,n)=>{x.l=x.fr?lookFr(x.t):lookHe(x.f);x.l.forEach(i=>by.set(i,(by.get(i)||0)|1<<n))});
  const good=Z.tk.filter(x=>x.l.length),full=Z.tk.reduce((m,x,n)=>x.l.length?m|1<<n:m,0),all=[],near=[],bits=x=>{let n=0;while(x){x&=x-1;n++}return n};
  if(good.length)for(const b of bs)T[b].forEach((v,n)=>{let m=0;const js=[];for(let j=0;j<v[3].length;j++){const x=by.get(v[3][j]);if(x){m|=x;js.push(j)}}if(!m)return;const key=b+'-'+n;
      if(m===full){if(!hit.has(key))all.push({b,v,js})}else{const c=bits(m);if(good.length>2&&c>=Math.ceil(good.length*.6))near.push({b,v,js,c})}});
  near.sort((a,b)=>b.c-a.c);Object.assign(me,{load:0,Z,ex,all,near:ex.length||all.length?[]:near.slice(0,30),s:-1,b:-1,n:30,miss,good});
  const h=[q,...ls.get('rech',[]).filter(x=>x!==q)].slice(0,6);ls.set('rech',h);if(view==='find'&&$('#fr'))found()}
function snip2(o){const w=o.v[2].split(' '),lo=Math.min(...o.js),hi=Math.max(...o.js),a=w.length<=18?0:Math.max(0,lo-3),z=w.length<=18?w.length:Math.min(w.length,hi+5);
  return(a?'… ':'')+w.slice(a,z).map((x,k)=>{const t=shape(x),m=t.endsWith('־'),c=m?t.slice(0,-1):t;return(o.js.includes(k+a)?`<mark>${c}</mark>`:c)+(m?'־':' ')}).join('').trim()+(z<w.length?' …':'׃')}
function found(){const{Z,ex,all,near,s,b,miss}=R,inS=(o,s)=>s<0||(o.b>=SEC[s][1]&&o.b<SEC[s][2]),ok=o=>b>=0?o.b===b:inS(o,s),un=Z.tk.filter(x=>!x.l.length);
  const pool=[...ex,...all],cn=s=>pool.filter(o=>inS(o,s)).length,E=ex.filter(ok),A=all.filter(ok);let left=R.n;R.list=[];
  const block=(t,sub,a)=>{if(!a.length)return'';const show=a.slice(0,Math.max(0,left));left-=show.length;if(!show.length)return'';return`<section style="margin-top:22px"><h3>${t} <span class="soft">(${a.length.toLocaleString('fr-FR')})</span></h3>${sub?`<p class="soft small">${sub}</p>`:''}${show.map(o=>{R.list.push(o);const w=where(o.b,o.v);return`<button class="oc fd" data-fj="${R.list.length-1}"><span class="small"><b style="color:var(--link)">${BF[o.b]} ${o.v[0]}:${o.v[1]}${o.to?` à ${o.to[0]}:${o.to[1]}`:''}</b>${w?` <span class="soft">${PAR[w[0]][0]}</span>`:''}</span><span class="he">${snip2(o)}</span></button>`}).join('')}</section>`};
  const books=s>=0?BF.map((t,k)=>[t,k,pool.filter(o=>o.b===k).length]).filter(x=>inS({b:x[1]},s)&&x[2]):[];
  let h=`<div class="tkl">${Z.tk.map(x=>`<p><b class="${x.fr?'':'he'}"${x.fr?'':' style="font-size:21px"'}>${esc(x.t)}</b> <span class="soft small">${x.l.length?x.fr?x.l.slice().sort((a,b)=>allN(b)-allN(a)).slice(0,6).map(i=>`<span class="he" style="font-size:18px">${LEX[i][1]}</span>`).join(', ')+(x.l.length>6?'…':''):[...new Set(x.l.map(i=>short(LEX[i][2])||LEX[i][2]))].slice(0,3).map(esc).join(' ; '):x.fr?'mot français non trouvé : essaie l’infinitif ou un synonyme':'mot non trouvé dans le Tanakh'}</span></p>`).join('')}</div>`;
  if(miss.length)h+=`<p class="small" style="color:var(--red);margin-top:10px">${pl(miss.length,'livre n’a pas pu être chargé','livres n’ont pas pu être chargés')} : la recherche est incomplète. Vérifie ta connexion et recommence.</p>`;
  if(pool.length){h+=`<div class="scr"><button class="chip" data-fs2="-1" aria-pressed="${s<0}">Tout ${pool.length.toLocaleString('fr-FR')}</button>${SEC.map(([t],k)=>`<button class="chip" data-fs2="${k}" aria-pressed="${s===k}">${t} ${cn(k).toLocaleString('fr-FR')}</button>`).join('')}</div>`;
    if(books.length>1)h+=`<div class="scr" style="padding-top:0"><button class="chip" data-fb="-1" aria-pressed="${b<0}">Tous les livres</button>${books.map(([t,k,n])=>`<button class="chip" data-fb="${k}" aria-pressed="${b===k}">${t} ${n}</button>`).join('')}</div>`;
    h+=block(Z.he.length>1?'Écrit exactement ainsi':'Cette forme exacte','',E)+block(Z.tk.length>1?(un.length?'Les mots trouvés, dans le même verset':'Tous ces mots dans le même verset'):'Autres formes du mot',Z.tk.length>1?'Dans n’importe quel ordre et sous toutes leurs formes.':'',A);
    if(!E.length&&!A.length)h+='<p style="margin-top:18px">Aucun passage ici.</p>';
    if(E.length+A.length>R.n)h+=`<p style="margin-top:16px"><button class="alt" data-act="fmore">Afficher la suite (${(E.length+A.length-R.n).toLocaleString('fr-FR')})</button></p>`}
  else if(near.length)h+=`<p style="margin-top:18px"><b>Aucun verset ne réunit tous ces mots.</b> Voici les plus proches.</p>`+block('Versets les plus proches','',near);
  else h+=`<p style="margin-top:18px"><b>Aucun passage trouvé.</b> Essaie avec moins de mots.</p>`;
  $('#fr').innerHTML=h}
const lexTabs=()=>`<div class="two" style="margin-bottom:14px"><button class="chip" data-v="lex" aria-pressed="${view==='lex'}">Un mot</button><button class="chip" data-v="find" aria-pressed="${view==='find'}">Plusieurs mots</button></div>`;
function find(){const rec=ls.get('rech',[]);
  main.innerHTML=`<div class="wrap">${lexTabs()}<h2>Chercher un passage</h2><p class="soft" style="margin:6px 0 12px">Écris ou colle plusieurs mots, en hébreu ou en français, avec ou sans voyelles. La recherche couvre la Torah, les Nevim et les Ketouvim.</p>
  <form id="ff"><textarea id="fq" rows="2" dir="auto" aria-label="Mots ou passage à chercher" placeholder="זבת חלב ודבש" enterkeyhint="search">${esc(R?.q||'')}</textarea><button class="go" style="margin-top:10px" type="submit">Chercher</button></form>
  <div id="fr">${R?'':`<h3 style="margin-top:24px">${rec.length?'Recherches récentes':'Exemples'}</h3><div class="fam">${(rec.length?rec:['ואהבת לרעך כמוך','שמע ישראל','lait miel terre','Moïse montagne Sinaï']).map(x=>`<button data-fx="${esc(x)}" style="min-height:44px"><span dir="auto"${/[א-ת]/.test(x)?' class="he"':''}>${esc(x.length>60?x.slice(0,60)+'…':x)}</span></button>`).join('')}</div>`}</div></div>`;
  if(R&&!R.load)found();else if(R)search(R.q)}
main.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='ff'){const q=$('#fq');q.blur();search(q.value)}});
main.addEventListener('keydown',e=>{if(e.target.id==='fq'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('#ff').requestSubmit()}});

/* ---------- leçons de grammaire ---------- */
// Dans les exemples, [ ] entoure les lettres à mettre en couleur.
const H=s=>`<span class="he">${s.replace(/\[/g,'<span class="pre">').replace(/\]/g,'</span>')}</span>`;
// q(x) renvoie la bonne réponse pour un mot du texte, ou null s'il ne convient pas à l'exercice.
// x : m = code du mot principal, pre = nb de préfixes, suf = code du suffixe, raw, i
const WHO={'1cs':'je','2ms':'tu','2fs':'tu (féminin)','3ms':'il','3fs':'elle','1cp':'nous','2mp':'vous','3mp':'ils','3cp':'ils'};
// Pluriels de forme mais pas de sens (Dieu, eau, ciel, visage, vie) : hors exercices.
const FIX=x=>['430','136','4325','8064','6440','2416 e'].includes(LEX[x.i][0]);
const LES=[
{id:'genre',g:'Les noms',t:'Masculin et féminin',d:'Reconnaître le genre d’un mot',
 p:['En hébreu, tout est masculin ou féminin : il n’y a pas de neutre. Le genre n’est pas toujours le même qu’en français.','Le masculin n’a pas de marque. Le féminin se termine le plus souvent par '+H('[־ָה]')+' ou par '+H('[־ת]')+'.'],
 r:[['אִישׁ','un homme','masculin, sans marque'],['אִשָּׁ[ה]','une femme','féminin en '+H('־ָה')],['בְּהֵמָ[ה]','un animal','féminin en '+H('־ָה')],['בְּרִי[ת]','une alliance','féminin en '+H('־ת')]],
 n:'À retenir : certains mots sont féminins sans le montrer, comme '+H('אֶרֶץ')+' terre, '+H('עִיר')+' ville, '+H('נֶפֶשׁ')+' âme. À l’inverse, '+H('לַיְלָה')+' nuit finit en '+H('־ָה')+' mais est masculin.',
 ask:'Masculin ou féminin ?',o:['Masculin','Féminin'],q:x=>x.m[0]==='N'&&x.m[1]==='c'&&!x.suf&&x.m[4]!=='d'&&!FIX(x)?{m:'Masculin',f:'Féminin'}[x.m[2]]:null},
{id:'nombre',g:'Les noms',t:'Singulier et pluriel',d:'Un seul, plusieurs, ou une paire',
 p:['Au pluriel, le masculin prend '+H('[־ִים]')+' et le féminin prend '+H('[־וֹת]')+'.','Il existe aussi une forme pour les paires, surtout pour le corps : '+H('[־ַיִם]')+'.'],
 r:[['סוּס','un cheval',H('סוּסִ[ים]')+' des chevaux'],['תּוֹרָה','une loi',H('תּוֹר[וֹת]')+' des lois'],['יָד','une main',H('יָדַ[יִם]')+' deux mains'],['יוֹם','un jour',H('יָמִ[ים]')+' des jours : les voyelles peuvent changer']],
 n:'Des exceptions très courantes : '+H('אָבוֹת')+' pères est masculin malgré '+H('־וֹת')+', et '+H('נָשִׁים')+' femmes est féminin malgré '+H('־ִים')+'. Et '+H('מַיִם')+' eau, '+H('שָׁמַיִם')+' ciel, '+H('פָּנִים')+' visage n’ont pas de singulier. Devant un autre nom, '+H('־ִים')+' se raccourcit en '+H('־ֵי')+' : '+H('בְּנֵי יִשְׂרָאֵל')+'.',
 ask:'Singulier, pluriel ou paire ?',o:['Singulier','Pluriel','Paire'],q:x=>x.m[0]==='N'&&x.m[1]==='c'&&!x.suf&&!FIX(x)?{s:'Singulier',p:'Pluriel',d:'Paire'}[x.m[3]]:null},
{id:'prefixes',g:'Les noms',t:'Les petites lettres collées devant',d:'Et, le, à, dans, de, comme',
 p:['Plus d’un mot de la Torah sur trois commence par l’une d’elles. Retire-les, et le mot connu apparaît.'],
 r:[['[וְ]','et',H('[וְ]הָאָרֶץ')+' et la terre. Se lit aussi '+H('וּ')],['[הַ]','le, la, les',H('[הַ]מֶּלֶךְ')+' le roi'],['[לְ]','à, pour',H('[לְ]אַבְרָהָם')+' à Avraham'],['[בְּ]','dans, en, avec',H('[בְּ]רֵאשִׁית')+' au commencement'],['[מִ]','de, depuis',H('[מִ]מִּצְרַיִם')+' d’Égypte'],['[כְּ]','comme',H('[כַּ]חוֹל')+' comme le sable'],['[הֲ]','est-ce que ?',H('[הֲ]שֹׁמֵר אָחִי אָנֹכִי')+' suis-je le gardien de mon frère ?']],
 n:'Le « le » se cache souvent : '+H('בְּ')+' + '+H('הַ')+' devient '+H('בַּ')+'. Ainsi '+H('בְּמִדְבָּר')+' veut dire « dans un désert » et '+H('בַּמִּדְבָּר')+' « dans le désert ».',
 ask:'Que veut dire la première lettre ?',o:['et','le, la, les','à, pour','dans, en, avec','de, depuis','comme'],q:x=>x.pre===1&&LEX[x.i][0]!=='834 d'&&x.p0!=='Rd'&&x.p0!=='Ti'&&x.p0!=='Tr'?{'ו':'et','ה':'le, la, les','ל':'à, pour','ב':'dans, en, avec','מ':'de, depuis','כ':'comme'}[cons(x.raw)[0]]:null},
{id:'adjectif',g:'Les noms',t:'L’adjectif suit le nom',d:'Grand, grande, grands, grandes',
 p:['L’adjectif se place après le nom, et prend le même genre et le même nombre.','Si le nom porte '+H('[הַ]')+', l’adjectif le porte aussi.'],
 r:[['גָּדוֹל','grand',H('גּוֹי גָּדוֹל')+' une grande nation'],['גְּדֹלָ[ה]','grande',H('עִיר גְּדֹלָה')+' une grande ville'],['גְּדֹלִ[ים]','grands',H('גּוֹיִם גְּדֹלִים')+' de grandes nations'],['גְּדֹל[וֹת]','grandes',H('עָרִים גְּדֹלֹת')+' de grandes villes']],
 n:'Compare : '+H('[הָ]עִיר [הַ]גְּדֹלָה')+' la grande ville, et '+H('[הָ]עִיר גְּדֹלָה')+' la ville est grande. Le verbe « être » au présent ne s’écrit pas.',
 ask:'À quelle forme est cet adjectif ?',o:['Masculin singulier','Féminin singulier','Masculin pluriel','Féminin pluriel'],q:x=>x.m[0]==='A'&&x.m[1]==='a'&&!x.suf?{ms:'Masculin singulier',fs:'Féminin singulier',mp:'Masculin pluriel',fp:'Féminin pluriel'}[x.m.slice(2,4)]:null},
{id:'possession',g:'Les noms',t:'Mon, ton, son',d:'La terminaison dit à qui c’est',
 p:['Là où le français met un mot devant, l’hébreu colle une terminaison à la fin.'],
 r:[['[־ִי]','mon, ma',H('אָבִ[י]')+' mon père'],['[־ְךָ]','ton, ta',H('יָדְ[ךָ]')+' ta main'],['[־וֹ]','son, sa (à lui)',H('יָד[וֹ]')+' sa main. Après une voyelle : '+H('אָבִי[ו]')+' son père'],['[־ָהּ]','son, sa (à elle)',H('יָדָ[הּ]')+' sa main'],['[־ֵנוּ]','notre',H('אָבִי[נוּ]')+' notre père'],['[־כֶם]','votre',H('אֲבִי[כֶם]')+' votre père'],['[־ָם]','leur',H('יָדָ[ם]')+' leur main. Aussi '+H('־הֶם')],['[־ָה]','vers (un lieu)',H('מִצְרַיְמָ[ה]')+' vers l’Égypte']],
 n:'Un '+H('י')+' juste avant la terminaison annonce souvent un pluriel : '+H('בִּנְךָ')+' ton fils, '+H('בָּנֶ[י]ךָ')+' tes fils. Les mêmes terminaisons se collent aux petits mots : '+H('לִי')+' à moi, '+H('לוֹ')+' à lui, '+H('אֹתָם')+' eux.',
 ask:'À qui est-ce ?',o:['à moi','à toi','à lui','à elle','à nous','à vous','à eux'],q:x=>x.m[0]==='N'&&x.suf?{'Sp1cs':'à moi','Sp2ms':'à toi','Sp2fs':'à toi','Sp3ms':'à lui','Sp3fs':'à elle','Sp1cp':'à nous','Sp2mp':'à vous','Sp3mp':'à eux'}[x.suf]:null},
{id:'construit',g:'Les noms',t:'Deux noms collés : « … de »',d:'La maison de, les fils de',
 p:['Pour dire « la maison de Yaakov », l’hébreu met les deux noms côte à côte. Le mot « de » ne s’écrit pas.','Le premier nom se raccourcit souvent.'],
 r:[['בֵּית','la maison de',H('בַּיִת')+' devient '+H('[בֵּית] יַעֲקֹב')+' la maison de Yaakov'],['בְּנֵי','les fils de',H('בָּנִים')+' devient '+H('[בְּנֵי] יִשְׂרָאֵל')+' les fils d’Israël'],['דְּבַר','la parole de',H('דָּבָר')+' devient '+H('[דְּבַר] מֹשֶׁה')+' la parole de Moché'],['תּוֹרַת','la loi de',H('תּוֹרָה')+' devient '+H('[תּוֹרַת] הָעֹלָה')+' la loi de l’holocauste']],
 n:'Le premier nom ne prend jamais '+H('הַ')+'. C’est le second qui le porte pour tout le groupe : '+H('בֶּן הַמֶּלֶךְ')+' le fils du roi.',
 ask:'Ce mot veut-il dire « … de » ici ?',o:['Oui : « … de »','Non, mot seul'],q:x=>x.m[0]==='N'&&x.m[1]==='c'&&!x.suf?{c:'Oui : « … de »',a:'Non, mot seul'}[x.m[4]]:null},
{id:'passe',g:'Les verbes',t:'Le passé',d:'La marque est à la fin',
 p:['Le verbe hébreu part de trois lettres, la racine. Au passé, on ajoute une terminaison qui dit qui a fait l’action.','La forme « il » est la plus courte : c’est elle qu’on trouve dans le dictionnaire.'],
 r:[['שָׁמַרְ[תִּי]','j’ai gardé','terminaison '+H('־תִּי')],['שָׁמַרְ[תָּ]','tu as gardé','au féminin : '+H('שָׁמַרְ[תְּ]')],['שָׁמַר','il a gardé','aucune terminaison'],['שָׁמְרָ[ה]','elle a gardé','terminaison '+H('־ָה')],['שָׁמַרְ[נוּ]','nous avons gardé','terminaison '+H('־נוּ')],['שְׁמַרְ[תֶּם]','vous avez gardé','terminaison '+H('־תֶּם')],['שָׁמְר[וּ]','ils, elles ont gardé','terminaison '+H('־וּ')]],
 n:'Le mot « je » ou « tu » n’est pas nécessaire : la terminaison suffit.',
 ask:'Qui a fait l’action ?',o:['je','tu','il','elle','nous','vous','ils'],q:x=>x.m[0]==='V'&&x.m[2]==='p'&&!x.suf&&x.p0!=='C'?({je:'je',tu:'tu','tu (féminin)':'tu',il:'il',elle:'elle',nous:'nous',vous:'vous',ils:'ils'})[WHO[x.m.slice(3,6)]]:null},
{id:'futur',g:'Les verbes',t:'Le futur',d:'La marque est au début',
 p:['Au futur, une lettre se place devant la racine : '+H('[א]')+' je, '+H('[ת]')+' tu ou elle, '+H('[י]')+' il, '+H('[נ]')+' nous. Au pluriel, « vous » et « ils » ajoutent '+H('[וּ]')+' à la fin.'],
 r:[['[אֶ]שְׁמֹר','je garderai','commence par '+H('א')],['[תִּ]שְׁמֹר','tu garderas','au féminin : '+H('[תִּ]שְׁמְרִ[י]')],['[יִ]שְׁמֹר','il gardera','commence par '+H('י')],['[תִּ]שְׁמֹר','elle gardera','la même forme que « tu » : le contexte décide'],['[נִ]שְׁמֹר','nous garderons','commence par '+H('נ')],['[תִּ]שְׁמְר[וּ]','vous garderez',H('ת')+' devant, '+H('וּ')+' à la fin'],['[יִ]שְׁמְר[וּ]','ils garderont',H('י')+' devant, '+H('וּ')+' à la fin']],
 n:'Ce temps sert aussi à commander et à interdire : '+H('לֹא תִּגְנֹב')+', mot à mot « tu ne voleras pas », veut dire « ne vole pas ».',
 ask:'Qui fera l’action ?',o:['je','tu','il','elle','nous','vous','ils'],q:x=>x.m[0]==='V'&&x.m[2]==='i'&&!x.suf&&x.p0!=='C'?({je:'je',tu:'tu','tu (féminin)':'tu',il:'il',elle:'elle',nous:'nous',vous:'vous',ils:'ils'})[WHO[x.m.slice(3,6)]]:null},
{id:'present',g:'Les verbes',t:'Le présent',d:'Celui qui fait',
 p:['Le présent se comporte comme un adjectif : il indique le genre et le nombre, mais pas la personne. Il n’a que quatre formes.','Il se reconnaît souvent au son « o » après la première lettre.'],
 r:[['שֹׁמֵר','qui garde (un homme)','je garde, tu gardes, il garde'],['שֹׁמֶ[רֶת]','qui garde (une femme)','je garde, tu gardes, elle garde'],['שֹׁמְרִ[ים]','qui gardent (des hommes)','nous gardons, vous gardez, ils gardent'],['שֹׁמְר[וֹת]','qui gardent (des femmes)','nous gardons, vous gardez, elles gardent']],
 n:'Dans la Torah, cette forme décrit une action en cours, ou celui qui la fait : '+H('הַשֹּׁמֵר')+' celui qui garde, le gardien. Pour les autres moules de verbe, elle commence souvent par '+H('מְ')+' : '+H('[מְ]דַבֵּר')+' qui parle.',
 ask:'Passé, présent ou futur ?',o:['Passé','Présent','Futur'],q:x=>x.m[0]==='V'&&!x.suf&&x.p0!=='C'?{p:'Passé',r:'Présent',i:'Futur'}[x.m[2]]:null},
{id:'vav',g:'Les verbes',t:'Le vav qui inverse le temps',d:'La clé des récits de la Torah',
 p:['Dans un récit, le « et » collé au verbe change son temps. Une forme de futur se lit au passé, et une forme de passé se lit au futur.'],
 r:[['יֹאמַר','il dira',H('[וַ]יֹּאמֶר')+' et il dit : on raconte'],['יֵלֵךְ','il ira',H('[וַ]יֵּלֶךְ')+' et il alla'],['אָהַבְתָּ','tu as aimé',H('[וְ]אָהַבְתָּ')+' et tu aimeras : on commande'],['שָׁמְרוּ','ils ont gardé',H('[וְ]שָׁמְרוּ')+' et ils garderont']],
 n:'Le signe pour le récit : '+H('[וַ]')+' avec un « a », suivi d’un point dans la lettre d’après. Devant '+H('א')+', il devient '+H('וָ')+'.',
 ask:'Ce verbe se lit-il au passé ou au futur ?',o:['Au passé','Au futur'],q:x=>x.m[0]==='V'&&x.pre===1&&!x.suf?{w:'Au passé',q:'Au futur'}[x.m[2]]:null},
{id:'ordre',g:'Les verbes',t:'L’ordre et l’infinitif',d:'Garde ! et garder',
 p:['L’ordre ressemble au futur, sans sa première lettre. L’infinitif, « garder », porte le plus souvent un '+H('[לִ]')+' devant.'],
 r:[['שְׁמֹר','garde !','à un homme'],['שִׁמְרִ[י]','garde !','à une femme'],['שִׁמְר[וּ]','gardez !','à plusieurs'],['[לִ]שְׁמֹר','garder, pour garder','infinitif'],['[בְּ]שׇׁמְרִי','quand je garde','l’infinitif avec '+H('בְּ')+' se traduit par « quand »']],
 n:'Pour interdire, on ne se sert pas de l’ordre mais du futur : '+H('אַל תִּירָא')+' ne crains pas (maintenant), '+H('לֹא תִּרְצָח')+' tu n’assassineras pas (jamais). Et '+H('לֵאמֹר')+', très fréquent, est l’infinitif de « dire » : il annonce une parole, comme deux points.',
 ask:'Ordre, infinitif ou futur ?',o:['Ordre','Infinitif','Futur'],q:x=>x.m[0]==='V'&&!x.suf?{v:'Ordre',c:'Infinitif',i:'Futur'}[x.m[2]]:null},
{id:'binyan',g:'Les verbes',t:'Les moules du verbe (binyanim)',d:'Manger, être mangé, faire manger',
 p:['La même racine change de sens selon son moule, le binyan. En voici cinq à reconnaître. Les deux autres, poual et houfal, sont les passifs du piel et du hifil.'],
 r:[['אָכַל','paal : manger','L’action simple. Le plus fréquent.'],['[נֶ]אֱכַל','nifal : être mangé','Souvent le passif. Un '+H('נ')+' devant au passé.'],['דִּ[בֶּ]ר','piel : parler','Un point dans la lettre du milieu, quand elle peut le porter.'],['[הֶ]אֱכִיל','hifil : faire manger','Un '+H('ה')+' devant au passé, souvent « faire faire ».'],['[הִתְ]הַלֵּךְ','hitpael : aller et venir',H('הִתְ')+' devant, souvent une action sur soi-même.']],
 n:'Au futur, le '+H('ה')+' disparaît, mais une voyelle le trahit : '+H('[יַ]אֲכִיל')+' il fera manger, avec un « a ».',
 ask:'Quel est le moule de ce verbe ?',o:['Paal','Nifal','Piel','Hifil','Hitpael'],q:x=>x.m[0]==='V'?{q:'Paal',N:'Nifal',p:'Piel',h:'Hifil',t:'Hitpael'}[x.m[1]]:null},
{id:'racines',g:'Les verbes',t:'Quand une lettre disparaît',d:'Retrouver le verbe derrière la forme',
 p:['Beaucoup de verbes très fréquents perdent une lettre de leur racine. C’est la principale raison pour laquelle un mot connu devient méconnaissable.'],
 r:[['נָתַן','donner',H('יִתֵּן')+' il donnera : le '+H('נ')+' tombe, un point le remplace'],['יָשַׁב','s’asseoir, habiter',H('וַיֵּשֶׁב')+' et il habita : le '+H('י')+' de la racine tombe'],['הָלַךְ','aller',H('לֵךְ')+' va ! : le '+H('ה')+' tombe'],['לָקַח','prendre',H('וַיִּקַּח')+' et il prit : le '+H('ל')+' tombe'],['הָיָה','être',H('וַיְהִי')+' et il fut : le '+H('ה')+' final tombe'],['רָאָה','voir',H('וַיַּרְא')+' et il vit : le '+H('ה')+' final tombe'],['בּוֹא','venir',H('בָּא')+' il vint : le '+H('ו')+' du milieu disparaît'],['קוּם','se lever',H('וַיָּקׇם')+' et il se leva : le '+H('ו')+' du milieu disparaît']],
 n:'S’il ne reste que deux lettres, essaie d’ajouter '+H('נ')+' ou '+H('י')+' au début, '+H('ו')+' au milieu, ou '+H('ה')+' à la fin. Autre piège : le '+H('י')+' du début devient souvent '+H('וֹ')+', comme '+H('יָצָא')+' sortir, '+H('הוֹצִיא')+' faire sortir.',
 ask:'De quel verbe vient ce mot ?',o:null,q:x=>{if(x.m[0]!=='V')return null;const L=cons(LEX[x.i][1]).replace(/[ךםןףץ]/g,c=>'כמנפצ'['ךםןףץ'.indexOf(c)]),w=cons(x.raw).replace(/[ךםןףץ]/g,c=>'כמנפצ'['ךםןףץ'.indexOf(c)]);return L.length===3&&LEX[x.i][4]>25&&[...w].reduce((k,c)=>k+(c===L[k]),0)<3?String(x.i):null}}
];
const LX=Object.fromEntries(LES.map(l=>[l.id,l]));
let LN=null,G=null;
const best=id=>(P.g?.[id]||[-1])[0],done=id=>best(id)>=6;
function info(v,j){const raw=v[2].split(' ')[j],ms=MOR[v[4][j]].split('/'),k=mainIx(ms),s=ms[ms.length-1];return{v,j,raw,mi:v[4][j],i:v[3][j],m:ms[k],pre:k,p0:ms[0],suf:k<ms.length-1?s:''}}
const bare=r=>plain(r).replace(/[\/־]/g,'');
// Mots utilisables : on écarte toute forme qui, dans le livre, admet deux réponses différentes.
const POOL={};
function pool(l){const b=PAR[par][2],key=l.id+b;if(!POOL[key]){const a=new Map;for(const v of T[b])for(let j=0;j<v[3].length;j++){const r=l.q(info(v,j));if(r==null)continue;const f=bare(v[2].split(' ')[j]);const s=a.get(f);s?s.add(r):a.set(f,new Set([r]))}
    POOL[key]=a}
  const a=POOL[key],by=(vs)=>{const o={};for(const v of vs)for(let j=0;j<v[3].length;j++){const x=info(v,j),r=l.q(x);if(r==null||a.get(bare(x.raw)).size>1)continue;x.r=r;(o[r]??=[]).push(x)}return o};
  const here=by(verses(par)),all=by(T[b]);for(const r in all)if((here[r]||[]).length<3)here[r]=[...(here[r]||[]),...shuf(all[r]).slice(0,6)];return here}
function pickQ(l,n){const o=pool(l),ks=shuf(Object.keys(o)),out=[],used=new Set;ks.forEach(k=>shuf(o[k]));let turn=0;
  while(out.length<n&&turn<n*30){const k=ks[turn++%ks.length],x=o[k].pop();if(!x)continue;const f=bare(x.raw);if(used.has(f))continue;used.add(f);out.push(x)}return shuf(out)}
const lesBtn=l=>`<button class="lx" data-les="${l.id}"><span><b>${l.t}</b><span class="soft small">${l.d}</span></span><span class="small" style="font-weight:600;color:var(${done(l.id)?'--ok':'--soft'})">${best(l.id)<0?'':done(l.id)?'Acquis':best(l.id)+' sur 8'}</span></button>`;
function keys(){const n=LES.filter(l=>done(l.id)).length,nx=LES.find(l=>!done(l.id));
  main.innerHTML=`<div class="wrap"><h2>Grammaire</h2><p class="soft" style="margin:6px 0 14px">${LES.length} leçons courtes, à suivre dans l’ordre ou selon tes besoins. Chacune finit par 8 questions sur de vrais mots de la Torah.</p>
  <div class="card"><p style="margin-bottom:10px"><b>${pl(n,'leçon acquise','leçons acquises')} sur ${LES.length}</b></p><div class="bar"><i style="width:${n/LES.length*100}%"></i></div>${nx?`<button class="go" style="margin-top:16px" data-les="${nx.id}">${n||best(nx.id)>=0?'Continuer':'Commencer'} : ${nx.t}</button>`:''}</div>
  ${['Les noms','Les verbes'].map(g=>`<section style="margin-top:28px"><h3>${g}</h3>${LES.filter(l=>l.g===g).map(lesBtn).join('')}</section>`).join('')}</div>`}
function lesson(){const l=LX[LN],k=LES.indexOf(l),nx=LES[k+1],o=pool(l),ex=[];
  const ks=l.o?l.o.filter(r=>o[r]?.length):shuf(Object.keys(o)).slice(0,4);for(const r of ks.slice(0,6)){const x=o[r].find(x=>!ex.some(y=>y.i===x.i))||o[r][0];if(x)ex.push(x)}main._ex=ex;
  main.innerHTML=`<div class="wrap"><button class="chip" data-v="keys">‹ Grammaire</button><h2 style="margin:16px 0 10px;font-size:28px">${l.t}</h2>${l.p.map(p=>`<p class="gp">${p}</p>`).join('')}
  <div style="margin:14px 0">${l.r.map(([h,a,b])=>`<div class="k"><span class="kh">${H(h)}</span><p><b>${a}</b><br><span class="soft">${b}</span></p></div>`).join('')}</div>
  <div class="card gp">${l.n}</div>
  <section style="margin-top:26px"><h3>Dans le texte</h3><p class="soft small">${PAR[par][0]} d’abord, sinon ailleurs dans ${BF[PAR[par][2]]}. Touche un mot pour l’ouvrir.</p>${ex.map((x,n)=>`<button class="lx" data-ex="${n}"><span><b>${l.o?x.r:esc(LEX[x.i][2])}</b><span class="soft small">${esc(hint(x.raw,x.mi,x.i))} · ${x.v[0]}:${x.v[1]}</span></span><span class="he">${bare(x.raw)}</span></button>`).join('')}</section>
  <div class="row" style="margin-top:22px"><button class="go" data-act="gstart">M’exercer (8 questions)</button>${nx?`<button class="alt" data-les="${nx.id}">Leçon suivante</button>`:''}</div></div>`}
function gstart(){G={l:LX[LN],q:pickQ(LX[LN],8),p:0,ok:0,bad:[]};view='gq';render();main.scrollTop=0}
function gopts(x){const l=G.l;if(!l.o){const c=shuf(Object.keys(pool(l)).filter(r=>r!==x.r&&LEX[+r][2]!==LEX[x.i][2])).slice(0,3);return shuf([x.r,...c])}
  if(l.o.length<=4)return l.o;let c=l.o.filter(r=>r!==x.r);if(l.id==='futur')c=c.filter(r=>!(x.r==='tu'&&r==='elle')&&!(x.r==='elle'&&r==='tu'));c=shuf(c).slice(0,3);return l.o.filter(r=>r===x.r||c.includes(r))}
function gq(){if(!G)return keys();if(G.p>=G.q.length)return gend();const x=G.q[G.p],l=G.l;x.op??=gopts(x);
  main.innerHTML=`<div class="wrap ses"><div class="row" style="flex-wrap:nowrap"><button class="small soft" data-les="${l.id}">Quitter</button><div class="bar" style="flex:1"><i style="width:${G.p/G.q.length*100}%"></i></div></div>
  <div class="face"><p>${l.ask}</p><div class="he">${bare(x.raw)}</div>${l.o?`<p>${esc(LEX[x.i][2])}</p>`:''}</div>${ctxHtml([x.v,x.j])}
  <div class="opts"${x.op.length>3||x.op.length===2?' style="grid-template-columns:1fr 1fr"':''}>${x.op.map((r,n)=>`<button data-go="${n}"${l.o?'':' class="he"'}>${l.o?r:LEX[+r][1]}</button>`).join('')}</div><div id="fb"></div></div>`;main.scrollTop=0}
function gans(b){const x=G.q[G.p];if(x.done)return;x.done=1;const r=x.op[+b.dataset.go],ok=r===x.r;ok?G.ok++:G.bad.push(x);
  main.querySelectorAll('[data-go]').forEach(c=>{if(x.op[+c.dataset.go]===x.r)c.classList.add('good');else if(c===b)c.classList.add('bad')});
  const nm=G.l.o?x.r:LEX[x.i][1]+', '+LEX[x.i][2];
  $('#fb').innerHTML=`<p style="font-weight:700;color:var(${ok?'--ok':'--red'})" role="status">${ok?'Exact':'C’était : '+esc(nm)}</p>${partsHtml(x.raw,x.mi,x.i)}<button class="go" style="width:100%" data-act="gnext">Continuer</button>`;
  $('#fb [data-act]').focus({preventScroll:true});$('#fb').scrollIntoView({block:'nearest'})}
function gend(){const l=G.l,n=G.q.length,s=n?Math.round(G.ok/n*8):0;if(!G.saved){G.saved=1;P.g??={};if(s>=best(l.id)){P.g[l.id]=[s,Date.now()];save()}}
  const nx=LES[LES.indexOf(l)+1];main._ex=G.bad;
  main.innerHTML=`<div class="wrap"><h2>${G.ok} sur ${n}${s>=6?' : leçon acquise':''}</h2><p style="margin:8px 0 16px">${s>=6?'Tu peux passer à la suite.':'Relis la leçon puis réessaie : elle est acquise à partir de 6 bonnes réponses. Les questions changent à chaque fois.'}</p>
  <div class="row">${s>=6&&nx?`<button class="go" data-les="${nx.id}">Suivante : ${nx.t}</button>`:`<button class="go" data-les="${l.id}">Relire la leçon</button>`}<button class="alt" data-act="gstart">Refaire 8 questions</button></div>
  ${G.bad.length?`<section style="margin-top:24px"><h3>À revoir</h3>${G.bad.map((x,k)=>`<button class="lx" data-ex="${k}"><span><b>${l.o?x.r:esc(LEX[x.i][2])}</b><span class="soft small">${esc(hint(x.raw,x.mi,x.i))}</span></span><span class="he">${bare(x.raw)}</span></button>`).join('')}</section>`:''}</div>`}
// Leçons utiles pour comprendre une forme précise, affichées sur la fiche d'un mot.
function rules(mi){const ms=MOR[mi].split('/'),k=mainIx(ms),m=ms[k],suf=k<ms.length-1,r=[];if(m.startsWith('VA'))return r; // araméen : autre conjugaison

  if(m[0]==='V'){r.push({p:'passe',i:'futur',r:'present',s:'present',w:'vav',q:'vav',v:'ordre',c:'ordre',a:'ordre',j:'futur',h:'futur'}[m[2]],'binyan')}
  if(m[0]==='N'&&m[1]==='c'){r.push(suf?'possession':m[4]==='c'?'construit':m[3]==='s'?'genre':'nombre')}
  if(m[0]==='A'&&m[1]==='a')r.push('adjectif');if(k>0&&m[0]!=='V')r.push('prefixes');
  return[...new Set(r.filter(Boolean))].slice(0,2)}
const rulesHtml=mi=>{const r=rules(mi);return r.length?`<p class="soft small" style="margin-bottom:6px">Comprendre cette forme</p><div class="row" style="margin-bottom:14px">${r.map(id=>`<button class="chip" data-les="${id}">${LX[id].t}</button>`).join('')}</div>`:''};

/* ---------- navigation ---------- */
const V={find,home,read,chap,learn,lex,keys,level,lesson,gq,quiz};
function render(){V[view]();nav()}
function nav(){document.querySelectorAll('#nav button').forEach(b=>{const on=b.dataset.v===(['read','level','chap'].includes(view)?'home':view==='lesson'||view==='gq'?'keys':view==='quiz'?'learn':view==='find'?'lex':view);on?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')})}
function go(v){if(BACK&&v!=='read'){({par,ali}=BACK);BACK=null}if(!BACK)HIT=null;
  if(v==='learn'&&S?.q[S.p]?.done)S.p++;if(v==='quiz'&&Q?.q[Q.p]?.done)Q.p++;view=v;render();main.scrollTop=0;if(!BACK)ls.set('ui',{view:v==='level'||v==='chap'?'home':v==='lesson'?'keys':v==='quiz'?'learn':v,par,ali,wk:thisWeek().p[0]})}
async function setPar(p){await book(PAR[p][2]);par=p;ali=0;S=null;Q=null;ls.set('ui',{view,par,ali,wk:thisWeek().p[0]})}
const opt=()=>ls.set('opt',O);
const keep=f=>{const y=main.scrollTop;f();render();main.scrollTop=y};
document.addEventListener('click',async e=>{if(e.target===dlg)return dlg.close();const b=e.target.closest('button');if(!b||!LEX)return;const d=b.dataset;
  if('close'in d)return dlg.close();
  if(d.say)return say(d.t,+d.say);
  if(d.set){const n=+d.set,i=+d.i;n===9?put(i,9,0):put(i,0,today());dlg.close();if(S&&view==='learn'||view==='gq'||view==='lesson')return;const y=main.scrollTop;view==='lex'?lexList():render();main.scrollTop=y;return}
  if(d.les){if(dlg.open)dlg.close();LN=d.les;return go('lesson')}
  if(d.ex){const x=main._ex[+d.ex];return card(x.i,x.raw,x.mi,[PAR[par][2],x.v[0],x.v[1],x.j])}
  if(d.go)return gans(b);
  if(d.qa)return qans(b);
  if(d.qo){O[d.qo]=d.qo==='qn'?+d.qv:d.qv;opt();const y=main.scrollTop;quiz();main.scrollTop=y;return}
  if(d.sn){const[b,c,v,j]=d.sn.split(',').map(Number),V=T[b].find(x=>x[0]===c&&x[1]===v);return card(V[3][j],V[2].split(' ')[j],V[4][j],[b,c,v,j])}
  if(d.hv)return verseCard(...d.hv.split(',').map(Number));
  if(d.vn){const v=main._vs[+d.vn];return verseCard(main._b,v[0],v[1])}
  if(d.rf)return rashiFr(b);
  if(d.ex2)return explain(b);
  if(d.occ)return occOpen(+d.occ,d.t);
  if(d.fj){const o=R.list[+d.fj];return jump({...o,js0:o.js})}
  if(d.fs2){R.s=+d.fs2;R.b=-1;R.n=30;return found()}
  if(d.fb){R.b=+d.fb;R.n=30;return found()}
  if(d.fx){$('#fq').value=d.fx;return search(d.fx)}
  if(d.cs){C.s=+d.cs;C.b=-1;C.n=30;return occLoad()}
  if(d.cb){C.b=+d.cb;C.n=30;return occList(true)}
  if(d.cx){C.ex=d.cx==='1';C.n=30;return occList(true)}
  if(d.ref)return jump(C.list[+d.ref]);
  if(d.lem){if(d.t){const o=C?.r?.find(o=>o.js.some(j=>o.v[2].split(' ')[j]===d.t)),k=o?.js.find(j=>o.v[2].split(' ')[j]===d.t);if(o)return card(+d.lem,d.t,o.v[4][k],[o.b,o.v[0],o.v[1],k])}return card(+d.lem)}
  if(d.v)return go(d.v);
  if(d.ch){const[x,y]=d.ch.split(',').map(Number);return openChap(x,y,b)}
  if(d.hc){const[x,y]=d.hc.split(',').map(Number);return openChap(x,y,null).then(()=>{const e=$('#hvc details');if(e)e.open=true})}
  if(d.act==='nkgo')return openChap(+$('#nkb').value,+$('#nkc').value,b);
  if(d.ali){ali=+d.ali;return go('read')}
  if(d.w){const[n,j]=d.w.split(',').map(Number),v=main._vs[n];b.classList.add('on');return card(v[3][j],v[2].split(' ')[j],v[4][j],[main._b,v[0],v[1],j])}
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
    case'qweek':O.qs='all';opt();return qstart();
    case'qstart':return qstart();
    case'qnext':Q.p++;return Q.p>=Q.q.length?qend():qstep();
    case'qquit':Q=null;return go('quiz');
    case'gstart':return gstart();
    case'gnext':G.p++;return gq();
    case'show':{const s=S.q[S.p];$('#fb').innerHTML=`<p style="font-size:22px;font-weight:700;text-align:center">${esc(LEX[s.i][2])}</p>${s.raw?partsHtml(s.raw,s.mi,s.i):''}<div class="two"><button class="alt" data-act="no">À revoir</button><button class="go" data-act="yes">Je savais</button></div>`;return}
    case'yes':grade(true);S.p++;return step();
    case'no':grade(false);S.p++;return step();
    case'skip':{const i=S.q[S.p].i;put(i,9,0);S.skip.add(i);S.q=S.q.filter((s,k)=>k<S.p||s.i!==i);return step()}
    case'quit':S=null;return go('home');
    case'fmore':R.n+=60;return found();
    case'back':return goBack();
    case'cmore':C.n+=60;return occList(true);
    case'more':F.n+=60;return lexList();
    case'copy':{const t=JSON.stringify(P);try{await navigator.clipboard.writeText(t);$('#mv').innerHTML='<p style="margin-top:8px">Progression copiée. Sur l’autre appareil, touche « Reprendre une progression » et colle.</p>'}catch{$('#mv').innerHTML='<p style="margin:8px 0">Sélectionne tout ce texte et copie-le :</p><textarea id="mt" readonly rows="4" style="width:100%;font-size:16px"></textarea>';$('#mt').value=t;$('#mt').select()}return}
    case'paste':$('#mv').innerHTML='<label for="mt" style="display:block;margin:8px 0">Colle ici la progression copiée. Elle s’ajoute à celle de cet appareil.</label><textarea id="mt" rows="4" style="width:100%;font-size:16px"></textarea><p><button class="go" data-act="paste2">Ajouter</button> <span id="me"></span></p>';$('#mt').focus();return;
    case'paste2':try{const q=JSON.parse($('#mt').value.trim()),w={};if(!q||typeof q.w!=='object')throw 0;const ok=new Set(LEX.map(L=>L[0]));for(const k in q.w){const a=q.w[k];if(ok.has(k)&&Array.isArray(a)&&a.length===3&&a.every(Number.isFinite))w[k]=a}
      const g={};for(const k in q.g||{})if(LX[k]&&Array.isArray(q.g[k])&&q.g[k].every(Number.isFinite))g[k]=q.g[k];
      if(!Object.keys(w).length&&!Object.keys(g).length)throw 0;merge({r:0,w,g,z:(Array.isArray(q.z)?q.z:[]).filter(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)&&a[2]>0)});save();render();$('#mv').innerHTML='<p style="margin-top:8px">Progression ajoutée.</p>'}catch{$('#me').textContent='Ce texte n’est pas une progression valide. Recopie-le en entier.'}return;
    case'reset':$('#rz').innerHTML='<b>Tout effacer, sans retour possible ?</b> <span class="row" style="margin-top:8px"><button class="go" style="background:light-dark(#c0271c,#a3261c)" data-act="reset2">Effacer</button><button class="alt" data-v="home">Annuler</button></span>';return;
    case'reset2':P={r:Date.now(),w:{},g:{},z:[]};save();return go('home')}});

(async()=>{try{
  const J=f=>fetch(f).then(r=>r.json());const[a,b,c]=await Promise.all([J('lexique.json'),J('morph.json'),J('parachiot.json')]);LEX=a;MOR=b;PAR=c.par;CAL=c.cal;for(const[k,f,s,,n]of c.nk){NCH[BK.length]=n;BK.push(k);BF.push(f);SEF.push(s)}
  LEX.forEach((L,i)=>{if(!L[5]){TOT+=L[4];if(L[3])(FAM[L[3]]??=[]).push(i)}});for(const k in FAM)FAM[k].sort((x,y)=>LEX[y][4]-LEX[x][4]);
  const u=ls.get('ui',{}),w=thisWeek().p[0];const same=u.wk===w&&PAR[u.par];par=same?u.par:w;
  await book(PAR[par][2]);ali=same?u.ali||0:0;view=same&&V[u.view]&&!['level','lesson','gq','quiz','chap'].includes(u.view)?u.view:'home';render();connect();needHv().then(()=>{if(view==='home'&&!dlg.open){const y=main.scrollTop;render();main.scrollTop=y}}).catch(()=>{});
 }catch(e){main.innerHTML='<div class="wrap"><h2>Le texte n’a pas pu être chargé</h2><p style="margin:8px 0 16px">Vérifie ta connexion, puis ferme et rouvre la page.</p></div>';console.error(e)}})();
}
