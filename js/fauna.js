/* RTcav — ficha de monitoramento bioespeleológico e registros de fauna plotados */
const FGR={
 alvo:{n:'Espécie-alvo',s:'Ea',c:'#0b8277'},morc:{n:'Morcego',s:'Mo',c:'#33408f'},anuro:{n:'Anuro',s:'An',c:'#5f8a1c'},
 vert:{n:'Outro vertebrado',s:'Ve',c:'#8f3b76'},vest:{n:'Vestígio de fauna',s:'Vs',c:'#7a6a55'},outro:{n:'Outro registro',s:'Ou',c:'#555f66'}
};
const PRES_G=['anuro','morc','vert','vest'],PRES_N={anuro:'Anuros',morc:'Morcegos',vert:'Outros vertebrados',vest:'Vestígios de uso da cavidade por fauna (pegadas, ninho…)'};
const LPOS=['Externo','Meio','Interno'];
const SUBST=['Guano','Material vegetal','Fezes de vertebrado não voador','Detritos','Raízes','Carcaças','Bolotas de regurgitação'];
const FSCH=[
 {h:'Identificação',f:[{k:'data',l:'Data',t:'date',half:1},{k:'estacao',l:'Estação',t:'one',o:['Seca','Chuva'],half:1},{k:'hi',l:'Hora de início',t:'time',half:1},{k:'hf',l:'Hora de término',t:'time',half:1},{k:'equipe',l:'Equipe',t:'text'}]},
 {h:'Descrição física',copy:1,f:[
  {k:'zonacao',l:'Zonação',t:'many',o:['Eufótica','Penumbra','Afótica']},
  {k:'predom',l:'Predominância',t:'one',o:['Entrada','Penumbra','Afótica']},
  {k:'piso',l:'Piso',t:'many',o:['Seixos','Blocos','Argiloso','Sedimentos finos','Cascalho','Piso rochoso']},
  {k:'umid',l:'Umidade do solo',t:'many',o:['Úmido','Encharcado','Seco']},
  {k:'umidPred',l:'Predominância da umidade',t:'one',o:['Úmido','Encharcado','Seco']},
  {k:'veg',l:'Vegetação do entorno',t:'many',o:['Rasteira (gramíneas)','Arbustiva (até 1,80 m)','Arbórea (> 1,80 m)']},
  {k:'vegPorte',l:'Porte da vegetação arbórea',t:'many',o:['Pequeno porte','Médio porte','Grande porte']}]},
 {h:'Entorno (250 m)',copy:1,f:[
  {k:'conserv',l:'Estado de conservação do entorno',t:'one',o:['Bom','Médio','Ruim']},
  {k:'alter',l:'Alterações antrópicas observadas',t:'many',o:['Estrada','Lixo','Lavra','Desmatamento','Queimada','Turismo','Trilha']},
  {k:'alterOutro',l:'Outra alteração',t:'text'}]},
 {h:'Vestígios antrópicos na cavidade',copy:1,f:[
  {k:'vest',l:'Presença de vestígios',t:'many',o:['Pisoteamento excessivo','Resíduos de outros estudos','Lixo','Escavação','Pichação','Desplacamento teto/parede','Poeira']},
  {k:'vestOutro',l:'Outro vestígio',t:'text'}]},
 {h:'Hidrologia',copy:1,f:[
  {k:'poca',l:'Poça',t:'one',o:['Ativa','Seca']},
  {k:'curso',l:"Curso d'água",t:'one',o:['Perene','Intermitente']},
  {k:'hidro',l:'Outras feições',t:'many',o:['Condensação','Gotejamento','Percolação']}]},
 {h:'Substratos orgânicos',cus:'subst'},
 {h:'Contagem das espécies-alvo',cus:'cont'},
 {h:'Vertebrados e vestígios de fauna',cus:'regs'},
 {h:'Interações ecológicas',f:[{k:'inter',l:'Interações observadas',t:'many',o:['Parasitismo','Cópula','Alimentação','Predação','Cuidado parental']},{k:'assoc',l:'Associação entre substrato e fauna',t:'area',rows:2}]},
 {h:'Monitoramento climático',cus:'clima'},
 {h:'Outras observações',f:[{k:'obs',l:'Observações',t:'area'}],cus:'fotos'}
];
const FIS_KEYS=FSCH.filter(s=>s.copy).flatMap(s=>s.f.map(f=>f.k));
const fichasOf=id=>S.fichas.filter(f=>f.cav===id).sort((a,b)=>((b.data||'')+(b.hi||'')).localeCompare((a.data||'')+(a.hi||'')));
const fTot=fi=>(fi.cont||[]).reduce((s,r)=>s+(+r.n||0),0);

