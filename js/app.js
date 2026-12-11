/* RTcav — navegação, ações, planta, aferição, backup, migração dos dados antigos, exemplo e início */
const NAVS=[];             /* telas para onde o "voltar" retorna (uma entrada de histórico para cada) */
let PLANTA_FOR=null;     /* cavidade que vai receber a próxima planta escolhida */
function go(v,noPush){
 if(v==='cave'&&!cav())v='home';
 if(!noPush&&v!==S.view){
  if(v==='home'){const n=NAVS.length;NAVS.length=0;navPop(n)}
  else{NAVS.push(S.view);navPush()}
 }
 S.view=v;for(const k of ['home','cave','os','campo','mais'])$('#v-'+k).hidden=k!==v;
 renderAll();if(!S.pick)window.scrollTo(0,0);
}
function popView(){const v=NAVS.pop();if(v==='os:list'){S.osCur=null;renderAll();window.scrollTo(0,0);return}go(v||'home',true)}
function back(){if(NAVS.length)navPop(1);popView()}
function onBack(){
 if(!$('#dlg').hidden){$('#dlgNo').click();navPush();return}
 if(!$('#ar').hidden){$('#arCancel').click();navPush();return}
 if(S.pick){endPick(false,true);return}
 if(!$('#ficha').hidden){closeRec(false,true);return}
 const top=SH.filter(s=>!s.hidden).pop();if(top){top.close(false,true);return}
 popView();
}
function renderAll(){
 const v=S.view;
 if(v==='home')renderHome();else if(v==='cave')renderCave();else if(v==='os')renderOS();else if(v==='campo')renderCampo();else renderMais();
 $$('nav.tabs [data-tab]').forEach(b=>b.dataset.tab===(v==='cave'?'home':v)?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 document.body.classList.toggle('picking',!!S.pick);updFab();
}
function updFab(){let l='';if(!S.pick){if(S.view==='home'&&can('cav.create'))l='Cavidade';else if(S.view==='os'&&!S.osCur&&can('os.edit'))l='OS'}$('#fab').hidden=!l;$('#fabL').textContent=l}
function updDL(){const m=new Map();for(const p of A('projs'))for(const a of p.alvos||[])if(a.m&&!m.has(a.m))m.set(a.m,[a.o,a.f].filter(Boolean).join(' · '));$('#dlAlvos').innerHTML=[...m].map(([k,v])=>`<option value="${esc(k)}">${esc(v)}</option>`).join('')}
function updAR(){const p=$('#arPill');p.textContent=S.ar?'RA disponível':'Sem RA';p.dataset.ok=S.ar?'1':'0'}
function openCave(id){S.cur=id;LS.set('mt-cur',id);S.caveTab='hist';S.zoom=1;S.mapAt='all';S.histAll=false;if(S.view==='cave'){renderAll();window.scrollTo(0,0)}else go('cave')}

/* ---------- nova cavidade ---------- */
function openCavNew(){
 const last=[...A('cavs')].sort((a,b)=>(b.criado||'').localeCompare(a.criado||''))[0];
 const o={code:'',nome:'',municipio:last?last.municipio||'':'',uf:last?last.uf||'':'',os:S.fOS||''};
 const el=openSheet({title:'Nova cavidade',sub:'Cadastro inicial',color:'#FFD9A3',
  body:`<section class="fs">${fieldH({k:'code',l:'Código da cavidade *',t:'text',ph:'Ex.: CAV_0001'},o)}${fieldH({k:'nome',l:'Nome (se houver)',t:'text'},o)}${fieldsH([{k:'municipio',l:'Município',t:'text',half:1},{k:'uf',l:'UF',t:'text',half:1}],o)}${fieldH({k:'os',l:'Ordem de serviço',t:'sel',o:[{v:'',l:'Sem OS'},...A('projs').map(p=>({v:p.id,l:p.code||'OS sem número'}))]},o)}<label class="cbx" style="margin-top:14px;border:0"><input type="checkbox" data-pro checked><span>Abrir a ficha de prospecção em seguida</span></label></section>`,
  foot:'<button class="btn pri grow" data-a="ok">Criar cavidade</button>'});
 bindForm(el.querySelector('.bin'),o,()=>{el._dirty=true});
 el.addEventListener('click',async e=>{
  if(!e.target.closest('[data-a="ok"]'))return;
  const code=(o.code||'').trim().replace(/\s+/g,'_');if(!code){toast('Informe o código da cavidade');return}
  if(A('cavs').some(c=>(c.code||'').toLowerCase()===code.toLowerCase())){toast('Já existe uma cavidade com este código');return}
  const c=stamp({id:uid(),code,nome:(o.nome||'').trim(),municipio:(o.municipio||'').trim(),uf:(o.uf||'').trim().toUpperCase(),grau:'',restricao:'',relev:{}});
  S.cavs.push(c);await dbPut('cavs',c);if(o.os)await ensureMember(o.os,c.id);
  const pro=el.querySelector('[data-pro]').checked;await el.close(true);openCave(c.id);if(pro)openNovaAtiv(c.id,{tipo:'pro',os:o.os||''});
 });
}
async function recode(inp){
 const c=cav(),box=$('#cvCad');if(!c)return;const old=box.dataset.code0||'';let v=(inp.value||'').trim().replace(/\s+/g,'_');
 if(!v){v=old;toast('O código da cavidade é obrigatório')}
 else if(A('cavs').some(x=>x.id!==c.id&&(x.code||'').toLowerCase()===v.toLowerCase())){toast('Já existe outra cavidade com este código');v=old}
 inp.value=v;c.code=v;box.dataset.code0=v;
 if(v!==old){for(const r of S.recs.filter(r=>r.cav===c.id)){r.code=`${v||'CAV'}_${r.tipo}_${pad(r.nn)}`;await dbPut('recs',r)}for(const a of S.amostras.filter(a=>a.cav===c.id)){a.code=`${v||'CAV'}-A${pad3(a.nn)}`;await dbPut('amostras',a)}}
 await flushSave('cavs',c);renderCaveHead(c);
}
async function delCav(){
 const c=cav();if(!c)return;const n=['ativs','recs','amostras','loggers'].reduce((s,k)=>s+A(k).filter(x=>x.cav===c.id).length,0);
 if(!await ask(`Excluir a cavidade ${c.code||'sem código'}${n?` e ${plural(n,'registro')} dela`:''}? Tudo vai para os itens excluídos (aba Mais) e pode ser restaurado.`,'Excluir'))return;
 for(const k of ['ativs','recs','amostras','loggers'])for(const x of A(k).filter(x=>x.cav===c.id)){x.delCas=c.id;await softDel(k,x)}
 await softDel('cavs',c);toast('Cavidade excluída');back();
}
async function undelItem(st,id){
 const o=S[st].find(x=>x.id===id);if(!o)return;await undel(st,o);
 if(st==='cavs'){for(const k of ['ativs','recs','amostras','loggers'])for(const x of S[k].filter(x=>x.delCas===o.id)){delete x.delCas;await undel(k,x)}}
 else if(o.cav&&cavById(o.cav).del)await undelItem('cavs',o.cav);
 renderAll();toast('Restaurado');
}
async function purge(){
 const n=DATA_STORES.reduce((s,st)=>s+S[st].filter(o=>o.del).length,0);if(!n)return;
 if(!await ask(`Apagar definitivamente ${plural(n,'item','itens')} da lista de excluídos? Isso não pode ser desfeito.`,'Apagar'))return;
 for(const st of DATA_STORES){for(const o of S[st].filter(o=>o.del))await dbDel(st,o.id);S[st]=S[st].filter(o=>!o.del)}
 renderAll();toast('Itens apagados');
}

/* ---------- planta e aferição ---------- */
async function loadPlanta(f){
 const t=PLANTA_FOR;PLANTA_FOR=null;const c=t?cavById(t.cid):cav();if(!c||!c.id||!f)return;
 const marked=['recs','amostras','loggers'].some(k=>A(k).some(x=>x.cav===c.id&&x.px!=null))||A('ativs').some(a=>a.cav===c.id&&(a.regs||[]).some(g=>g.px!=null));
 if(c.planta&&marked&&!await ask('Trocar a planta? Os pontos já marcados mantêm a posição relativa e podem não coincidir com o novo desenho.','Trocar'))return;
 try{const bmp=await createImageBitmap(f);let b=f,w=bmp.width,h=bmp.height;if(Math.max(w,h)>4096||f.size>8e6){const s=Math.min(1,4096/Math.max(w,h)),cv=document.createElement('canvas');cv.width=Math.round(w*s);cv.height=Math.round(h*s);cv.getContext('2d').drawImage(bmp,0,0,cv.width,cv.height);b=await new Promise(r=>cv.toBlob(r,'image/jpeg',.9));w=cv.width;h=cv.height}if(bmp.close)bmp.close();c.planta=b;c.plW=w;c.plH=h;await flushSave('cavs',c);S.zoom=1;$('#cvCad').dataset.force='1';renderAll();t&&t.done&&t.done();toast('Planta carregada')}
 catch(e){toast('Não consegui abrir essa imagem. Use JPG ou PNG.')}
}
function aferir(){
 const c=cav();if(!c)return;const ref=num($('#kRef')&&$('#kRef').value)||1;if(ref<1)toast('Referência curta: use 1 m ou mais para uma aferição confiável');
 arStart('aferir',res=>{if(!(res&&res.len>0))return;c.k=+(ref/res.len).toFixed(4);c.kMed=+res.len.toFixed(4);c.kRef=ref;c.kData=nowStr();flushSave('cavs',c);$('#cvCad').dataset.force='1';renderAll();toast(Math.abs(c.k-1)>.1?'Diferença acima de 10%: refaça com mais luz e textura no piso':'Aferição salva: fator '+nf(c.k,3))});
}

/* ---------- exportação ---------- */
async function doExport(x){const d=XP.find(z=>z[0]===x);if(!d)return;const sc=scope(),[H,rows]=d[3](sc);await saveCSV(`${sc.name}_${d[2]}_${today()}.csv`,H,rows)}
const amScope=sc=>sc.cavs.flatMap(c=>amOf(c.id)).filter(m=>{if(!sc.os)return true;const at=S.ativs.find(a=>a.id===m.ativ);return at&&at.os===sc.os});
async function exportFotos(){
 const sc=scope(),files=[],F=(b,n)=>files.push(new File([b],safe(n)+'.jpg',{type:'image/jpeg'}));
 for(const c of sc.cavs){
  for(const r of recsOf(c.id)){const at=S.ativs.find(a=>a.id===r.ativ);if(sc.os&&(!at||at.os!==sc.os))continue;(r.fotos||[]).forEach((b,i)=>F(b,`${r.code}_foto${i+1}`))}
  for(const a of ativsOf(c.id).filter(a=>!sc.os||a.os===sc.os)){const nm=`${c.code}_${a.tipo}${a.camp?'_c'+a.camp:''}_${a.data||''}`;(a.fotos||[]).forEach((b,i)=>F(b,`${nm}_foto${i+1}`));(a.regs||[]).forEach((g,j)=>(g.fotos||[]).forEach((b,i)=>F(b,`${nm}_${(FGR[g.g]||FGR.outro).s}${j+1}_${g.tx||''}_foto${i+1}`)))}
  if(!sc.os)for(const l of lgOf(c.id))(l.fotos||[]).forEach((b,i)=>F(b,`${c.code}_logger_${l.pos}_${l.serial||''}_foto${i+1}`));
 }
 for(const m of amScope(sc))(m.fotos||[]).forEach((b,i)=>F(b,`${m.code}_foto${i+1}`));
 if(!files.length){toast('Nenhuma foto nesta abrangência');return}
 const dl=await DLP;
 if(!dl&&navigator.canShare&&navigator.canShare({files})){try{await navigator.share({files,title:'Fotos de campo'});return}catch(e){if(e.name==='AbortError')return}}
 for(const f of files){await saveFile(f.name,f);await sleep(dl?80:400)}
}

/* ---------- backup ---------- */
const b2d=b=>new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=()=>rej(fr.error);fr.readAsDataURL(b)});
function d2b(u){if(!u||typeof u!=='string'||!u.startsWith('data:'))return null;const i=u.indexOf(','),meta=u.slice(5,i),bin=atob(u.slice(i+1)),a=new Uint8Array(bin.length);for(let j=0;j<bin.length;j++)a[j]=bin.charCodeAt(j);return new Blob([a],{type:meta.split(';')[0]||'application/octet-stream'})}
async function enc(o){if(o instanceof Blob)return{$blob:await b2d(o)};if(Array.isArray(o))return Promise.all(o.map(enc));if(o&&typeof o==='object'){const r={};for(const k in o)r[k]=await enc(o[k]);return r}return o}
function dec(o){if(Array.isArray(o))return o.map(dec);if(o&&typeof o==='object'){if(typeof o.$blob==='string')return d2b(o.$blob);const r={};for(const k in o)r[k]=dec(o[k]);return r}return o}
async function backup(){
 if(!S.cavs.length&&!S.projs.length){toast('Nada para salvar ainda');return}
 toast('Preparando o backup…');const o={app:'mapa-trofico',v:3,exportado:nowStr()};for(const k of STORES)o[k]=await enc(S[k]);
 await saveFile(`RTcav_backup_${today()}.json`,new Blob([JSON.stringify(o)],{type:'application/json'}));LS.set('mt-bk',nowStr());renderAll();
}
async function restore(f){
 let o=null;try{o=JSON.parse(await f.text())}catch(e){}
 if(!o||o.app!=='mapa-trofico'||!Array.isArray(o.cavs)){toast('Arquivo inválido: escolha um backup do RTcav (.json)');return}
 const data={};
 if((o.v||1)<2){data.cavs=o.cavs.map(c=>({...c,planta:d2b(c.planta)}));data.recs=(o.recs||[]).map(r=>({...r,fotos:(r.fotos||[]).map(d2b).filter(Boolean)}))}
 else for(const k of STORES)data[k]=dec(o[k]||[]);
 const n=k=>(data[k]||[]).length,nAt=n('ativs')+(data.fichas||[]).filter(x=>!x.mig).length;
 if(!await ask(`Restaurar ${plural(n('cavs'),'cavidade')}, ${plural(n('projs'),'OS','OSs')}, ${plural(nAt,'atividade')}, ${plural(n('recs'),'recurso')}, ${plural(n('amostras'),'amostra')} e ${plural(n('loggers'),'logger')}? Registros com o mesmo identificador neste aparelho serão substituídos.`,'Restaurar'))return;
 for(const k of STORES)for(const x of data[k]||[]){const i=S[k].findIndex(y=>y.id===x.id);i>=0?S[k][i]=x:S[k].push(x);await dbPut(k,x)}
 await migrate();$('#cvCad').dataset.force='1';renderAll();updDL();toast('Backup restaurado');
}
/* dados das versões 1 e 2: OS em texto vira OS cadastrada; projeto vira OS com cavidades; ficha de monitoramento vira atividade */
async function migrate(){
 for(const c of S.cavs)if(c.os&&typeof c.os==='string'&&!c.proj){let p=S.projs.find(x=>x.code===c.os);if(!p){p=stamp({id:uid(),code:c.os,nome:'',loc:'',alvos:[],cavs:[]});S.projs.push(p);await dbPut('projs',p)}c.proj=p.id;await dbPut('cavs',c)}
 for(const p of S.projs){let ch=false;if(!Array.isArray(p.cavs)){p.cavs=[];ch=true}if(p.status==null){p.status='Em andamento';ch=true}if(p.tipo==null){p.tipo=(p.alvos||[]).length?'Monitoramento':'';ch=true}for(const c of S.cavs)if(c.proj===p.id&&!p.cavs.includes(c.id)){p.cavs.push(c.id);ch=true}if(ch)await dbPut('projs',p)}
 for(const f of S.fichas){if(f.mig)continue;if(!S.ativs.some(a=>a.id===f.id)){const a=cloneRec(f);a.tipo='mon';a.os=f.proj||'';a.camp=f.nn??null;a.status='concluída';delete a.proj;delete a.nn;for(const [k,v] of [['cont',[]],['regs',[]],['pres',{}],['sub',{}],['fotos',[]]])if(a[k]==null)a[k]=v;a.clima=a.clima||{bat:[]};S.ativs.push(a);await dbPut('ativs',a)}f.mig=true;await dbPut('fichas',f)}
 for(const m of S.amostras)if(m.ativ===undefined){m.ativ=m.ficha||'';await dbPut('amostras',m)}
 for(const r of S.recs)if(r.ativ===undefined){r.ativ='';await dbPut('recs',r)}
}

