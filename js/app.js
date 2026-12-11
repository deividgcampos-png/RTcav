/* RTcav — navegação, cavidade, projetos (OS), exportação, backup, exemplo e início */
const FAB={fic:['Ficha',()=>openFi(null)],rec:['Recurso',()=>openRec(null)],col:['Amostra',()=>openAm(null)]};
function go(t){
 S.tab=t;for(const v of ['fic','rec','map','col','cav'])$('#v-'+v).hidden=v!==t;
 $$('nav.tabs button').forEach(b=>b.dataset.tab===t?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 updFab();if(t==='map')renderMap();if(t==='cav')renderCav();window.scrollTo(0,0);
}
function updFab(){const f=FAB[S.tab];$('#fab').hidden=!(f&&cav()&&!S.pick);if(f)$('#fabL').textContent=f[0]}
function setCur(id){S.cur=id;LS.set('mt-cur',id||'');S.zoom=1;S.mapFi='all';renderAll()}
function renderAll(){renderHead();renderFic();renderRec();renderCol();renderMap();renderCav();updFab();updDL()}
function updDL(){const p=projOf(cav());$('#dlAlvos').innerHTML=(p&&p.alvos||[]).map(a=>`<option value="${esc(a.m)}">${esc([a.o,a.f].filter(Boolean).join(' · '))}</option>`).join('')}
function renderHead(){const c=cav(),p=projOf(c);$('#cavName').textContent=c?(c.code||'Sem código'):'RTcav';$('#cavSub').textContent=c?([p&&p.code,c.nome,c.camp].filter(Boolean).join(' · ')||'Toque para preencher os dados da cavidade'):'Caderno de campo bioespeleológico';const pl=$('#arPill');pl.textContent=S.ar?'RA disponível':'RA indisponível';pl.dataset.ok=S.ar?'1':'0'}

/* ---------- aba Cavidade ---------- */
function renderCav(){
 $$('#cavSeg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.sub===S.cavSub));
 for(const s of ['dados','clima','relev','exp'])$('#sub-'+s).hidden=s!==S.cavSub;
 $$('#expSeg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.sc===S.expSc));
 if(S.cavSub==='clima')renderClima();else if(S.cavSub==='relev')renderRelev();
 const c=cav();$('#cavForm').hidden=!c;$('#cavNone').hidden=!!c;$('#delCav').hidden=!c;
 $('#cavList').innerHTML=S.cavs.length?S.cavs.map(x=>`<button class="crow${x.id===S.cur?' on':''}" data-cav="${esc(x.id)}"><b>${esc(x.code||'Sem código')}</b><span>${esc([projOf(x)?.code,x.nome,x.camp].filter(Boolean).join(' · ')||'—')}</span><small>${S.fichas.filter(f=>f.cav===x.id).length} fichas</small></button>`).join(''):'<p class="mute">Nenhuma cavidade cadastrada.</p>';
 $('#arInfo').textContent=S.ar?'Este aparelho abre a medição por RA.':'Indisponível aqui: '+S.arWhy;
 const lb=LS.get('mt-bk');$('#bkInfo').textContent='Os dados de todas as cavidades ficam só neste aparelho. '+(lb?'Último backup: '+fmtD(lb)+'.':'Nenhum backup feito ainda.')+' Faça backup ao fim de cada dia de campo.';
 if(!c)return;
 for(const [id,k] of [['cCode','code'],['cNome','nome'],['cCamp','camp'],['cEq','eq']]){const el=$('#'+id);if(document.activeElement!==el)el.value=c[k]||''}
 const p=projOf(c);
 $('#cProj').innerHTML=`<option value="">Sem projeto</option>`+S.projs.map(x=>`<option value="${esc(x.id)}"${x.id===c.proj?' selected':''}>${esc(x.code||'Sem código')}${x.nome?' — '+esc(x.nome):''}</option>`).join('');
 $('#pjEdit').disabled=!p;$('#pjInfo').textContent=p?`${(p.alvos||[]).length} espécie(s)-alvo${p.loc?' · '+p.loc:''}`:'Associe um projeto para ter a lista de espécies-alvo na ficha.';
 const has=!!c.planta;$('#plThumb').hidden=!has;if(has)$('#plThumb').src=burl('pl-'+c.id,c.planta);$('#plBtn').textContent=has?'Trocar planta':'Carregar planta';$('#plRm').hidden=!has;
 $('#plInfo').textContent=has?`Imagem de ${c.plW||'?'} × ${c.plH||'?'} px.`:'Nenhuma planta carregada.';
 $('#kInfo').innerHTML=c.k?`Fator atual <b>${nf(c.k,3)}</b>: a RA mediu ${nf(c.kMed,3)} m para ${nf(c.kRef,3)} m de referência (${esc(fmtD(c.kData))}). Comprimentos medidos por RA são multiplicados por ${nf(c.k,3)} e áreas por ${nf(c.k*c.k,3)}.`:'Sem aferição nesta cavidade: as medidas por RA ficam sem correção.';
 $('#kRA').disabled=!S.ar;$('#kClear').hidden=!c.k;
}

/* projeto (OS): código, nome, localidade e espécies-alvo */
function parseAlvos(t){return t.split(/\r?\n/).map(l=>l.split(/\t|;|\|/).map(s=>s.trim())).filter(a=>a.some(Boolean)).map(a=>a.length>=3?{o:a[0],f:a[1],m:a.slice(2).join(' ')}:a.length===2?{o:'',f:a[0],m:a[1]}:{o:'',f:'',m:a[0]})}
function openProj(id){
 const old=id?S.projs.find(x=>x.id===id):null,isNew=!old;
 const p=old?cloneRec(old):{id:uid(),code:'',nome:'',loc:'',alvos:[]};
 const txt=(p.alvos||[]).map(a=>[a.o,a.f,a.m].join('; ')).join('\n');
 const el=openSheet({title:isNew?'Novo projeto (OS)':(p.code||'Projeto'),sub:'Projeto, localidade e espécies-alvo',color:'var(--fe)',
  body:`<section class="fs">${fieldH({k:'code',l:'OS / código do projeto *',t:'text',ph:'Ex.: OS 399-2025'},p)}${fieldH({k:'nome',l:'Nome do projeto',t:'text'},p)}${fieldH({k:'loc',l:'Localidade (vai nas etiquetas)',t:'text',ph:'Ex.: Curionópolis – PA'},p)}</section><section class="fs"><h3>Espécies-alvo do monitoramento</h3><p class="mute small">Uma por linha: Ordem; Família; Morfoespécie. Dá para colar direto de uma planilha. A lista vale para as fichas novas; fichas já salvas mantêm a lista da época.</p><textarea class="t" id="pjAl" rows="10" placeholder="Araneae; Pholcidae; Mesabolivar sp.">${esc(txt)}</textarea><p class="small" id="pjN" style="margin-top:6px">${(p.alvos||[]).length} espécie(s)</p></section>`,
  foot:`${isNew?'':'<button class="btn danger" data-a="del">Excluir</button>'}<button class="btn pri grow" data-a="save">Salvar projeto</button>`});
 bindForm(el.querySelector('.bin'),p,()=>{el._dirty=true});
 el.querySelector('#pjAl').addEventListener('input',e=>{el._dirty=true;el.querySelector('#pjN').textContent=parseAlvos(e.target.value).length+' espécie(s)'});
 el.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;
  if(b.dataset.a==='save'){if(!p.code.trim()){toast('Informe a OS ou o código do projeto');return}p.alvos=parseAlvos(el.querySelector('#pjAl').value);const i=S.projs.findIndex(x=>x.id===p.id);if(i>=0)S.projs[i]=p;else S.projs.push(p);await dbPut('projs',p);const c=cav();if(isNew&&c&&!c.proj){c.proj=p.id;await dbPut('cavs',c)}await el.close(true);renderAll();toast('Projeto salvo')}
  else if(b.dataset.a==='del'){const n=S.cavs.filter(c=>c.proj===p.id).length;if(!await ask(`Excluir o projeto ${p.code}? ${n} cavidade(s) ficarão sem projeto; fichas e dados não são apagados.`,'Excluir'))return;S.projs=S.projs.filter(x=>x.id!==p.id);for(const c of S.cavs.filter(c=>c.proj===p.id)){c.proj='';await dbPut('cavs',c)}await dbDel('projs',p.id);await el.close(true);renderAll()}
 });
}

/* planta e cavidades */
async function loadPlanta(f){
 const c=cav();if(!c||!f)return;
 if(c.planta&&(S.recs.some(r=>r.cav===c.id&&r.px!=null)||S.amostras.some(a=>a.cav===c.id&&a.px!=null))&&!await ask('Trocar a planta? Os pontos já marcados mantêm a posição relativa e podem não coincidir com o novo desenho.','Trocar'))return;
 try{const bmp=await createImageBitmap(f);let b=f,w=bmp.width,h=bmp.height;if(Math.max(w,h)>4096||f.size>8e6){const s=Math.min(1,4096/Math.max(w,h)),cv=document.createElement('canvas');cv.width=Math.round(w*s);cv.height=Math.round(h*s);cv.getContext('2d').drawImage(bmp,0,0,cv.width,cv.height);b=await new Promise(r=>cv.toBlob(r,'image/jpeg',.9));w=cv.width;h=cv.height}if(bmp.close)bmp.close();c.planta=b;c.plW=w;c.plH=h;await dbPut('cavs',c);S.zoom=1;renderAll();toast('Planta carregada')}
 catch(e){toast('Não consegui abrir essa imagem. Use JPG ou PNG.')}
}
function newCav(){const prev=cav(),c={id:uid(),code:'',nome:'',camp:prev?prev.camp||'':'',eq:prev?prev.eq||'':'',proj:prev?prev.proj||'':'',criado:nowStr()};S.cavs.push(c);dbPut('cavs',c);setCur(c.id);S.cavSub='dados';go('cav');setTimeout(()=>$('#cCode').focus(),60)}
async function delCav(){
 const c=cav();if(!c)return;const n=['recs','fichas','amostras','loggers'].reduce((s,k)=>s+S[k].filter(x=>x.cav===c.id).length,0);
 if(!await ask(`Excluir a cavidade ${c.code||'sem código'} e os ${n} registro(s) dela deste aparelho? Faça um backup antes, se precisar.`,'Excluir'))return;
 for(const k of ['recs','fichas','amostras','loggers']){for(const x of S[k].filter(x=>x.cav===c.id))await dbDel(k,x.id);S[k]=S[k].filter(x=>x.cav!==c.id)}
 S.cavs=S.cavs.filter(x=>x.id!==c.id);await dbDel('cavs',c.id);setCur(S.cavs[0]?S.cavs[0].id:null);toast('Cavidade excluída');
}

/* ---------- exportação ---------- */
const scopeCavs=()=>S.expSc==='all'?S.cavs:[cav()].filter(Boolean);
const scopeName=()=>S.expSc==='all'?'todas':safe(cav()?.code);
const XP={'x-fichas':['fichas_monitoramento',()=>csvFichas(scopeCavs())],'x-cont':['contagem_especies_alvo',()=>csvCont(scopeCavs())],'x-regs':['registros_fauna',()=>csvRegs(scopeCavs())],'x-rec':['recursos_troficos',()=>csvRecursos(scopeCavs())],'x-am':['amostras',()=>csvAm(scopeCavs())],'x-lg':['loggers',()=>csvLg(scopeCavs())],'x-ser':['series_climaticas',()=>csvSer(scopeCavs())],'x-rel':['relevancia_atributos',()=>csvRel(scopeCavs())]};
async function exportFotos(){
 const files=[],F=(b,n)=>files.push(new File([b],safe(n)+'.jpg',{type:'image/jpeg'}));
 for(const c of scopeCavs()){
  for(const r of recsOf(c.id))(r.fotos||[]).forEach((b,i)=>F(b,`${r.code}_foto${i+1}`));
  for(const fi of fichasOf(c.id)){(fi.fotos||[]).forEach((b,i)=>F(b,`${c.code}_ficha${pad(fi.nn)}_foto${i+1}`));(fi.regs||[]).forEach((g,j)=>(g.fotos||[]).forEach((b,i)=>F(b,`${c.code}_ficha${pad(fi.nn)}_${(FGR[g.g]||FGR.outro).s}${j+1}_${g.tx||''}_foto${i+1}`)))}
  for(const a of amOf(c.id))(a.fotos||[]).forEach((b,i)=>F(b,`${a.code}_foto${i+1}`));
  for(const l of lgOf(c.id))(l.fotos||[]).forEach((b,i)=>F(b,`${c.code}_logger_${l.pos}_${l.serial||''}_foto${i+1}`));
 }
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
 if(!S.cavs.length){toast('Nada para salvar ainda');return}
 toast('Preparando o backup…');const o={app:'mapa-trofico',v:2,exportado:nowStr()};for(const k of STORES)o[k]=await enc(S[k]);
 await saveFile(`RTcav_backup_${today()}.json`,new Blob([JSON.stringify(o)],{type:'application/json'}));LS.set('mt-bk',nowStr());renderCav();
}
async function restore(f){
 try{
  const o=JSON.parse(await f.text());if(o.app!=='mapa-trofico'||!Array.isArray(o.cavs))throw new Error('formato');
  let data={};
  if((o.v||1)<2){data.cavs=o.cavs.map(c=>({...c,planta:d2b(c.planta)}));data.recs=(o.recs||[]).map(r=>({...r,fotos:(r.fotos||[]).map(d2b).filter(Boolean)}))}
  else for(const k of STORES)data[k]=dec(o[k]||[]);
  const n=k=>(data[k]||[]).length;
  if(!await ask(`Restaurar ${n('cavs')} cavidade(s), ${n('fichas')} ficha(s), ${n('recs')} recurso(s), ${n('amostras')} amostra(s) e ${n('loggers')} logger(s)? Registros com o mesmo identificador neste aparelho serão substituídos.`,'Restaurar'))return;
  for(const k of STORES)for(const x of data[k]||[]){const i=S[k].findIndex(y=>y.id===x.id);i>=0?S[k][i]=x:S[k].push(x);await dbPut(k,x)}
  await migrate();if(!cav())S.cur=data.cavs[0]&&data.cavs[0].id;setCur(S.cur);toast('Backup restaurado');
 }catch(e){toast('Arquivo inválido: escolha um backup do RTcav (.json)')}
}
/* dados da versão 1: campo de texto "OS" vira projeto */
async function migrate(){for(const c of S.cavs){if(c.os&&!c.proj){let p=S.projs.find(x=>x.code===c.os);if(!p){p={id:uid(),code:c.os,nome:'',loc:'',alvos:[]};S.projs.push(p);await dbPut('projs',p)}c.proj=p.id;await dbPut('cavs',c)}}}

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
 g.font='600 20px Barlow, sans-serif';B.forEach((p,i)=>{g.beginPath();g.moveTo(p[0],p[1]-9);g.lineTo(p[0]+8,p[1]+6);g.lineTo(p[0]-8,p[1]+6);g.closePath();g.fill();g.fillText('B'+i,p[0]+10,p[1]-12)});
 g.fillStyle='#4a3a2e';g.font='600 26px Barlow, sans-serif';g.fillText('Entrada',30,580);
 g.beginPath();g.moveTo(1320,60);g.lineTo(1338,120);g.lineTo(1320,108);g.lineTo(1302,120);g.closePath();g.fill();g.fillText('N',1310,48);
 g.fillRect(1100,830,200,8);g.fillStyle='#fbf8f3';g.fillRect(1104,832,96,4);g.fillStyle='#4a3a2e';g.font='500 22px Barlow, sans-serif';g.fillText('0',1094,870);g.fillText('10 m',1278,870);
 g.font='600 24px Barlow, sans-serif';g.fillText('Planta de exemplo — dados fictícios',40,860);
 return new Promise(r=>cv.toBlob(r,'image/png'));
}
function demoSerie(days,tB,tA,uB,uA,seed){const r=rng(seed),P=[],t0=new Date();t0.setHours(0,0,0,0);const s=t0.getTime()-days*864e5;for(let i=0;i<days*24;i++){const ts=s+i*36e5,h=new Date(ts).getHours(),cyc=Math.sin((h-9)/24*Math.PI*2);P.push([ts,+(tB+tA*cyc+(r()-.5)*.3).toFixed(2),+Math.min(100,uB-uA*cyc+(r()-.5)*2).toFixed(1)])}return P}
async function demo(){
 const p={id:uid(),code:'OS de exemplo',nome:'Monitoramento bioespeleológico (dados fictícios)',loc:'Município – UF',alvos:parseAlvos('Araneae; Pholcidae; Mesabolivar sp.\nAraneae; Ctenidae; Enoploctenus sp.\nAraneae; Theridiosomatidae; Plato sp.\nOpiliones; Gonyleptidae; Gonyleptidae sp. 1\nOrthoptera; Phalangopsidae; Endecous sp.\nBlattodea; Blaberidae; Blaberidae sp. 1\nSpirostreptida; Pseudonannolenidae; Pseudonannolene sp.\nIsopoda; Platyarthridae; Trichorhina sp.')};
 const c={id:uid(),code:'EX_0001',nome:'Cavidade de exemplo',proj:p.id,camp:'Campanha 1',eq:'Equipe de exemplo',criado:nowStr(),k:1.012,kMed:.988,kRef:1,kData:today()+' 09:10',relev:{l5:{v:'Presença',obs:'Colônia no salão principal'},l7:{v:'Presença',obs:'Isopoda despigmentado'},l12:{v:'Presença'},l13:{v:'Presença'},r3:{v:'Média'}},relevMod:nowStr()};
 c.planta=await demoPlanta();c.plW=1400;c.plH=900;
 const mk=(tipo,nn,o)=>{const r={id:uid(),cav:c.id,tipo,nn,code:`${c.code}_${tipo}_${pad(nn)}`,sub:'',estado:'',umid:'',area:null,perim:null,len:null,metA:'',metL:'',kA:1,kL:1,ptsA:null,ptsL:null,esp:null,px:null,py:null,fauna:'',obs:'',data:today()+' 10:00',fotos:[],...o};if(r.ptsA){const m=measure(r.ptsA,true);r.area=+m.area.toFixed(4);r.perim=+m.perim.toFixed(3)}if(r.ptsL)r.len=+measure(r.ptsL,false).len.toFixed(3);return r};
 const recs=[mk('GUA',1,{sub:'Insetívoro',estado:'Fresco',umid:'Úmido',metA:'RA',kA:1.012,ptsA:demoPoly(.482,9,7),esp:3,px:.464,py:.478,fauna:'Collembola e ácaros sobre a mancha'}),mk('GUA',2,{sub:'Hematófago',estado:'Fresco',umid:'Encharcado',metA:'RA',kA:1.012,ptsA:demoPoly(.126,7,19),esp:.5,px:.529,py:.578}),mk('DVE',1,{sub:'Folhiço',estado:'Seco',umid:'Seco',metA:'RA',kA:1.012,ptsA:demoPoly(1.84,11,3),esp:4,px:.107,py:.511}),mk('RAI',1,{sub:'Pendentes do teto',metL:'RA',kL:1.012,ptsL:demoLine(1.27,5,11),px:.4,py:.333}),mk('CAR',1,{sub:'Vertebrado',estado:'Em decomposição',umid:'Úmido',metA:'Manual',area:.035,px:.821,py:.5,fauna:'Larvas de Diptera'})];
 const fi=(nn,dd,counts,regs,extra)=>({id:uid(),cav:c.id,proj:p.id,nn,data:dd,hi:'09:30',hf:'11:40',equipe:c.eq,estacao:'Seca',zonacao:['Eufótica','Penumbra','Afótica'],predom:'Afótica',piso:['Blocos','Sedimentos finos'],umid:['Úmido','Seco'],umidPred:'Úmido',veg:['Arbustiva (até 1,80 m)','Arbórea (> 1,80 m)'],vegPorte:['Médio porte'],conserv:'Médio',alter:['Estrada','Desmatamento'],vest:['Pisoteamento excessivo'],poca:'',curso:'',hidro:['Gotejamento','Condensação'],sub:{Guano:['Recente','Antigo'],'Material vegetal':['Antigo'],Detritos:['Antigo'],Raízes:['Recente'],Carcaças:['Ausente']},cont:p.alvos.map((a,i)=>({o:a.o,f:a.f,m:a.m,n:counts[i]||0,obs:''})),regs,pres:{anuro:'Ausente',vert:'Ausente'},inter:['Alimentação'],assoc:'Collembola sobre guano recente',clima:{Externo:{st:'Realizada'},Meio:{st:'Não se aplica',mot:'Sem logger nesta posição'},Interno:{st:'Realizada'},bat:['Não houve']},fotos:[],obs:'',...extra});
 const d1=new Date(Date.now()-30*864e5),dd1=`${d1.getFullYear()}-${pad(d1.getMonth()+1)}-${pad(d1.getDate())}`;
 const fichas=[fi(1,dd1,[9,2,4,1,12,3,6,8],[{id:uid(),g:'morc',tx:'Carollia perspicillata',n:14,obs:'Colônia no teto',px:.52,py:.4,fotos:[]}],{}),
  fi(2,today(),[11,1,5,0,15,2,4,10],[{id:uid(),g:'morc',tx:'Carollia perspicillata',n:9,obs:'',px:.53,py:.41,fotos:[]},{id:uid(),g:'vest',tx:'Pegadas de roedor',n:null,obs:'No sedimento perto da entrada',px:.2,py:.5,fotos:[]},{id:uid(),g:'alvo',tx:'Endecous sp.',o:'Orthoptera',f:'Phalangopsidae',n:6,obs:'Sobre parede úmida',px:.7,py:.47,fotos:[]}],{hi:'10:05',hf:'12:15'})];
 const am=(nn,tx,o,f,n,zona,micro,px,py)=>({id:uid(),cav:c.id,nn,code:`${c.code}-A${pad3(nn)}`,data:today(),coletor:c.eq,ficha:fichas[1].id,o,f,tx,n,metodo:'Busca ativa manual',fixador:'Álcool 70%',zona,micro,px,py,obs:'',fotos:[]});
 const amostras=[am(1,'Trichorhina sp.','Isopoda','Platyarthridae',3,'Afótica','Sob bloco úmido',.76,.55),am(2,'Gonyleptidae sp. 1','Opiliones','Gonyleptidae',1,'Afótica','Parede',.86,.42),am(3,'Pseudonannolene sp.','Spirostreptida','Pseudonannolenidae',2,'Penumbra','Folhiço',.24,.48)];
 const lg=(pos,serial,px,py,serie)=>({id:uid(),cav:c.id,pos,serial,modelo:'Logger de exemplo',intervalo:60,altura:1.2,inst:dd1,ret:'',px,py,obs:'',fotos:[],files:[{id:uid(),nome:`${serial}_exemplo.csv`,imp:nowStr(),cols:{},pts:serie}]});
 const loggers=[lg('Externo','EX-LOG-01',.04,.42,demoSerie(30,24,4.5,72,16,5)),lg('Interno','EX-LOG-02',.9,.47,demoSerie(30,23.4,.25,95,1.5,9))];
 S.projs.push(p);await dbPut('projs',p);S.cavs.push(c);await dbPut('cavs',c);
 for(const [k,arr] of [['recs',recs],['fichas',fichas],['amostras',amostras],['loggers',loggers]])for(const x of arr){S[k].push(x);await dbPut(k,x)}
 setCur(c.id);go('fic');toast('Exemplo carregado: apague quando quiser');
}