function newFicha(c){
 const p=projOf(c),prev=fichasOf(c.id)[0];
 return{id:uid(),cav:c.id,proj:c.proj||'',nn:nextNN(S.fichas,c.id),data:today(),hi:hhmm(),hf:'',equipe:c.eq||'',estacao:prev?prev.estacao:'',sub:{},cont:(p&&p.alvos||[]).map(a=>({o:a.o,f:a.f,m:a.m,n:0,obs:''})),regs:[],pres:{},clima:{bat:[]},fotos:[],obs:''};
}
function renderFic(){
 const c=cav(),box=$('#ficList');if(!c){box.innerHTML=noCavH();return}
 const fs=fichasOf(c.id),p=projOf(c);
 if(!fs.length){box.innerHTML=`<div class="empty">${CAVE_SVG}<h2>Nenhuma ficha nesta cavidade</h2><p>Toque em <b>+ Ficha</b> para abrir a ficha de monitoramento: descrição física, substratos, contagem das espécies-alvo, vertebrados com posição na planta, interações e leitura dos loggers.</p>${p&&p.alvos&&p.alvos.length?'':'<p class="small" style="margin-top:8px">Cadastre as espécies-alvo do projeto (OS) na aba Cavidade para a contagem já vir pronta.</p>'}</div>`;return}
 box.innerHTML=`<div class="vh"><h2>${fs.length} ficha${fs.length>1?'s':''}</h2><span class="mute">${esc(p?p.code:'sem projeto')}</span></div>`+fs.map(fi=>`<button class="rrow" data-open="fi:${esc(fi.id)}"><i class="sw" style="--c:var(--ac)"></i><span class="rm"><b>Ficha ${pad(fi.nn)} · ${fmtD(fi.data)}</b><span>${esc([fi.hi&&fi.hf?fi.hi+'–'+fi.hf:fi.hi,fi.estacao,fi.equipe].filter(Boolean).join(' · '))}</span></span><span class="rv">${fTot(fi)} ind.<small>${(fi.regs||[]).length} registro(s) de fauna</small></span></button>`).join('');
}