/* ---------- exemplo com dados fictícios ---------- */
function rng(s){return()=>(s=(s*16807)%2147483647)/2147483647}
function demoPoly(area,n,seed){const r=rng(seed),P=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2,k=1+(r()-.5)*.55;P.push([Math.cos(a)*k*1.35,0,Math.sin(a)*k])}const s=Math.sqrt(area/measure(P,true).area);return P.map(p=>[+(p[0]*s).toFixed(4),0,+(p[2]*s).toFixed(4)])}
function demoLine(len,n,seed){const r=rng(seed),P=[[0,0,0]];for(let i=1;i<n;i++){const q=P[i-1];P.push([q[0]+1,0,q[2]+(r()-.5)*.9])}const s=len/measure(P,false).len;return P.map(p=>p.map(v=>+(v*s).toFixed(4)))}
function demoPlanta(){
 const W=1400,H=900,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
 g.fillStyle='#fbf8f3';g.fillRect(0,0,W,H);g.strokeStyle='#efe7dc';g.lineWidth=1;for(let x=0;x<W;x+=50){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}for(let y=0;y<H;y+=50){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}
 const U=[[80,400],[200,380],[320,330],[420,250],[560,205],[700,225],[800,300],[900,330],[1000,280],[1120,240],[1250,270],[1320,360]],Lo=[[1320,480],[1260,600],[1130,640],[1000,600],[900,560],[800,600],[690,700],[540,690],[420,610],[320,560],[200,540],[80,520]];
 const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],open=P=>{g.moveTo(...P[0]);for(let i=1;i<P.length-1;i++)g.quadraticCurveTo(...P[i],...mid(P[i],P[i+1]));g.lineTo(...P[P.length-1])};
 g.beginPath();open([...U,...Lo]);g.closePath();g.fillStyle='#eadfce';g.fill();g.strokeStyle='#4a3a2e';g.lineWidth=5;g.lineJoin='round';g.beginPath();open([...U,...Lo]);g.stroke();
 g.setLineDash([12,10]);g.lineWidth=3;g.beginPath();g.moveTo(80,400);g.lineTo(80,520);g.stroke();g.setLineDash([]);
 g.fillStyle='#d3c4ae';g.strokeStyle='#6b5846';g.lineWidth=2;for(const [x,y,r] of [[880,470,26],[930,440,18],[610,600,22]]){g.beginPath();g.moveTo(x-r,y);g.lineTo(x-r*.3,y-r);g.lineTo(x+r,y-r*.4);g.lineTo(x+r*.6,y+r*.8);g.closePath();g.fill();g.stroke()}
 g.strokeStyle='#a05a2c';g.fillStyle='#a05a2c';g.lineWidth=2;g.setLineDash([6,6]);g.beginPath();const B=[[110,460],[330,450],[560,420],[760,450],[960,430],[1180,440],[1290,420]];B.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke();g.setLineDash([]);
 g.font='600 20px Inter, sans-serif';B.forEach((p,i)=>{g.beginPath();g.moveTo(p[0],p[1]-9);g.lineTo(p[0]+8,p[1]+6);g.lineTo(p[0]-8,p[1]+6);g.closePath();g.fill();g.fillText('B'+i,p[0]+10,p[1]-12)});
 g.fillStyle='#4a3a2e';g.font='600 26px Inter, sans-serif';g.fillText('Entrada',30,580);
 g.beginPath();g.moveTo(1320,60);g.lineTo(1338,120);g.lineTo(1320,108);g.lineTo(1302,120);g.closePath();g.fill();g.fillText('N',1310,48);
 g.fillRect(1100,830,200,8);g.fillStyle='#fbf8f3';g.fillRect(1104,832,96,4);g.fillStyle='#4a3a2e';g.font='500 22px Inter, sans-serif';g.fillText('0',1094,870);g.fillText('10 m',1278,870);
 g.font='600 24px Inter, sans-serif';g.fillText('Planta de exemplo — dados fictícios',40,860);
 return new Promise(r=>cv.toBlob(r,'image/png'));
}
function demoSerie(days,tB,tA,uB,uA,seed){const r=rng(seed),P=[],t0=new Date();t0.setHours(0,0,0,0);const s=t0.getTime()-days*864e5;for(let i=0;i<days*24;i++){const ts=s+i*36e5,h=new Date(ts).getHours(),cyc=Math.sin((h-9)/24*Math.PI*2);P.push([ts,+(tB+tA*cyc+(r()-.5)*.3).toFixed(2),+Math.min(100,uB-uA*cyc+(r()-.5)*2).toFixed(1)])}return P}
const dAgo=n=>{const d=new Date(Date.now()-n*864e5);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
async function removeDemo(silent){
 const ids=new Set(S.cavs.filter(c=>c.demo).map(c=>c.id));
 if(!ids.size&&!S.projs.some(p=>p.demo))return;
 if(!silent&&!await ask('Remover os dados de exemplo? O que foi registrado nas cavidades de exemplo também sai.','Remover'))return;
 for(const st of DATA_STORES){for(const o of S[st].filter(o=>o.demo||ids.has(o.cav)))await dbDel(st,o.id);S[st]=S[st].filter(o=>!(o.demo||ids.has(o.cav)))}
 for(const p of S.projs)if((p.cavs||[]).some(id=>ids.has(id))){p.cavs=p.cavs.filter(id=>!ids.has(id));await dbPut('projs',p)}
 if(!cav())S.cur=null;if(!silent){renderAll();updDL();toast('Exemplo removido')}
}
async function demo(){
 if(S.cavs.some(c=>c.demo)&&!await ask('Carregar o exemplo de novo? O exemplo atual será substituído.','Carregar'))return;
 await removeDemo(true);
 const D={demo:true},ALV=parseAlvos('Araneae; Pholcidae; Mesabolivar sp.\nAraneae; Ctenidae; Enoploctenus sp.\nAraneae; Theridiosomatidae; Plato sp.\nOpiliones; Gonyleptidae; Gonyleptidae sp. 1\nOrthoptera; Phalangopsidae; Endecous sp.\nBlattodea; Blaberidae; Blaberidae sp. 1\nSpirostreptida; Pseudonannolenidae; Pseudonannolene sp.\nIsopoda; Platyarthridae; Trichorhina sp.');
 const P=o=>stamp({id:uid(),nome:'',tipo:'',status:'Em andamento',cliente:'Cliente de exemplo',loc:'Município de exemplo – UF',inicio:'',fim:'',campanhas:null,equipe:'Equipe de exemplo',alvos:[],cavs:[],obs:'',...D,...o});
 const pMon=P({code:'OS EX-01',nome:'Monitoramento bioespeleológico (exemplo)',tipo:'Monitoramento',campanhas:6,inicio:dAgo(130),fim:dAgo(-600),alvos:ALV});
 const pRel=P({code:'OS EX-02',nome:'Análise de relevância (exemplo)',tipo:'Relevância',status:'Concluída',campanhas:2,inicio:dAgo(340),fim:dAgo(200)});
 const pRel2=P({code:'OS EX-03',nome:'Análise de relevância (exemplo)',tipo:'Relevância',campanhas:2,inicio:dAgo(10),fim:dAgo(-170)});
 const pPT=P({code:'OS EX-04',nome:'Prospecção e topografia (exemplo)',tipo:'Prospecção e topografia',inicio:dAgo(60),fim:dAgo(-60)});
 const C=o=>stamp({id:uid(),nome:'',municipio:'Município de exemplo',uf:'UF',litologia:'Formação ferrífera / canga',grau:'',restricao:'',relev:{},datum:'SIRGAS 2000',...D,...o});
 const c1=C({code:'EX_0001',nome:'Cavidade de exemplo 1',grau:'Alto',ph:86,dl:92,area:412,desnivel:6,volume:980,alt:712,k:1.012,kMed:.988,kRef:1,kData:dAgo(4)+' 09:10',relev:{l5:{v:'Presença',obs:'Colônia no salão principal'},l7:{v:'Presença',obs:'Isopoda despigmentado'},l12:{v:'Presença'},l13:{v:'Presença'},r3:{v:'Média'}},relevMod:nowStr()});
 c1.planta=await demoPlanta();c1.plW=1400;c1.plH=900;
 const c2=C({code:'EX_0002',grau:'Em análise',ph:34,dl:38,area:120,desnivel:3,volume:210});
 const c3=C({code:'EX_0003',nome:'Abrigo de exemplo',restricao:'Aguardando avaliação geotécnica'});
 const c4=C({code:'EX_0004',nome:'Cavidade de exemplo 4',grau:'Médio',ph:41,dl:45,area:150,desnivel:4,volume:260,litologia:'Formação ferrífera / canga'});
 pMon.cavs=[c1.id,c4.id];pRel.cavs=[c1.id,c4.id];pRel2.cavs=[c2.id];pPT.cavs=[c2.id,c3.id];
 const AT=(c,tipo,os,camp,data,x)=>stamp({id:uid(),cav:c.id,os:os?os.id:'',tipo,camp:camp??null,data,hi:'09:30',hf:'11:40',equipe:'Equipe de exemplo',status:'concluída',fotos:[],obs:'',...D,...x});
 const PRO=(c,os,d,x)=>AT(c,'pro',os,null,d,{lat:null,lon:null,utmE:null,utmN:null,utmZ:'',alt:null,gpsPrec:null,datum:'SIRGAS 2000',municipio:c.municipio,uf:c.uf,acesso:'Trilha a partir da estrada de acesso (exemplo)',entrada:'Horizontal',entL:2.4,entA:1.6,litologia:c.litologia,desenvEst:30,agua:'Não',feicoes:['Blocos abatidos','Sedimentos','Raízes'],hi:'14:10',hf:'14:55',...x});
 const TOP=(c,os,d,x)=>AT(c,'top',os,null,d,{ph:c.ph,dl:c.dl,area:c.area,volume:c.volume,desnivel:c.desnivel,nbases:24,bcra:'4C',metodo:['DistoX / topografia digital'],hi:'08:40',hf:'15:20',...x});
 const MON=(c,camp,d,counts,regs,x)=>AT(c,'mon',pMon,camp,d,{estacao:camp%2?'Seca':'Chuva',zonacao:['Eufótica','Penumbra','Afótica'],predom:'Afótica',piso:['Blocos','Sedimentos finos'],umid:['Úmido','Seco'],umidPred:'Úmido',veg:['Arbustiva (até 1,80 m)','Arbórea (> 1,80 m)'],vegPorte:['Médio porte'],conserv:'Médio',alter:['Estrada','Desmatamento'],alterOutro:'',vest:['Pisoteamento excessivo'],vestOutro:'',poca:'',curso:'',hidro:['Gotejamento','Condensação'],sub:{Guano:['Recente','Antigo'],'Material vegetal':['Antigo'],Detritos:['Antigo'],Raízes:['Recente'],Carcaças:['Ausente']},cont:ALV.map((a,i)=>({o:a.o,f:a.f,m:a.m,n:counts[i]||0,obs:''})),regs,pres:{anuro:'Ausente',vert:'Ausente'},inter:['Alimentação'],assoc:'Collembola sobre guano recente',clima:{Externo:{st:'Realizada'},Meio:{st:'Não se aplica',mot:'Sem logger nesta posição'},Interno:{st:'Realizada'},bat:['Não houve']},...x});
 const REL=(c,os,camp,d,x)=>AT(c,'rel',os,camp,d,{regs:[],pres:{},hi:'08:30',hf:'16:10',...x});
 const R=(id,g,tx,n,px,py,obs,o)=>({id:uid(),g,tx,n,obs:obs||'',px,py,fotos:[],...o});
 const at=[
  PRO(c1,null,dAgo(720)),TOP(c1,null,dAgo(700)),
  REL(c1,pRel,1,dAgo(330)),REL(c1,pRel,2,dAgo(230)),
  MON(c1,1,dAgo(120),[9,2,4,1,12,3,6,8],[R(0,'morc','Carollia perspicillata',14,.52,.4,'Colônia no teto')]),
  MON(c1,2,dAgo(60),[7,1,3,2,10,2,5,9],[R(0,'morc','Carollia perspicillata',11,.53,.41)]),
  MON(c1,3,dAgo(4),[11,1,5,0,15,2,4,10],[R(0,'morc','Carollia perspicillata',9,.53,.41),R(0,'vest','Pegadas de roedor',null,.2,.5,'No sedimento perto da entrada'),R(0,'alvo','Endecous sp.',6,.7,.47,'Sobre parede úmida',{o:'Orthoptera',f:'Phalangopsidae'})],{hi:'10:05',hf:'12:15'}),
  PRO(c4,null,dAgo(650)),TOP(c4,null,dAgo(640)),REL(c4,pRel,1,dAgo(320)),REL(c4,pRel,2,dAgo(225)),
  MON(c4,1,dAgo(118),[3,0,1,0,6,1,2,4],[]),MON(c4,2,dAgo(58),[4,1,1,1,5,0,3,3],[]),
  PRO(c2,pPT,dAgo(40)),TOP(c2,pPT,dAgo(25)),REL(c2,pRel2,1,today(),{status:'rascunho',hf:''}),
  PRO(c3,pPT,dAgo(6),{entrada:'Vertical (abismo)',obs:'Entrada com blocos instáveis. Não entrar até a avaliação geotécnica.'})
 ];
 const [, ,r1,r2, , ,m3]=at,r4=at[9],rDraft=at[15];
 const mk=(c,ativ,tipo,nn,o)=>{const r={id:uid(),cav:c.id,ativ:ativ.id,tipo,nn,code:`${c.code}_${tipo}_${pad(nn)}`,sub:'',estado:'',umid:'',area:null,perim:null,len:null,metA:'',metL:'',kA:1,kL:1,ptsA:null,ptsL:null,esp:null,px:null,py:null,fauna:'',obs:'',data:ativ.data+' 10:00',fotos:[],...D,...o};if(r.ptsA){const m=measure(r.ptsA,true);r.area=+m.area.toFixed(4);r.perim=+m.perim.toFixed(3)}if(r.ptsL)r.len=+measure(r.ptsL,false).len.toFixed(3);return stamp(r)};
 const recs=[mk(c1,r1,'GUA',1,{sub:'Insetívoro',estado:'Fresco',umid:'Úmido',metA:'RA',kA:1.012,ptsA:demoPoly(.482,9,7),esp:3,px:.464,py:.478,fauna:'Collembola e ácaros sobre a mancha'}),mk(c1,r1,'DVE',1,{sub:'Folhiço',estado:'Seco',umid:'Seco',metA:'RA',kA:1.012,ptsA:demoPoly(1.84,11,3),esp:4,px:.107,py:.511}),mk(c1,r1,'RAI',1,{sub:'Pendentes do teto',metL:'RA',kL:1.012,ptsL:demoLine(1.27,5,11),px:.4,py:.333}),mk(c1,m3,'GUA',2,{sub:'Hematófago',estado:'Fresco',umid:'Encharcado',metA:'RA',kA:1.012,ptsA:demoPoly(.126,7,19),esp:.5,px:.529,py:.578}),mk(c1,m3,'CAR',1,{sub:'Vertebrado',estado:'Em decomposição',umid:'Úmido',metA:'Manual',area:.035,px:.821,py:.5,fauna:'Larvas de Diptera'})];
 let nn=0;const am=(c,ativ,tx,o,f,n,zona,micro,px,py)=>stamp({id:uid(),cav:c.id,ativ:ativ.id,nn:++nn,code:`${c.code}-A${pad3(nn)}`,data:ativ.data,coletor:'Equipe de exemplo',o,f,tx,n,metodo:'Busca ativa manual',fixador:'Álcool 70%',zona,micro,px,py,obs:'',fotos:[],...D});
 const amostras=[am(c1,r1,'Trichorhina sp.','Isopoda','Platyarthridae',3,'Afótica','Sob bloco úmido',.76,.55),am(c1,r1,'Gonyleptidae sp. 1','Opiliones','Gonyleptidae',1,'Afótica','Parede',.86,.42),am(c1,r1,'Pseudonannolene sp.','Spirostreptida','Pseudonannolenidae',2,'Penumbra','Folhiço',.24,.48),am(c1,r2,'Endecous sp.','Orthoptera','Phalangopsidae',2,'Afótica','Parede úmida',.66,.45),am(c1,r2,'Plato sp.','Araneae','Theridiosomatidae',1,'Penumbra','Teia entre blocos',.31,.42),am(c1,m3,'Collembola sp. 1','Collembola','',5,'Afótica','Sobre guano',.47,.49)];
 nn=0;amostras.push(am(c4,r4,'Blaberidae sp. 1','Blattodea','Blaberidae',2,'Afótica','Sob bloco',null,null));
 nn=0;amostras.push(am(c2,rDraft,'Araneae sp. 1','Araneae','',1,'Penumbra','Parede',null,null),am(c2,rDraft,'Isopoda sp. 1','Isopoda','',4,'Afótica','Sedimento úmido',null,null));
 const lg=(pos,serial,px,py,serie)=>stamp({id:uid(),cav:c1.id,pos,serial,modelo:'Logger de exemplo',intervalo:60,altura:1.2,inst:dAgo(125),ret:'',px,py,obs:'',fotos:[],files:[{id:uid(),nome:`${serial}_exemplo.csv`,imp:nowStr(),cols:{},pts:serie}],...D});
 const loggers=[lg('Externo','EX-LOG-01',.04,.42,demoSerie(30,24,4.5,72,16,5)),lg('Interno','EX-LOG-02',.9,.47,demoSerie(30,23.4,.25,95,1.5,9))];
 for(const [k,arr] of [['projs',[pMon,pRel,pRel2,pPT]],['cavs',[c1,c2,c3,c4]],['ativs',at],['recs',recs],['amostras',amostras],['loggers',loggers]])for(const x of arr){S[k].push(x);await dbPut(k,x)}
 S.q='';S.fOS='';S.fFase='';S.fRel='';$('#q').value='';updDL();
 if(S.view==='home')renderAll();else go('home');toast('Exemplo carregado: dados fictícios');
}

/* ---------- ações ---------- */
async function doAct(act,el){
 const c=cav();
 switch(act){
  case'newcav':openCavNew();break;
  case'newat':if(c)openNovaAtiv(c.id);break;
  case'histall':S.histAll=!S.histAll;renderHist();break;
  case'clrf':S.q='';S.fOS='';S.fFase='';S.fRel='';$('#q').value='';renderHome();break;
  case'planta':PLANTA_FOR={cid:S.cur};$('#inPlanta').click();break;
  case'plrm':if(c&&await ask('Remover a planta desta cavidade? As posições marcadas ficam guardadas.','Remover')){c.planta=null;c.plW=c.plH=null;await flushSave('cavs',c);$('#cvCad').dataset.force='1';renderAll()}break;
  case'png':if(c&&c.planta){toast('Gerando a planta anotada…');try{await saveFile(`${safe(c.code)}_planta_${today()}.png`,await plantaPNG(c))}catch(err){toast('Não foi possível gerar a imagem')}}else toast('Carregue a planta primeiro');break;
  case'newlg':openLg(null);break;
  case'kra':aferir();break;
  case'kclr':if(c&&await ask('Remover a aferição desta cavidade? Medidas já salvas mantêm o fator usado na hora.','Remover')){delete c.k;delete c.kMed;delete c.kRef;delete c.kData;await flushSave('cavs',c);$('#cvCad').dataset.force='1';renderAll()}break;
  case'delcav':delCav();break;
  case'rmos':{const p=osById(el.dataset.os2);if(p&&c){p.cavs=(p.cavs||[]).filter(id=>id!==c.id);stamp(p);await dbPut('projs',p);$('#cvCad').dataset.force='1';renderAll()}break}
  case'newos':openOSEdit(null,{onSaved:p=>openOSDetail(p.id)});break;
  case'oslist':if(NAVS[NAVS.length-1]==='os:list')back();else{S.osCur=null;renderAll();window.scrollTo(0,0)}break;
  case'osedit':openOSEdit(S.osCur);break;
  case'osalvos':openAlvos(S.osCur);break;
  case'oscavs':openOSCavs(S.osCur);break;
  case'osexp':S.xsc='os:'+S.osCur;go('mais');break;
  case'start':startAt(el.dataset.cid,S.osCur);break;
  case'startos':startAt(el.dataset.cid,el.dataset.os2);break;
  case'xp':doExport(el.dataset.x);break;
  case'fotos':exportFotos();break;
  case'labels':{const l=amScope(scope());if(!l.length){toast('Nenhuma amostra para etiquetar nesta abrangência');break}printHTML(labelsH(l));break}
  case'backup':backup();break;
  case'restore':$('#inBk').click();break;
  case'undel':undelItem(el.dataset.st,el.dataset.id);break;
  case'purge':purge();break;
  case'demo':demo();break;
  case'demorm':removeDemo(false);break;
 }
}
function startAt(cid,osId){const p=osById(osId);if(!p){openNovaAtiv(cid);return}const k=osKey(p),c=cavById(cid),tipo=k==='pro'&&faseOf(c)==='pro'?'top':(k||sugTipo(c));openNovaAtiv(cid,{tipo,os:p.id,camp:osCampBased(p)?(OSCAMP[p.id]||osCurCamp(p)):undefined})}

/* ---------- eventos ---------- */
document.addEventListener('click',e=>{
 const t=e.target;if(t.closest('.sheet,#ar,#dlg'))return;
 const tab=t.closest('nav.tabs [data-tab]');
 if(tab){if(S.pick)endPick(false);const v=tab.dataset.tab;if(v===S.view){if(v==='os'&&S.osCur)doAct('oslist');else window.scrollTo({top:0,behavior:'smooth'})}else go(v);return}
 const ct=t.closest('#cvTabs [data-ct]');if(ct){S.caveTab=ct.dataset.ct;$('#cvCad').dataset.force='1';renderCave();return}
 const gb=t.closest('[data-go]');if(gb){gb.dataset.go==='back'?back():go(gb.dataset.go);return}
 const op=t.closest('[data-open]');
 if(op){if(S.pick&&op.closest('#mapin'))return;const i=op.dataset.open.indexOf(':'),k=op.dataset.open.slice(0,i),id=op.dataset.open.slice(i+1);({cave:openCave,at:x=>{const a=S.ativs.find(y=>y.id===x);openAt(x,a&&op.closest('#pins')?Math.max(0,(FLOW[a.tipo]||[]).indexOf('vert')):0)},rec:x=>openRec(x),am:x=>openAm(x),lg:openLg})[k]?.(id);return}
 const ph=t.closest('#phGrid [data-ph]');if(ph){S.fFase=S.fFase===ph.dataset.ph?'':ph.dataset.ph;renderHome();return}
 const os=t.closest('[data-os]');if(os){openOSDetail(os.dataset.os);return}
 const a=t.closest('[data-act]');if(a)doAct(a.dataset.act,a);
});
document.addEventListener('change',e=>{
 const t=e.target;if(t.closest('.sheet'))return;
 if(t.id==='fOS'){S.fOS=t.value;renderHome()}else if(t.id==='fFase'){S.fFase=t.value;renderHome()}else if(t.id==='fRel'){S.fRel=t.value;renderHome()}
 else if(t.matches('[data-camp]')){OSCAMP[S.osCur]=+t.value;renderOS()}
 else if(t.id==='xsc')S.xsc=t.value;
});
$('#q').addEventListener('input',e=>{S.q=e.target.value;renderHome()});
bindForm($('#cvCad'),()=>cav(),k=>{const c=cav();if(!c)return;if(k==='lat'||k==='lon'){const u=$('#cvCad [data-utm]');if(u)u.textContent=utmTxt(c)}if(k!=='code')renderCaveHead(c);autosave('cavs',c,500)});
$('#cvCad').addEventListener('change',async e=>{const t=e.target;if(t.dataset.k==='code')await recode(t);else if(t.matches('[data-addos]')&&t.value){await ensureMember(t.value,S.cur);t.blur();$('#cvCad').dataset.force='1';renderAll();toast('Cavidade incluída na OS')}});
$('#cvEdit').onclick=()=>{S.caveTab='cad';$('#cvCad').dataset.force='1';renderCave();$('#cvTabs').scrollIntoView({behavior:'smooth',block:'start'})};
$('#fab').onclick=()=>{if(S.view==='home')openCavNew();else if(S.view==='os'&&!S.osCur)doAct('newos')};
$('#arPill').onclick=()=>toast(S.ar?'Realidade aumentada disponível neste aparelho':'RA indisponível: '+S.arWhy);
$('#inPlanta').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)loadPlanta(f);else PLANTA_FOR=null};
$('#inCam').onchange=$('#inGal').onchange=e=>{onPhotoFiles([...e.target.files]);e.target.value=''};
$('#inBk').onchange=e=>{if(e.target.files[0])restore(e.target.files[0]);e.target.value=''};
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!$('#dlg').hidden){$('#dlgNo').click();return}if(!$('#ar').hidden)return;if(S.pick){endPick(false);return}if(!$('#ficha').hidden){closeRec(false);return}const top=SH.filter(s=>!s.hidden).pop();if(top)top.close()});

/* ---------- início ---------- */
(async()=>{
 try{DB=await openDB()}catch(e){DB=null;storeFail(e)}
 try{for(const k of STORES)S[k]=await dbAll(k)}catch(e){storeFail(e)}
 try{await migrate()}catch(e){console.warn('migração',e)}
 S.cur=LS.get('mt-cur')||null;if(!cav())S.cur=null;
 go('home',true);updDL();
 S.ar=await arCheck();updAR();if(S.view==='cave'&&S.caveTab==='cad'){$('#cvCad').dataset.force='1';renderCave()}
 try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
 if(!IN_FRAME&&'serviceWorker' in navigator&&location.protocol==='https:'){const had=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had||window.__rl)return;if(!SH.length&&$('#ficha').hidden&&!S.pick){window.__rl=1;location.reload()}else toast('Versão nova instalada: feche e abra o app para usar')});navigator.serviceWorker.register('sw.js').catch(()=>{})}
})();
