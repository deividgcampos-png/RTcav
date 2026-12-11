/* RTcav — núcleo: utilidades, armazenamento, estado, permissões, folhas, formulários, fotos, arquivos */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=(n,d=3)=>n==null||n===''||isNaN(n)?'':Number(n).toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
const nfx=(n,d=1)=>n==null||n===''||isNaN(n)?'':Number(n).toLocaleString('pt-BR',{maximumFractionDigits:d});
const num=v=>{const s=String(v??'').trim().replace(/\s/g,'').replace(',','.');if(!s)return null;const n=parseFloat(s);return isFinite(n)?n:null};
const pad=n=>String(n).padStart(2,'0'),pad3=n=>String(n).padStart(3,'0');
const nowStr=()=>{const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`};
const today=()=>nowStr().slice(0,10),hhmm=()=>nowStr().slice(11);
const fmtD=s=>s&&/^\d{4}-\d{2}-\d{2}/.test(s)?`${s.slice(8,10)}/${s.slice(5,7)}/${s.slice(0,4)}${s.length>10?' '+s.slice(11,16):''}`:(s||'');
const MESES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const fmtM=s=>s&&/^\d{4}-\d{2}/.test(s)?`${MESES[+s.slice(5,7)-1]}/${s.slice(0,4)}`:'';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const safe=s=>String(s||'CAV').replace(/[^A-Za-z0-9_.-]+/g,'_');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const LS={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const IN_FRAME=(()=>{try{return window.top!==window}catch(e){return true}})();
function cloneRec(o){if(o instanceof Blob)return o;if(Array.isArray(o))return o.map(cloneRec);if(o&&typeof o==='object'){const r={};for(const k in o)r[k]=cloneRec(o[k]);return r}return o}

/* ---------- permissões (versão do administrador; perfis entram depois) ---------- */
const ROLE='admin';
const PERM={admin:['*']};
const can=a=>{const p=PERM[ROLE]||[];return p.includes('*')||p.includes(a)};
const stamp=o=>{o.criado=o.criado||nowStr();o.por=o.por||ROLE;o.mod=nowStr();return o};

/* ---------- armazenamento (IndexedDB; memória como reserva) ---------- */
let DB=null;const STORES=['cavs','recs','projs','fichas','ativs','amostras','loggers'];
const DATA_STORES=['cavs','recs','projs','ativs','amostras','loggers'];
function openDB(){return new Promise((res,rej)=>{try{const r=indexedDB.open('mapa-trofico',3);r.onupgradeneeded=()=>{const d=r.result;for(const s of STORES)if(!d.objectStoreNames.contains(s))d.createObjectStore(s,{keyPath:'id'})};r.onsuccess=()=>{const d=r.result;d.onversionchange=()=>d.close();res(d)};r.onerror=()=>rej(r.error);r.onblocked=()=>toast('Feche as outras abas do app para atualizar os dados')}catch(e){rej(e)}})}
function idb(store,mode,fn){return new Promise((res,rej)=>{try{const t=DB.transaction(store,mode);const q=fn(t.objectStore(store));t.oncomplete=()=>res(q&&q.result);t.onerror=t.onabort=()=>rej(t.error||new Error('falha'))}catch(e){rej(e)}})}
function storeFail(e){$('#storeWarn').hidden=false;console.warn(e)}
async function dbPut(st,o){if(!DB)return;try{await idb(st,'readwrite',s=>s.put(o))}catch(e){storeFail(e);toast('Falha ao gravar no aparelho')}}
async function dbDel(st,id){if(!DB)return;try{await idb(st,'readwrite',s=>s.delete(id))}catch(e){storeFail(e)}}
async function dbAll(st){return DB?idb(st,'readonly',s=>s.getAll()):[]}
/* exclusão marcada: o registro some das listas mas continua guardado e pode ser restaurado */
async function softDel(st,o){o.del=true;o.delEm=nowStr();o.delPor=ROLE;await dbPut(st,o)}
async function undel(st,o){delete o.del;delete o.delEm;delete o.delPor;stamp(o);await dbPut(st,o)}
const AUTO=new Map();
function autosave(st,o,ms=500,after){clearTimeout(AUTO.get(o.id));AUTO.set(o.id,setTimeout(async()=>{AUTO.delete(o.id);stamp(o);await dbPut(st,o);after&&after()},ms))}
async function flushSave(st,o){clearTimeout(AUTO.get(o.id));AUTO.delete(o.id);stamp(o);await dbPut(st,o)}

/* ---------- estado ---------- */
const S={cavs:[],recs:[],projs:[],fichas:[],ativs:[],amostras:[],loggers:[],cur:null,view:'home',caveTab:'hist',osCur:null,osCamp:null,q:'',fOS:'',fFase:'',fRel:'',mxSc:'all',zoom:1,ar:false,arWhy:'verificando…',pick:null,lay:{rec:true,fau:true,col:true,log:true},mapAt:'all'};
const A=k=>S[k].filter(x=>!x.del);
const cav=()=>S.cavs.find(c=>c.id===S.cur&&!c.del)||null;
const cavById=id=>S.cavs.find(c=>c.id===id)||{};
const osById=id=>S.projs.find(p=>p.id===id)||null;

/* ---------- avisos e confirmações ---------- */
let tT;function toast(m){const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(tT);tT=setTimeout(()=>e.classList.remove('on'),2800)}
function ask(msg,yes='Confirmar'){return new Promise(res=>{$('#dlgT').textContent=msg;$('#dlgYes').textContent=yes;$('#dlg').hidden=false;$('#dlgYes').focus();const done=v=>{$('#dlg').hidden=true;$('#dlgYes').onclick=$('#dlgNo').onclick=null;res(v)};$('#dlgYes').onclick=()=>done(true);$('#dlgNo').onclick=()=>done(false)})}
const URLS=new Map();
function burl(k,b){if(!b)return'';const o=URLS.get(k);if(o&&o.b===b)return o.u;if(o)URL.revokeObjectURL(o.u);const u=URL.createObjectURL(b);URLS.set(k,{b,u});return u}

/* ---------- botão voltar do Android (só no app instalado, fora do Claude) ---------- */
/* histórico do Android: cada tela ou folha aberta ganha uma entrada; o "voltar" do sistema fecha a de cima.
   history.back() é assíncrono: uma entrada pedida enquanto um "voltar" ainda está pendente fica na fila (NAV.q). */
const NAV={skip:0,q:0};
function navPush(){if(IN_FRAME)return;if(NAV.skip>0){NAV.q++;return}try{history.pushState({rt:1},'')}catch(e){}}
function navPop(n=1){if(IN_FRAME||n<1)return;const k=Math.min(n,NAV.q);NAV.q-=k;n-=k;if(!n)return;try{NAV.skip++;history.go(-n)}catch(e){NAV.skip=Math.max(0,NAV.skip-1)}}
function navPopSilently(){navPop(1)}
window.addEventListener('popstate',()=>{if(NAV.skip>0){NAV.skip--;if(!NAV.skip&&NAV.q){const n=NAV.q;NAV.q=0;for(let i=0;i<n;i++)try{history.pushState({rt:1},'')}catch(e){}}return}onBack()});

/* ---------- folhas (telas cheias empilháveis) ---------- */
const XSVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const SH=[];
function openSheet({title,sub='',color,body,foot,right='',top=''}){
 const el=document.createElement('div');el.className='sheet';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');
 el.innerHTML=`<header><button class="ib" data-x aria-label="Fechar">${XSVG}</button><div class="hx"><h2></h2><div class="sub"></div></div>${right}</header>${top}<div class="body"><div class="bin">${body}</div></div>${foot?`<footer>${foot}</footer>`:''}`;
 el.querySelector('h2').textContent=title;el.querySelector('.sub').textContent=sub;if(color)el.style.setProperty('--c',color);
 document.body.append(el);SH.push(el);el._dirty=false;navPush();
 el.close=async(force,fromBack)=>{if(!force&&el._dirty&&!await ask('Descartar as alterações desta tela?','Descartar')){if(fromBack)navPush();return false}el.onClose&&el.onClose();el.remove();const i=SH.indexOf(el);if(i>=0)SH.splice(i,1);if(!fromBack)navPopSilently();return true};
 el.querySelector('[data-x]').onclick=()=>el.close();
 return el;
}

/* ---------- formulários declarativos ---------- */
let FID=0;
function chipsH(name,opts,val,multi,k,extra=''){return opts.map(o=>{const v=o.v??o,l=o.l??o,on=multi?(val||[]).includes(v):val===v;return `<label class="chip"><input type="${multi?'checkbox':'radio'}" name="${esc(name)}" value="${esc(v)}"${k?` data-k="${k}"`:''} ${extra}${on?' checked':''}><span>${o.c?`<i style="--c:${o.c}"></i>`:''}${esc(l)}</span></label>`}).join('')}
function fieldH(f,o){
 const v=o[f.k],id='fx'+(++FID),lab=`<label class="f" for="${id}">${esc(f.l)}</label>`;
 switch(f.t){
  case'one':return `<span class="f">${esc(f.l)}</span><div class="chips">${chipsH(id,f.o,v||'',false,f.k,f.req?'data-req="1"':'')}</div>`;
  case'many':return `<span class="f">${esc(f.l)}</span><div class="chips">${chipsH(id,f.o,v||[],true,f.k)}</div>`;
  case'area':return lab+`<textarea class="t" id="${id}" data-k="${f.k}" rows="${f.rows||3}"${f.ph?` placeholder="${esc(f.ph)}"`:''}>${esc(v||'')}</textarea>`;
  case'num':return lab+`<input class="t" id="${id}" data-k="${f.k}" data-num="1" inputmode="decimal" autocomplete="off" value="${v==null?'':esc(String(v).replace('.',','))}"${f.ph?` placeholder="${esc(f.ph)}"`:''}>`;
  case'date':return lab+`<input class="t" id="${id}" type="date" data-k="${f.k}" value="${esc(v||'')}">`;
  case'time':return `<div class="fl">${lab}<button type="button" class="lnk" data-now="${f.k}">agora</button></div><input class="t" id="${id}" type="time" data-k="${f.k}" value="${esc(v||'')}">`;
  case'sel':return lab+`<select class="t" id="${id}" data-k="${f.k}">${f.o.map(x=>`<option value="${esc(x.v??x)}"${(x.v??x)===(v??'')?' selected':''}>${esc(x.l??x)}</option>`).join('')}</select>`;
  default:return lab+`<input class="t" id="${id}" data-k="${f.k}" autocomplete="off" value="${esc(v||'')}"${f.list?` list="${f.list}"`:''}${f.ph?` placeholder="${esc(f.ph)}"`:''}>`;
 }
}
const fieldsH=(fs,o)=>{let h='',buf=[];const fl=()=>{if(buf.length){h+=`<div class="g2">${buf.map(x=>`<div>${x}</div>`).join('')}</div>`;buf=[]}};for(const f of fs){if(f.half)buf.push(fieldH(f,o));else{fl();h+=fieldH(f,o)}}fl();return h};
/* liga um formulário a um objeto (ou a uma função que devolve o objeto); escolha única desmarca com novo toque */
function bindForm(root,ob,onChange){
 const O=()=>typeof ob==='function'?ob():ob;
 root.addEventListener('pointerdown',e=>{const l=e.target.closest('.chip');if(l){const i=l.querySelector('input');i.dataset.was=i.checked?'1':''}});
 root.addEventListener('click',e=>{
  const i=e.target.closest('.chip input[type=radio]');
  if(i){const was=i.dataset.was==='1';i.dataset.was='';if(was&&!i.dataset.req){i.checked=false;i.dispatchEvent(new Event('change',{bubbles:true}))}}
  const nb=e.target.closest('[data-now]');
  if(nb&&root.contains(nb)){const o=O();if(!o)return;const k=nb.dataset.now;o[k]=hhmm();const inp=root.querySelector(`input[data-k="${k}"]`);if(inp)inp.value=o[k];onChange&&onChange(k)}
 });
 root.addEventListener('change',e=>{const t=e.target,k=t.dataset.k,o=O();if(!k||!o)return;if(t.type==='radio')o[k]=t.checked?t.value:'';else if(t.type==='checkbox'){const s=new Set(o[k]||[]);t.checked?s.add(t.value):s.delete(t.value);o[k]=[...s]}else o[k]=t.dataset.num?num(t.value):t.value;onChange&&onChange(k)});
 root.addEventListener('input',e=>{const t=e.target,k=t.dataset.k,o=O();if(!k||!o||t.type==='radio'||t.type==='checkbox'||t.tagName==='SELECT')return;o[k]=t.dataset.num?num(t.value):t.value;onChange&&onChange(k)});
}

/* ---------- fotos ---------- */
async function shrink(f,max=1920,q=.82){const bmp=await createImageBitmap(f);const s=Math.min(1,max/Math.max(bmp.width,bmp.height));const cv=document.createElement('canvas');cv.width=Math.round(bmp.width*s);cv.height=Math.round(bmp.height*s);cv.getContext('2d').drawImage(bmp,0,0,cv.width,cv.height);if(bmp.close)bmp.close();return new Promise((res,rej)=>cv.toBlob(b=>b?res(b):rej(new Error('toBlob')),'image/jpeg',q))}
let PHOTO=null;
function pickPhotos(arr,done,cam){PHOTO={arr,done};$(cam?'#inCam':'#inGal').click()}
async function onPhotoFiles(files){const p=PHOTO;PHOTO=null;if(!p||!files.length)return;for(const f of files){try{p.arr.push(await shrink(f))}catch(e){p.arr.push(f)}}p.done&&p.done()}
function fotosH(arr,key){return `<div class="fotos">${arr.map((b,i)=>`<div class="foto"><img src="${burl(key+'-'+i+'-'+b.size,b)}" alt="Foto ${i+1}"><button type="button" data-rmf="${i}" aria-label="Remover foto ${i+1}">✕</button></div>`).join('')||'<p class="mute" style="grid-column:1/-1;margin:0">Nenhuma foto.</p>'}</div><div class="row2"><button type="button" class="btn" data-ph="cam">Fotografar</button><button type="button" class="btn" data-ph="gal">Da galeria</button></div>`}
function bindFotos(box,getArr,rerender,dirty){box.addEventListener('click',e=>{const rm=e.target.closest('[data-rmf]');if(rm){getArr().splice(+rm.dataset.rmf,1);dirty();rerender();return}const ph=e.target.closest('[data-ph]');if(ph)pickPhotos(getArr(),()=>{dirty();rerender()},ph.dataset.ph==='cam')})}
const posH=r=>`<div class="posrow"><span>${r.px!=null?`Marcada (x ${nf(r.px*100,0)}%, y ${nf(r.py*100,0)}%)`:'Não marcada'}</span><button type="button" class="btn" data-a="pos">${r.px!=null?'Remarcar':'Marcar na planta'}</button></div>`;

/* ---------- marcar posição na planta (genérico) ---------- */
function pickOnMap(xy,color,cb,cavId){
 const c=cavId?cavById(cavId):cav();if(!c||!c.planta){toast('Carregue a planta baixa da cavidade (aba Cadastro)');return}
 const hidden=[...$$('.sheet')].filter(s=>!s.hidden);hidden.forEach(s=>s.hidden=true);
 S.pick={xy:xy||null,tmp:null,color:color||'#FFD9A3',cb,hidden,prevView:S.view,prevTab:S.caveTab,prevCur:S.cur};
 S.cur=c.id;S.caveTab='planta';navPush();go('cave',true);
}
function endPick(ok,fromBack){const p=S.pick;if(!p)return;S.pick=null;if(!fromBack)navPopSilently();S.caveTab=p.prevTab;S.cur=p.prevCur;go(p.prevView,true);p.hidden.forEach(s=>s.hidden=false);if(ok&&p.tmp)p.cb([+p.tmp[0].toFixed(4),+p.tmp[1].toFixed(4)])}

/* ---------- arquivos ---------- */
const DLP=(window.claude&&typeof window.claude.use==='function')?Promise.resolve(window.claude.use('downloads')).catch(()=>null):Promise.resolve(null);
async function saveFile(name,data){
 const dl=await DLP;
 if(dl){try{await dl.save({filename:name,data});toast('Arquivo salvo: '+name)}catch(e){const c=e&&e.code;if(c==='declined')return;toast(c==='host_unavailable'?'Este app não salva arquivos; abra no navegador':'Não foi possível salvar ('+(c||e.message||e)+')')}return}
 const b=data instanceof Blob?data:new Blob([data]),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},5000);toast('Arquivo gerado: '+name);
}
const cq=v=>{v=v==null?'':Array.isArray(v)?v.join(' | '):String(v);return /[;"\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
const cn=(v,k=3)=>v==null||v===''||isNaN(v)?'':Number(v).toFixed(k).replace('.',',');
const toCSV=(H,rows)=>'﻿'+[H.join(';'),...rows.map(r=>r.map(cq).join(';'))].join('\r\n');
async function saveCSV(name,H,rows){if(!rows.length){toast('Nada para exportar nesta abrangência');return}await saveFile(name,new Blob([toCSV(H,rows)],{type:'text/csv'}))}
function printHTML(html){if(IN_FRAME){toast('A impressão só funciona no app instalado (no Chrome: Imprimir > Salvar como PDF)');return}$('#printArea').innerHTML=html;setTimeout(()=>{try{window.print()}catch(e){toast('Não foi possível abrir a impressão')}},60)}

/* ---------- geometria ---------- */
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],scl=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],vlen=a=>Math.hypot(a[0],a[1],a[2]),nrm=a=>scl(a,1/(vlen(a)||1)),dist=(a,b)=>vlen(sub(a,b));
function measure(P,closed){let L=0;for(let i=1;i<P.length;i++)L+=dist(P[i-1],P[i]);if(!closed)return{len:L};if(P.length<3)return{area:0,perim:P.length===2?2*L:0};const o=P[0];let s=[0,0,0];for(let i=0;i<P.length;i++)s=add(s,cross(sub(P[i],o),sub(P[(i+1)%P.length],o)));return{area:vlen(s)/2,perim:L+dist(P[P.length-1],P[0])}}
/* latitude/longitude (WGS84 ≈ SIRGAS 2000) para UTM */
function toUTM(lat,lon){const a=6378137,f=1/298.257222101,k0=.9996,e2=f*(2-f),ep2=e2/(1-e2),zone=Math.floor((lon+180)/6)+1,lon0=(zone-1)*6-180+3,phi=lat*Math.PI/180,lam=(lon-lon0)*Math.PI/180,N=a/Math.sqrt(1-e2*Math.sin(phi)**2),T=Math.tan(phi)**2,C=ep2*Math.cos(phi)**2,Aa=Math.cos(phi)*lam,M=a*((1-e2/4-3*e2**2/64-5*e2**3/256)*phi-(3*e2/8+3*e2**2/32+45*e2**3/1024)*Math.sin(2*phi)+(15*e2**2/256+45*e2**3/1024)*Math.sin(4*phi)-(35*e2**3/3072)*Math.sin(6*phi));let E=k0*N*(Aa+(1-T+C)*Aa**3/6+(5-18*T+T*T+72*C-58*ep2)*Aa**5/120)+500000,No=k0*(M+N*Math.tan(phi)*(Aa*Aa/2+(5-T+9*C+4*C*C)*Aa**4/24+(61-58*T+T*T+600*C-330*ep2)*Aa**6/720));if(lat<0)No+=10000000;return{E:Math.round(E),N:Math.round(No),zona:zone+(lat<0?'S':'N')}}

const ICON_CAVE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 20h20M4 20c0-8 3.6-14 8-14s8 6 8 14M9 20c0-3 1.3-5 3-5s3 2 3 5"/></svg>';
const ICON_LOCK='<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>';
const CAVE_ART='<svg class="art" viewBox="0 0 160 90" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 84h148M18 84c0-40 26-68 62-68s62 28 62 68"/><path d="M52 74l12-14 22 4 14 10-20 6z" stroke="#FFD9A3" fill="#FFD9A322"/><g fill="#FFD9A3" stroke="none"><circle cx="52" cy="74" r="4"/><circle cx="64" cy="60" r="4"/><circle cx="86" cy="64" r="4"/><circle cx="100" cy="74" r="4"/><circle cx="80" cy="80" r="4"/></g></svg>';