/* blocos personalizados da ficha */
const CUS={
 subst:fi=>SUBST.map(s=>`<div class="sbr"><span>${esc(s)}</span><div class="chips">${chipsH('sb'+fi.id+s,['Ausente','Recente','Antigo'],fi.sub[s]||[],true,null,`data-sb="${esc(s)}"`)}</div></div>`).join('')+'<p class="mute small" style="margin-top:8px">Para medir a área de um substrato, use a aba Recursos.</p>',
 cont:fi=>{const tot=fTot(fi);return (fi.cont.length?fi.cont.map((r,i)=>`<div class="cnt" data-i="${i}"><div class="cn"><small>${esc([r.o,r.f].filter(Boolean).join(' · ')||'—')}</small><i>${esc(r.m||'(sem nome)')}</i></div><div class="cc"><button type="button" class="cb" data-ct="dec" aria-label="Diminuir ${esc(r.m)}">−</button><input class="cv" inputmode="numeric" data-ct="n" value="${+r.n||0}" aria-label="Contagem de ${esc(r.m)}"><button type="button" class="cb p" data-ct="inc" aria-label="Somar ${esc(r.m)}">+</button></div><input class="t co" data-ct="obs" placeholder="Observações" value="${esc(r.obs||'')}"><button type="button" class="lnk" data-ct="plot">Plotar</button></div>`).join(''):'<p class="mute">O projeto (OS) desta cavidade não tem espécies-alvo cadastradas. Cadastre na aba Cavidade ou inclua abaixo.</p>')+`<p class="tot">Total: <b data-tot>${tot}</b> indivíduo(s)</p><details class="addsp"><summary>Incluir espécie fora da lista</summary><div class="g3"><input class="t" data-ns="o" placeholder="Ordem"><input class="t" data-ns="f" placeholder="Família"><input class="t" data-ns="m" placeholder="Morfoespécie"></div><button type="button" class="btn" data-ct="add">Incluir na contagem</button></details>`},
 regs:fi=>PRES_G.map(g=>{const rs=fi.regs.filter(r=>r.g===g),tot=rs.reduce((s,r)=>s+(+r.n||0),0),on=fi.pres[g]==='Presente'||rs.length;return `<div class="pg"><div class="pgh"><b><i class="dot" style="--c:${FGR[g].c}"></i>${esc(PRES_N[g])}</b><div class="chips">${chipsH('pr'+fi.id+g,['Ausente','Presente'],rs.length?'Presente':(fi.pres[g]||''),false,null,`data-pr="${g}"`)}</div></div>${on?rs.map(regRowH).join('')+`<button type="button" class="btn" data-rg="add:${g}">+ Registrar com foto e posição</button>${rs.length&&g!=='vest'?`<p class="mute small" style="margin:6px 0 0">Total: ${tot} indivíduo(s)</p>`:''}`:''}</div>`}).join('')+(()=>{const al=fi.regs.filter(r=>!PRES_G.includes(r.g));return `<div class="pg"><div class="pgh"><b><i class="dot" style="--c:${FGR.alvo.c}"></i>Espécies-alvo e outros registros plotados</b></div>${al.map(regRowH).join('')||'<p class="mute small" style="margin:0 0 8px">Use “Plotar” na contagem para marcar onde a espécie foi vista.</p>'}<button type="button" class="btn" data-rg="add:outro">+ Outro registro</button></div>`})(),
 clima:fi=>{const lg=S.loggers.filter(l=>l.cav===fi.cav);return LPOS.map(p=>{const v=fi.clima[p]||{},l=lg.find(x=>x.pos===p&&!x.ret)||lg.find(x=>x.pos===p);return `<div class="pg"><div class="pgh"><b>Leitura do logger ${p.toLowerCase()}</b><span class="mute small">${l?esc(l.serial||'sem nº de série'):'não cadastrado'}</span></div><div class="chips">${chipsH('cl'+fi.id+p,['Realizada','Não realizada','Não se aplica'],v.st||'',false,null,`data-cl="st" data-p="${p}"`)}</div><input class="t" style="margin-top:8px" data-cl="mot" data-p="${p}" placeholder="Motivo" value="${esc(v.mot||'')}"></div>`}).join('')+`<span class="f">Houve troca de bateria?</span><div class="chips">${chipsH('bt'+fi.id,['Logger externo','Logger meio','Logger interno','Não houve'],fi.clima.bat||[],true,null,'data-cl="bat"')}</div>`},
 fotos:fi=>`<span class="f">Fotos gerais</span>`+fotosH(fi.fotos,'fi'+fi.id)
};
const regRowH=r=>`<button type="button" class="rrow mini" data-rg="open:${esc(r.id)}"><i class="sw" style="--c:${(FGR[r.g]||FGR.outro).c}"></i><span class="rm"><b>${esc(r.tx||(FGR[r.g]||FGR.outro).n)}</b><span>${esc([r.n!=null&&r.n!==''?r.n+' ind.':'',r.px!=null?'na planta':'sem posição',r.fotos&&r.fotos.length?r.fotos.length+' foto(s)':''].filter(Boolean).join(' · '))}</span></span><span></span></button>`;