/* ---------- eventos ---------- */
document.addEventListener('click',async e=>{
 const tab=e.target.closest('nav.tabs [data-tab]');if(tab){if(S.pick)endPick(false);go(tab.dataset.tab);return}
 const op=e.target.closest('[data-open]');
 if(op&&!(S.pick&&op.closest('#mapin'))&&!op.closest('.sheet')){const [k,id]=op.dataset.open.split(':');({fi:openFi,rec:openRec,am:openAm,lg:openLg})[k]?.(id);return}
 const cv=e.target.closest('[data-cav]');if(cv){setCur(cv.dataset.cav);return}
 const sg=e.target.closest('#cavSeg [data-sub]');if(sg){S.cavSub=sg.dataset.sub;renderCav();return}
 const sc=e.target.closest('#expSeg [data-sc]');if(sc){S.expSc=sc.dataset.sc;renderCav();return}
 const a=e.target.closest('[data-act]');if(!a||a.closest('.sheet'))return;const c=cav();const act=a.dataset.act;
 if(XP[act]){const [nm,fn]=XP[act];const [H,rows]=fn();await saveCSV(`${scopeName()}_${nm}_${today()}.csv`,H,rows);return}
 switch(act){
  case'newcav':newCav();break;case'demo':demo();break;case'delcav':delCav();break;
  case'planta':$('#inPlanta').click();break;
  case'plrm':if(c&&await ask('Remover a planta desta cavidade? As posições marcadas ficam guardadas.','Remover')){c.planta=null;await dbPut('cavs',c);renderAll()}break;
  case'png':if(c&&c.planta){toast('Gerando a planta anotada…');try{await saveFile(`${safe(c.code)}_planta_${today()}.png`,await plantaPNG(c))}catch(err){toast('Não foi possível gerar a imagem')}}else toast('Carregue a planta primeiro');break;
  case'fotos':exportFotos();break;
  case'labels':{const list=(S.tab==='col'?[c]:scopeCavs()).filter(Boolean).flatMap(x=>amOf(x.id));if(!list.length){toast('Nenhuma amostra para etiquetar');break}printHTML(labelsH(list));break}
  case'newlg':openLg(null);break;
  case'backup':backup();break;case'restore':$('#inBk').click();break;
 }
});
$('#fab').onclick=()=>{const f=FAB[S.tab];if(f)f[1]()};
$('#cavBtn').onclick=()=>{S.cavSub='dados';go('cav')};
$('#arPill').onclick=()=>toast(S.ar?'RA disponível neste aparelho':'RA indisponível: '+S.arWhy);
$('#inPlanta').onchange=e=>{loadPlanta(e.target.files[0]);e.target.value=''};
$('#inCam').onchange=$('#inGal').onchange=e=>{onPhotoFiles([...e.target.files]);e.target.value=''};
$('#inBk').onchange=e=>{if(e.target.files[0])restore(e.target.files[0]);e.target.value=''};
$('#cavForm').addEventListener('change',e=>{
 const c=cav();if(!c)return;
 if(e.target.id==='cProj'){c.proj=e.target.value;dbPut('cavs',c);renderAll();return}
 const k={cCode:'code',cNome:'nome',cCamp:'camp',cEq:'eq'}[e.target.id];if(!k)return;
 let v=e.target.value.trim();
 if(k==='code'){v=v.replace(/\s+/g,'_');for(const r of S.recs.filter(r=>r.cav===c.id)){r.code=`${v||'CAV'}_${r.tipo}_${pad(r.nn)}`;dbPut('recs',r)}for(const a of S.amostras.filter(a=>a.cav===c.id)){a.code=`${v||'CAV'}-A${pad3(a.nn)}`;dbPut('amostras',a)}}
 c[k]=v;dbPut('cavs',c);renderHead();renderAll();
});
$('#pjNew').onclick=()=>openProj(null);$('#pjEdit').onclick=()=>{const p=projOf(cav());if(p)openProj(p.id)};
$('#kRA').onclick=()=>{const c=cav(),ref=num($('#kRef').value)||1;if(ref<1)toast('Referência curta: use 1 m ou mais para uma aferição confiável');arStart('aferir',res=>{if(!(res.len>0))return;c.k=+(ref/res.len).toFixed(4);c.kMed=+res.len.toFixed(4);c.kRef=ref;c.kData=nowStr();dbPut('cavs',c);renderCav();toast(Math.abs(c.k-1)>.1?'Diferença acima de 10%: refaça com mais luz e textura no piso':'Aferição salva: fator '+nf(c.k,3))})};
$('#kClear').onclick=async()=>{const c=cav();if(c&&await ask('Remover a aferição desta cavidade? Medidas já salvas mantêm o fator usado na hora.','Remover')){delete c.k;delete c.kMed;delete c.kRef;delete c.kData;await dbPut('cavs',c);renderCav()}};
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!$('#dlg').hidden){$('#dlgNo').click();return}const top=SH.filter(s=>!s.hidden).pop();if(top){top.close();return}if(!$('#ficha').hidden)closeRec(false)});

/* ---------- início ---------- */
(async()=>{
 try{DB=await openDB()}catch(e){DB=null;storeFail(e)}
 try{for(const k of STORES)S[k]=await dbAll(k)}catch(e){storeFail(e)}
 await migrate();
 S.cur=LS.get('mt-cur');if(!cav())S.cur=S.cavs[0]?S.cavs[0].id:null;
 renderAll();
 S.ar=await arCheck();renderHead();renderCav();
 try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
 if(!IN_FRAME&&'serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