function fiBody(fi,isNew){
 const prev=isNew&&fichasOf(fi.cav)[0];
 return FSCH.map(s=>`<section class="fs"><h3>${esc(s.h)}</h3>${s.copy&&prev&&s.h==='Descrição física'?'<button type="button" class="lnk" data-a="copyfis">Copiar descrição física, entorno e hidrologia da ficha anterior</button>':''}${fieldsH(s.f||[],fi)}${s.cus?`<div data-cus="${s.cus}">${CUS[s.cus](fi)}</div>`:''}</section>`).join('');
}
function openFi(id){
 const c=cav();if(!c)return;const old=id?S.fichas.find(x=>x.id===id):null;
 const fi=old?cloneRec(old):newFicha(c),isNew=!old;
 for(const k of ['sub','pres'])fi[k]=fi[k]||{};fi.cont=fi.cont||[];fi.regs=fi.regs||[];fi.fotos=fi.fotos||[];fi.clima=fi.clima||{bat:[]};
 const el=openSheet({title:isNew?'Nova ficha de monitoramento':`Ficha ${pad(fi.nn)} · ${fmtD(fi.data)}`,sub:`${c.code||''} · ${projOf(c)?.code||'sem projeto'}`,color:'var(--ac)',body:fiBody(fi,isNew),foot:`${isNew?'':'<button class="btn danger" data-a="del">Excluir</button>'}<button class="btn" data-a="print">Imprimir</button><button class="btn pri grow" data-a="save">Salvar ficha</button>`});
 const bin=el.querySelector('.bin'),dirty=()=>{el._dirty=true};
 el.rr=k=>{const d=el.querySelector(`[data-cus="${k}"]`);if(d)d.innerHTML=CUS[k](fi)};
 bindForm(bin,fi,dirty);
 bindFotos(el.querySelector('[data-cus="fotos"]'),()=>fi.fotos,()=>el.rr('fotos'),dirty);
 const row=t=>fi.cont[+t.closest('.cnt').dataset.i];
 const setTot=()=>{const b=el.querySelector('[data-tot]');if(b)b.textContent=fTot(fi)};
 el.addEventListener('click',async e=>{
  const ct=e.target.closest('[data-ct]');
  if(ct&&ct.tagName==='BUTTON'){const a=ct.dataset.ct;
   if(a==='inc'||a==='dec'){const r=row(ct);r.n=Math.max(0,(+r.n||0)+(a==='inc'?1:-1));ct.parentNode.querySelector('.cv').value=r.n;setTot();dirty();if(a==='inc')try{navigator.vibrate&&navigator.vibrate(10)}catch(_){}}
   else if(a==='plot'){const r=row(ct);openReg(fi,el,{id:uid(),g:'alvo',tx:r.m,o:r.o,f:r.f,n:1,obs:'',px:null,py:null,fotos:[]},true)}
   else if(a==='add'){const g=k=>el.querySelector(`[data-ns="${k}"]`).value.trim();if(!g('m')){toast('Informe ao menos a morfoespécie');return}fi.cont.push({o:g('o'),f:g('f'),m:g('m'),n:0,obs:''});dirty();el.rr('cont')}
   return}
  const rg=e.target.closest('[data-rg]');
  if(rg){const[a,v]=rg.dataset.rg.split(':');if(a==='add')openReg(fi,el,{id:uid(),g:v,tx:'',n:v==='vest'?null:1,obs:'',px:null,py:null,fotos:[]},true);else{const r=fi.regs.find(x=>x.id===v);if(r)openReg(fi,el,r,false)}return}
  const a=e.target.closest('[data-a]');if(!a||!el.contains(a))return;
  if(a.dataset.a==='save'){const i=S.fichas.findIndex(x=>x.id===fi.id);fi.mod=nowStr();if(i>=0)S.fichas[i]=fi;else S.fichas.push(fi);await dbPut('fichas',fi);await el.close(true);renderAll();toast(`Ficha ${pad(fi.nn)} salva`)}
  else if(a.dataset.a==='del'){if(!await ask(`Excluir a ficha ${pad(fi.nn)} de ${fmtD(fi.data)}? Os registros de fauna dela também saem da planta.`,'Excluir'))return;S.fichas=S.fichas.filter(x=>x.id!==fi.id);await dbDel('fichas',fi.id);await el.close(true);renderAll();toast('Ficha excluída')}
  else if(a.dataset.a==='print')printHTML(fichaPrintH(fi));
  else if(a.dataset.a==='copyfis'){const prev=fichasOf(fi.cav)[0];if(!prev)return;for(const k of FIS_KEYS)fi[k]=cloneRec(prev[k]);dirty();bin.innerHTML=fiBody(fi,false);bindFotos(el.querySelector('[data-cus="fotos"]'),()=>fi.fotos,()=>el.rr('fotos'),dirty);toast('Descrição copiada da ficha '+pad(prev.nn))}
 });
 el.addEventListener('change',e=>{
  const t=e.target;
  if(t.dataset.sb){const s=t.dataset.sb;let v=new Set(fi.sub[s]||[]);t.checked?v.add(t.value):v.delete(t.value);if(t.checked&&t.value==='Ausente')v=new Set(['Ausente']);else if(t.checked)v.delete('Ausente');fi.sub[s]=[...v];dirty();el.rr('subst')}
  else if(t.dataset.pr){fi.pres[t.dataset.pr]=t.checked?t.value:'';if(t.value==='Ausente'&&t.checked&&fi.regs.some(r=>r.g===t.dataset.pr)){toast('Há registros deste grupo: exclua-os antes de marcar ausente');fi.pres[t.dataset.pr]='Presente'}dirty();el.rr('regs')}
  else if(t.dataset.cl==='st'){const p=t.dataset.p;fi.clima[p]=fi.clima[p]||{};fi.clima[p].st=t.checked?t.value:'';dirty()}
  else if(t.dataset.cl==='bat'){let v=new Set(fi.clima.bat||[]);t.checked?v.add(t.value):v.delete(t.value);if(t.checked&&t.value==='Não houve')v=new Set(['Não houve']);else if(t.checked)v.delete('Não houve');fi.clima.bat=[...v];dirty();el.rr('clima')}
 });
 el.addEventListener('input',e=>{
  const t=e.target;
  if(t.dataset.ct==='n'){const r=row(t);r.n=Math.max(0,parseInt(t.value,10)||0);setTot();dirty()}
  else if(t.dataset.ct==='obs'){row(t).obs=t.value;dirty()}
  else if(t.dataset.cl==='mot'){const p=t.dataset.p;fi.clima[p]=fi.clima[p]||{};fi.clima[p].mot=t.value;dirty()}
 });
}

/* registro de fauna (folha sobre a ficha) */
function openReg(fi,elF,reg,isNew){
 const r=cloneRec(reg);r.fotos=r.fotos||[];
 const gs=Object.keys(FGR).map(k=>({v:k,l:FGR[k].n,c:FGR[k].c}));
 const el=openSheet({title:isNew?'Novo registro de fauna':(r.tx||FGR[r.g].n),sub:`Ficha ${pad(fi.nn)} · ${fmtD(fi.data)}`,color:FGR[r.g].c,
  body:`<section class="fs">${fieldH({k:'g',l:'Grupo',t:'one',o:gs,req:1},r)}${fieldH({k:'tx',l:r.g==='vest'?'Identificação do vestígio':'Espécie / identificação',t:'text',list:'dlAlvos'},r)}${fieldH({k:'n',l:'Nº de indivíduos',t:'num'},r)}${fieldH({k:'obs',l:'Observações',t:'area',rows:2},r)}<span class="f">Posição na planta</span><div data-cus="pos">${posH(r)}</div><span class="f">Fotos</span><div data-cus="fotos">${fotosH(r.fotos,'rg'+r.id)}</div></section>`,
  foot:`${isNew?'':'<button class="btn danger" data-a="del">Excluir</button>'}<button class="btn pri grow" data-a="ok">Guardar registro</button>`});
 const dirty=()=>{el._dirty=true},rrF=()=>{el.querySelector('[data-cus="fotos"]').innerHTML=fotosH(r.fotos,'rg'+r.id)},rrP=()=>{el.querySelector('[data-cus="pos"]').innerHTML=posH(r)};
 bindForm(el.querySelector('.bin'),r,k=>{dirty();if(k==='g')el.style.setProperty('--c',FGR[r.g].c)});
 bindFotos(el.querySelector('[data-cus="fotos"]'),()=>r.fotos,rrF,dirty);
 el.addEventListener('click',async e=>{
  const a=e.target.closest('[data-a]');if(!a)return;
  if(a.dataset.a==='pos')pickOnMap(r.px!=null?[r.px,r.py]:null,FGR[r.g].c,xy=>{r.px=xy[0];r.py=xy[1];dirty();rrP()});
  else if(a.dataset.a==='ok'){const i=fi.regs.findIndex(x=>x.id===r.id);if(i>=0)fi.regs[i]=r;else fi.regs.push(r);if(PRES_G.includes(r.g))fi.pres[r.g]='Presente';elF._dirty=true;await el.close(true);elF.rr('regs');toast('Registro guardado na ficha (salve a ficha)')}
  else if(a.dataset.a==='del'){if(!await ask('Excluir este registro de fauna?','Excluir'))return;fi.regs=fi.regs.filter(x=>x.id!==r.id);elF._dirty=true;await el.close(true);elF.rr('regs')}
 });
}

/* versão para imprimir ou salvar em PDF */
function fichaPrintH(fi){
 const c=cavById(fi.cav),p=projOf(c),v=x=>Array.isArray(x)?(x.join(', ')||'—'):(x==null||x===''?'—':String(x));
 const tr=(l,x)=>`<tr><th>${esc(l)}</th><td>${esc(v(x))}</td></tr>`;
 let h=`<div class="pf"><h1>Ficha de campo — Monitoramento bioespeleológico</h1><p>${esc([p&&p.code,p&&p.nome].filter(Boolean).join(' — '))}</p><table>${tr('Cavidade',c.code)}${tr('Equipe',fi.equipe)}${tr('Data',fmtD(fi.data))}${tr('Horário',`${fi.hi||''} – ${fi.hf||''}`)}${tr('Estação',fi.estacao)}</table>`;
 for(const s of FSCH.slice(1)){
  h+=`<h2>${esc(s.h)}</h2>`;
  if(s.f)h+=`<table>${s.f.map(f=>tr(f.l,fi[f.k])).join('')}</table>`;
  if(s.cus==='subst')h+=`<table>${SUBST.map(x=>tr(x,fi.sub[x])).join('')}</table>`;
  if(s.cus==='cont')h+=`<table class="ct"><tr><th>Ordem</th><th>Família</th><th>Morfoespécie</th><th>Nº</th><th>Observações</th></tr>${fi.cont.map(r=>`<tr><td>${esc(r.o)}</td><td>${esc(r.f)}</td><td><i>${esc(r.m)}</i></td><td>${+r.n||0}</td><td>${esc(r.obs)}</td></tr>`).join('')}<tr><th colspan="3">Total</th><th>${fTot(fi)}</th><td></td></tr></table>`;
  if(s.cus==='regs')h+=`<table>${PRES_G.map(g=>{const rs=fi.regs.filter(r=>r.g===g);return tr(PRES_N[g],rs.length?rs.map(r=>`${r.tx||'s/ id'}${r.n?` (${r.n})`:''}`).join('; '):fi.pres[g])}).join('')}${tr('Espécies-alvo plotadas',fi.regs.filter(r=>!PRES_G.includes(r.g)).map(r=>`${r.tx||'s/ id'} (${r.n||1})`))}</table>`;
  if(s.cus==='clima')h+=`<table>${LPOS.map(x=>tr('Leitura do logger '+x.toLowerCase(),[fi.clima[x]?.st,fi.clima[x]?.mot].filter(Boolean).join(' — '))).join('')}${tr('Troca de bateria',fi.clima.bat)}</table>`;
 }
 return h+`<p class="ft">Gerado pelo RTcav em ${fmtD(nowStr())} · ${fi.regs.length} registro(s) de fauna e ${fi.fotos.length} foto(s) no aplicativo.</p></div>`;
}

/* planilhas */
function csvFichas(cs){
 const flds=FSCH.slice(1).flatMap(s=>s.f||[]);
 const H=['projeto','cavidade','ficha','data','hora_inicio','hora_termino','equipe','estacao',...flds.map(f=>f.k),...SUBST.map(s=>'substrato_'+safe(s).toLowerCase()),'total_individuos_alvo',...PRES_G.flatMap(g=>[`presenca_${g}`,`n_${g}`,`id_${g}`]),...LPOS.flatMap(p=>[`logger_${p.toLowerCase()}`,`motivo_${p.toLowerCase()}`]),'troca_bateria','n_registros_fauna','n_fotos'];
 const rows=[];for(const c of cs){const p=projOf(c);for(const fi of fichasOf(c.id).reverse()){rows.push([p&&p.code,c.code,fi.nn,fi.data,fi.hi,fi.hf,fi.equipe,fi.estacao,...flds.map(f=>fi[f.k]),...SUBST.map(s=>fi.sub[s]||''),fTot(fi),...PRES_G.flatMap(g=>{const rs=fi.regs.filter(r=>r.g===g);return[rs.length?'Presente':fi.pres[g]||'',rs.reduce((s,r)=>s+(+r.n||0),0)||'',rs.map(r=>r.tx).filter(Boolean).join('; ')]}),...LPOS.flatMap(x=>[fi.clima[x]?.st||'',fi.clima[x]?.mot||'']),fi.clima.bat||'',fi.regs.length,fi.fotos.length])}}
 return[H,rows];
}
function csvCont(cs){const H=['projeto','cavidade','ficha','data','estacao','ordem','familia','morfoespecie','n','observacoes'];const rows=[];for(const c of cs){const p=projOf(c);for(const fi of fichasOf(c.id).reverse())for(const r of fi.cont)rows.push([p&&p.code,c.code,fi.nn,fi.data,fi.estacao,r.o,r.f,r.m,+r.n||0,r.obs])}return[H,rows]}
function csvRegs(cs){const H=['projeto','cavidade','ficha','data','grupo','especie_id','ordem','familia','n','planta_x_pct','planta_y_pct','observacoes','n_fotos'];const rows=[];for(const c of cs){const p=projOf(c);for(const fi of fichasOf(c.id).reverse())for(const r of fi.regs)rows.push([p&&p.code,c.code,fi.nn,fi.data,(FGR[r.g]||FGR.outro).n,r.tx,r.o||'',r.f||'',r.n??'',r.px!=null?cn(r.px*100,1):'',r.py!=null?cn(r.py*100,1):'',r.obs,(r.fotos||[]).length])}return[H,rows]}
