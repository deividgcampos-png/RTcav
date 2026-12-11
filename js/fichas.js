/* RTcav — atividades da cavidade: tipos, fichas em etapas, registros de fauna, impressão e planilhas */
const TIPOS_AT={
 pro:{n:'Prospecção',nl:'Prospecção',c:'#D9C7A0',tint:'#332D22',ic:'M11 5a6 6 0 100 12 6 6 0 000-12zM20 20l-4.5-4.5',desc:'Registrar a cavidade e a entrada',ficha:'prospecção',ord:1,info:'Abre a ficha de prospecção: localização com GPS, entrada, litologia, feições e fotos.'},
 top:{n:'Topografia',nl:'Topografia',c:'#8FB3C9',tint:'#1F2C35',ic:'M12 3l6 10H6zM12 13v8M8 21h8',desc:'Planta, perfis e espeleometria',ficha:'topografia',ord:2,info:'Abre a ficha de topografia: espeleometria, grau de precisão, método e a planta baixa da cavidade.'},
 rel:{n:'Relevância',nl:'Análise de relevância',c:'#E8956A',tint:'#3A261B',ic:'M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3M7.5 15h9',desc:'Coletas bioespeleológicas e atributos',ficha:'relevância',ord:3,info:'Abre a ficha de relevância: coletas com etiquetas, registros de fauna, recursos tróficos e o checklist de atributos da IN 2/2017.'},
 mon:{n:'Monitoramento',nl:'Monitoramento',c:'#7FC8B4',tint:'#1F3530',ic:'M3 12h4l3-7 4 14 3-7h4',desc:'Campanha de fauna e leitura de loggers',ficha:'monitoramento',ord:4,info:'Abre a ficha de monitoramento: descrição física, substratos, contagem das espécies-alvo da OS, vertebrados, coletas e leitura dos loggers.'}
};
const T_ORD=['pro','top','rel','mon'];
const TT_AT=t=>TIPOS_AT[t]||TIPOS_AT.mon;
const icoAt=(t,s=22)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${TT_AT(t).ic}"/></svg>`;
const FGR={
 alvo:{n:'Espécie-alvo',s:'Ea',c:'#2fa58f'},morc:{n:'Morcego',s:'Mo',c:'#5b6ee0'},anuro:{n:'Anuro',s:'An',c:'#7aa82a'},
 vert:{n:'Outro vertebrado',s:'Ve',c:'#b24a98'},vest:{n:'Vestígio de fauna',s:'Vs',c:'#9a8566'},outro:{n:'Outro registro',s:'Ou',c:'#6f7c86'}
};
const PRES_G=['anuro','morc','vert','vest'],PRES_N={anuro:'Anuros',morc:'Morcegos',vert:'Outros vertebrados',vest:'Vestígios de uso por fauna (pegadas, ninho…)'};
const LPOS=['Externo','Meio','Interno'];
const SUBST=['Guano','Material vegetal','Fezes de vertebrado não voador','Detritos','Raízes','Carcaças','Bolotas de regurgitação'];
const LITOS=['Formação ferrífera / canga','Calcário','Quartzito','Arenito','Granito / gnaisse','Outra'];
const F_FIS=[
 {k:'zonacao',l:'Zonação',t:'many',o:['Eufótica','Penumbra','Afótica']},
 {k:'predom',l:'Predominância',t:'one',o:['Entrada','Penumbra','Afótica']},
 {k:'piso',l:'Piso',t:'many',o:['Seixos','Blocos','Argiloso','Sedimentos finos','Cascalho','Piso rochoso']},
 {k:'umid',l:'Umidade do solo',t:'many',o:['Úmido','Encharcado','Seco']},
 {k:'umidPred',l:'Predominância da umidade',t:'one',o:['Úmido','Encharcado','Seco']},
 {k:'veg',l:'Vegetação do entorno',t:'many',o:['Rasteira (gramíneas)','Arbustiva (até 1,80 m)','Arbórea (> 1,80 m)']},
 {k:'vegPorte',l:'Porte da vegetação arbórea',t:'many',o:['Pequeno porte','Médio porte','Grande porte']}];
const F_ENT=[
 {k:'conserv',l:'Estado de conservação do entorno (250 m)',t:'one',o:['Bom','Médio','Ruim']},
 {k:'alter',l:'Alterações antrópicas no entorno',t:'many',o:['Estrada','Lixo','Lavra','Desmatamento','Queimada','Turismo','Trilha']},
 {k:'alterOutro',l:'Outra alteração',t:'text'},
 {k:'vest',l:'Vestígios antrópicos na cavidade',t:'many',o:['Pisoteamento excessivo','Resíduos de outros estudos','Lixo','Escavação','Pichação','Desplacamento teto/parede','Poeira']},
 {k:'vestOutro',l:'Outro vestígio',t:'text'},
 {k:'poca',l:'Poça',t:'one',o:['Ativa','Seca']},
 {k:'curso',l:"Curso d'água",t:'one',o:['Perene','Intermitente']},
 {k:'hidro',l:'Outras feições hídricas',t:'many',o:['Condensação','Gotejamento','Percolação']}];
const FIS_KEYS=[...F_FIS,...F_ENT].map(f=>f.k);
const F_INTER=[{k:'inter',l:'Interações ecológicas',t:'many',o:['Parasitismo','Cópula','Alimentação','Predação','Cuidado parental']},{k:'assoc',l:'Associação entre substrato e fauna',t:'area',rows:2}];
const F_ESPEL=[{k:'ph',l:'Projeção horizontal (m)',t:'num',half:1},{k:'dl',l:'Desenvolvimento linear (m)',t:'num',half:1},{k:'area',l:'Área (m²)',t:'num',half:1},{k:'volume',l:'Volume (m³)',t:'num',half:1},{k:'desnivel',l:'Desnível (m)',t:'num',half:1},{k:'nbases',l:'Nº de bases topográficas',t:'num',half:1},{k:'bcra',l:'Grau de precisão (BCRA, ex.: 4C)',t:'text'},{k:'metodo',l:'Método e equipamento',t:'many',o:['Trena','Trena laser / Disto','Bússola e clinômetro','DistoX / topografia digital','Estação total']}];
const F_LOC=[{k:'lat',l:'Latitude (graus decimais)',t:'num',half:1},{k:'lon',l:'Longitude (graus decimais)',t:'num',half:1},{k:'utmE',l:'UTM E',t:'num',half:1},{k:'utmN',l:'UTM N',t:'num',half:1},{k:'utmZ',l:'Zona UTM',t:'text',half:1},{k:'alt',l:'Altitude (m)',t:'num',half:1},{k:'gpsPrec',l:'Precisão do GPS (m)',t:'num',half:1},{k:'datum',l:'Datum',t:'text',half:1},{k:'municipio',l:'Município',t:'text',half:1},{k:'uf',l:'UF',t:'text',half:1},{k:'acesso',l:'Acesso e referência',t:'area',rows:2}];
const F_ENTR=[{k:'entrada',l:'Tipo de entrada',t:'one',o:['Horizontal','Vertical (abismo)','Inclinada']},{k:'entL',l:'Largura da entrada (m)',t:'num',half:1},{k:'entA',l:'Altura da entrada (m)',t:'num',half:1},{k:'litologia',l:'Litologia',t:'one',o:LITOS},{k:'desenvEst',l:'Desenvolvimento estimado (m)',t:'num',half:1},{k:'agua',l:'Água no interior',t:'one',o:['Sim','Não'],half:1},{k:'feicoes',l:'Feições observadas',t:'many',o:['Espeleotemas','Blocos abatidos','Sedimentos','Raízes','Guano','Fauna visível']}];
const FLOW={mon:['ident','fis','ent','subst','cont','vert','col','inter','fin'],rel:['ident','col','vert','recs','atrib','fin'],top:['ident','espel','planta','fin'],pro:['ident','loc','entr','fin']};
const SECN={ident:'Identificação',fis:'Descrição física',ent:'Entorno, vestígios e hidrologia',subst:'Substratos e recursos tróficos',cont:'Espécies-alvo',vert:'Vertebrados e vestígios de fauna',col:'Coletas',inter:'Interações e monitoramento climático',fin:'Fotos e observações',recs:'Recursos tróficos',atrib:'Atributos de relevância',espel:'Espeleometria',planta:'Planta baixa',loc:'Localização',entr:'Entrada e feições'};

/* ---------- consultas ---------- */
const ativsOf=cid=>A('ativs').filter(a=>a.cav===cid).sort((a,b)=>((b.data||'')+(b.hi||'')).localeCompare((a.data||'')+(a.hi||'')));
const fTot=a=>(a.cont||[]).reduce((s,r)=>s+(+r.n||0),0);
function faseOf(c){let m=0,k='';for(const a of A('ativs'))if(a.cav===c.id){const o=TT_AT(a.tipo).ord;if(o>m){m=o;k=a.tipo}}return k}
const lastAt=c=>ativsOf(c.id)[0]||null;
function osOfCave(c){const ids=new Set((A('projs').filter(p=>(p.cavs||[]).includes(c.id))).map(p=>p.id));for(const a of A('ativs'))if(a.cav===c.id&&a.os)ids.add(a.os);return A('projs').filter(p=>ids.has(p.id))}
function lastOS(c){if(!c||!c.id)return null;const a=ativsOf(c.id).find(x=>x.os&&osById(x.os)&&!osById(x.os).del);return a?osById(a.os):osOfCave(c)[0]||null}
function zonasOf(c){const a=ativsOf(c.id).find(x=>x.tipo==='mon'&&(x.zonacao||[]).length);return a?a.zonacao:null}
function atSummary(a){
 const nAm=A('amostras').filter(x=>x.ativ===a.id).length,nRec=A('recs').filter(x=>x.ativ===a.id).length;
 if(a.tipo==='mon'){const lidos=LPOS.filter(p=>a.clima&&a.clima[p]&&a.clima[p].st==='Realizada').length;return [`${fTot(a)} ind. alvo`,nAm?`${nAm} coleta${nAm>1?'s':''}`:'',lidos?`${lidos} logger${lidos>1?'s':''} lido${lidos>1?'s':''}`:''].filter(Boolean).join(' · ')}
 if(a.tipo==='rel'){const c=cavById(a.cav),n=c.relev?Object.values(c.relev).filter(v=>v&&v.v).length:0;return [`${nAm} amostra${nAm===1?'':'s'}`,nRec?`${nRec} recurso${nRec>1?'s':''}`:'',n?`${n} atributos avaliados`:''].filter(Boolean).join(' · ')}
 if(a.tipo==='top')return [a.ph!=null?`PH ${nfx(a.ph)} m`:'',a.area!=null?`${nfx(a.area)} m²`:'',a.bcra?`BCRA ${a.bcra}`:''].filter(Boolean).join(' · ')||'espeleometria a preencher';
 return [a.lat!=null?'coordenadas registradas':'sem coordenadas',a.entrada?'entrada '+a.entrada.toLowerCase():''].filter(Boolean).join(' · ');
}
const atTitle=a=>`${TT_AT(a.tipo).n}${a.camp?' · campanha '+a.camp:''}`;
function osOptions(cid){const inC=new Set(osOfCave(cavById(cid)).map(p=>p.id));return[{v:'',l:'Sem OS'},...A('projs').sort((a,b)=>(inC.has(b.id)-inC.has(a.id))||(a.code||'').localeCompare(b.code||'')).map(p=>({v:p.id,l:`${p.code||'Sem código'}${p.tipo?' · '+p.tipo:''}`}))]}
function sugTipo(c){const f=faseOf(c);return f?T_ORD[Math.min(3,T_ORD.indexOf(f)+1)]:'pro'}
function sugOS(c,tipo){const n=TT_AT(tipo).n.toLowerCase(),has=p=>(p.tipo||'').toLowerCase().includes(n);return(osOfCave(c).find(p=>has(p)&&p.status!=='Concluída')||A('projs').find(p=>has(p)&&p.status==='Em andamento')||null)?.id||''}
function sugCamp(os,tipo,cid){if(!os)return tipo==='mon'?1:null;const cs=A('ativs').filter(a=>a.os===os&&a.tipo===tipo).map(a=>a.camp||0),cur=cs.length?Math.max(...cs):0;if(!cur)return 1;return A('ativs').some(a=>a.os===os&&a.tipo===tipo&&a.cav===cid&&a.camp===cur)?cur+1:cur}
async function ensureMember(osId,cid){const p=osById(osId);if(!p)return;p.cavs=p.cavs||[];if(!p.cavs.includes(cid)){p.cavs.push(cid);stamp(p);await dbPut('projs',p)}}

/* ---------- nova atividade: escolha do tipo, OS, campanha e equipe ---------- */
function newAtiv(c,st){
 const p=osById(st.os),prev=ativsOf(c.id).find(x=>x.tipo===st.tipo);
 const a={id:uid(),cav:c.id,os:st.os||'',tipo:st.tipo,camp:st.camp??null,data:st.data||today(),hi:hhmm(),hf:'',equipe:st.equipe||'',status:'rascunho',fotos:[],obs:''};
 if(st.tipo==='mon')Object.assign(a,{estacao:prev?prev.estacao:'',sub:{},cont:(p&&p.alvos||[]).map(x=>({o:x.o,f:x.f,m:x.m,n:0,obs:''})),regs:[],pres:{},clima:{bat:[]}});
 if(st.tipo==='rel')Object.assign(a,{regs:[],pres:{}});
 if(st.tipo==='top')Object.assign(a,{ph:c.ph??null,dl:null,area:c.area??null,volume:c.volume??null,desnivel:c.desnivel??null,nbases:null,bcra:'',metodo:[]});
 if(st.tipo==='pro')Object.assign(a,{lat:c.lat??null,lon:c.lon??null,utmE:c.utmE??null,utmN:c.utmN??null,utmZ:c.utmZ||'',alt:c.alt??null,gpsPrec:null,datum:'SIRGAS 2000',municipio:c.municipio||'',uf:c.uf||'',acesso:'',entrada:'',entL:null,entA:null,litologia:c.litologia||'',desenvEst:null,agua:'',feicoes:[]});
 return stamp(a);
}
function openNovaAtiv(cid,pre={}){
 const c=cavById(cid);if(!c.id||!can('at.create'))return;
 const st={tipo:pre.tipo||sugTipo(c),os:'',camp:null,data:today(),equipe:'',campEd:false};
 st.os=pre.os??sugOS(c,st.tipo);st.camp=pre.camp??sugCamp(st.os,st.tipo,c.id);
 const lastEq=()=>{const a=A('ativs').filter(x=>x.os===st.os&&x.equipe).sort((x,y)=>(y.data||'').localeCompare(x.data||''))[0];return a?a.equipe:(osById(st.os)?.equipe||'')};
 st.equipe=lastEq();
 const el=openSheet({title:'Nova atividade',sub:`${c.code||''}${c.nome?' · '+c.nome:''}`,color:'#FFD9A3',body:'',foot:`<button class="btn pri grow" data-a="go"></button>`});
 const bin=el.querySelector('.bin');
 const render=()=>{const T=TT_AT(st.tipo);
  bin.innerHTML=`<section class="fs"><span class="f" style="margin-top:4px">Tipo de atividade</span><div class="types">${T_ORD.map(t=>{const x=TT_AT(t);return `<button type="button" class="tcard" data-tp="${t}" aria-pressed="${t===st.tipo}" style="--c:${x.c};--tint:${x.tint}"><span style="color:${x.c}">${icoAt(t,24)}</span><b>${x.n}</b><small>${x.desc}</small></button>`}).join('')}</div>
  ${fieldH({k:'os',l:'Ordem de serviço',t:'sel',o:osOptions(c.id)},st)}<div class="row2" style="margin-top:8px"><button type="button" class="lnk" data-a="newos">+ Nova OS</button></div>
  ${fieldsH([{k:'camp',l:'Campanha',t:'num',half:1},{k:'data',l:'Data',t:'date',half:1}],st)}${fieldH({k:'equipe',l:'Equipe',t:'text',ph:'Nomes separados por vírgula'},st)}
  <p class="mute small" style="margin:6px 0 0">Lembrete de segurança: mínimo de 3 pessoas na cavidade.</p>
  <div class="note"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#FFD9A3" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 00-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0012 3z"/></svg><span>${esc(T.info)}</span></div></section>`;
  el.querySelector('[data-a="go"]').textContent='Abrir ficha de '+T.ficha;};
 bindForm(bin,st,k=>{if(k==='camp')st.campEd=true;if(k==='os'){if(!st.campEd)st.camp=sugCamp(st.os,st.tipo,c.id);st.equipe=st.equipe||lastEq();render()}});
 el.addEventListener('click',async e=>{
  const tp=e.target.closest('[data-tp]');if(tp){st.tipo=tp.dataset.tp;if(!pre.os)st.os=sugOS(c,st.tipo)||st.os;if(!st.campEd)st.camp=sugCamp(st.os,st.tipo,c.id);render();return}
  const b=e.target.closest('[data-a]');if(!b)return;
  if(b.dataset.a==='newos')openOSEdit(null,{onSaved:p=>{st.os=p.id;if(!st.campEd)st.camp=sugCamp(st.os,st.tipo,c.id);render()},tipo:TT_AT(st.tipo).n});
  else if(b.dataset.a==='go'){const a=newAtiv(c,st);S.ativs.push(a);await dbPut('ativs',a);if(a.os)await ensureMember(a.os,c.id);await el.close(true);renderAll();openAt(a.id,0)}
 });
 render();
}

/* ---------- blocos personalizados ---------- */
const regRowH=r=>`<button type="button" class="rrow" data-rg="open:${esc(r.id)}"><i class="sw" style="--c:${(FGR[r.g]||FGR.outro).c}"></i><span class="rm"><b>${esc(r.tx||(FGR[r.g]||FGR.outro).n)}</b><span>${esc([r.n!=null&&r.n!==''?r.n+' ind.':'',r.px!=null?'na planta':'sem posição',r.fotos&&r.fotos.length?r.fotos.length+' foto(s)':''].filter(Boolean).join(' · '))}</span></span><span></span></button>`;
const CUS={
 subst:a=>{a.sub=a.sub||{};return SUBST.map(s=>`<div class="sbr"><span>${esc(s)}</span><div class="chips">${chipsH('sb'+a.id+s,['Ausente','Recente','Antigo'],a.sub[s]||[],true,null,`data-sb="${esc(s)}"`)}</div></div>`).join('')},
 recs:a=>{const rs=recsOf(a.cav,a.id);return `${rs.map(recRowH).join('')||'<p class="mute small" style="margin:0 0 8px">Nenhum recurso trófico medido nesta atividade.</p>'}<div class="row2" style="margin-top:6px"><button type="button" class="btn" data-a="addrec">+ Recurso trófico</button></div>`},
 cont:a=>{const tot=fTot(a),reg=(a.cont||[]).filter(r=>+r.n>0).length,p=osById(a.os);return `<div class="totc"><span><b data-tot>${tot}</b>indivíduos</span><span class="mute small" data-reg>${reg} de ${(a.cont||[]).length} espécies</span></div><p class="mute small" style="margin:0 0 4px">${p?'Lista da '+esc(p.code):'Sem OS: inclua as espécies abaixo'} · toque em + a cada indivíduo</p>`+(a.cont||[]).map((r,i)=>`<div class="cnt" data-i="${i}"><div class="cn"><b>${esc(r.m||'(sem nome)')}</b><span>${esc([r.o,r.f].filter(Boolean).join(' · ')||'—')}<button type="button" class="plot" data-ct="plot"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6-5.5-6-10a6 6 0 0112 0c0 4.5-6 10-6 10z"/><circle cx="12" cy="11" r="2"/></svg>plotar</button></span><input class="t" data-ct="obs" placeholder="Observação" value="${esc(r.obs||'')}"></div><div class="cc"><button type="button" class="cb" data-ct="dec" aria-label="Diminuir ${esc(r.m)}">−</button><input class="cv${+r.n?'':' z'}" inputmode="numeric" data-ct="n" value="${+r.n||0}" aria-label="Contagem de ${esc(r.m)}"><button type="button" class="cb p" data-ct="inc" aria-label="Somar ${esc(r.m)}">+</button></div></div>`).join('')+`<details class="addsp"><summary>+ Espécie fora da lista</summary><div class="g3"><input class="t" data-ns="o" placeholder="Ordem"><input class="t" data-ns="f" placeholder="Família"><input class="t" data-ns="m" placeholder="Morfoespécie"></div><button type="button" class="btn" data-ct="add">Incluir na contagem</button></details>`},
 regs:a=>{a.regs=a.regs||[];a.pres=a.pres||{};return PRES_G.map(g=>{const rs=a.regs.filter(r=>r.g===g),tot=rs.reduce((s,r)=>s+(+r.n||0),0),on=a.pres[g]==='Presente'||rs.length;return `<div class="pg"><div class="pgh"><b><i class="dot" style="--c:${FGR[g].c}"></i>${esc(PRES_N[g])}</b><div class="chips">${chipsH('pr'+a.id+g,['Ausente','Presente'],rs.length?'Presente':(a.pres[g]||''),false,null,`data-pr="${g}"`)}</div></div>${on?rs.map(regRowH).join('')+`<button type="button" class="btn" data-rg="add:${g}">+ Registrar com foto e posição</button>${rs.length&&g!=='vest'?`<p class="mute small" style="margin:6px 0 0">Total: ${tot} indivíduo(s)</p>`:''}`:''}</div>`}).join('')+(()=>{const al=a.regs.filter(r=>!PRES_G.includes(r.g));return `<div class="pg"><div class="pgh"><b><i class="dot" style="--c:${FGR.alvo.c}"></i>Espécies plotadas e outros registros</b></div>${al.map(regRowH).join('')||'<p class="mute small" style="margin:0 0 8px">Use “plotar” na contagem para marcar onde a espécie foi vista.</p>'}<button type="button" class="btn" data-rg="add:outro">+ Outro registro</button></div>`})()},
 col:a=>{const as=amOf(a.cav,a.id);return `${as.map(amRowH).join('')||'<p class="mute small" style="margin:0 0 8px">Nenhuma amostra nesta atividade.</p>'}<div class="row2" style="margin-top:6px"><button type="button" class="btn pri" data-a="addam">+ Amostra</button>${as.length?'<button type="button" class="btn" data-a="labels">Imprimir etiquetas</button>':''}</div>`},
 clima:a=>{a.clima=a.clima||{bat:[]};const lg=A('loggers').filter(l=>l.cav===a.cav);return LPOS.map(p=>{const v=a.clima[p]||{},l=lg.find(x=>x.pos===p&&!x.ret)||lg.find(x=>x.pos===p);return `<div class="pg"><div class="pgh"><b>Leitura do logger ${p.toLowerCase()}</b><span class="mute small">${l?esc(l.serial||'sem nº de série'):'não cadastrado'}</span></div><div class="chips">${chipsH('cl'+a.id+p,['Realizada','Não realizada','Não se aplica'],v.st||'',false,null,`data-cl="st" data-p="${p}"`)}</div><input class="t" style="margin-top:8px" data-cl="mot" data-p="${p}" placeholder="Motivo" value="${esc(v.mot||'')}"></div>`}).join('')+`<span class="f">Houve troca de bateria?</span><div class="chips">${chipsH('bt'+a.id,['Logger externo','Logger meio','Logger interno','Não houve'],a.clima.bat||[],true,null,'data-cl="bat"')}</div>`},
 fotos:a=>`<span class="f">Fotos</span><div data-cus="fotos">${fotosH(a.fotos||[],'at'+a.id)}</div>`,
 planta:a=>{const c=cavById(a.cav);return c.planta?`<img class="plth" src="${burl('pl-'+c.id,c.planta)}" alt="Planta baixa de ${esc(c.code)}"><p class="mute small">Imagem de ${c.plW||'?'} × ${c.plH||'?'} px. Ela vale para a cavidade toda: os pinos de fauna, coletas e recursos ficam sobre ela.</p><div class="row2"><button type="button" class="btn" data-a="planta">Trocar planta</button></div>`:`<p class="mute">Carregue a planta baixa resultante desta topografia (JPG ou PNG). Se estiver em PDF ou CAD, exporte uma imagem antes.</p><div class="row2"><button type="button" class="btn pri" data-a="planta">Carregar planta</button></div>`},
 gps:a=>`<div class="row2" style="margin-top:4px"><button type="button" class="btn ac" data-a="gps"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7"/></svg>Usar GPS do celular</button></div><p class="mute small" style="margin:6px 0 0">Na entrada, com céu aberto. A conversão para UTM é feita na hora.</p>`
};
function secH(id,a,isNewFirst){
 const c=cavById(a.cav);
 switch(id){
  case'ident':return fieldsH([{k:'data',l:'Data',t:'date',half:1},{k:'camp',l:'Campanha',t:'num',half:1},{k:'hi',l:'Hora de início',t:'time',half:1},{k:'hf',l:'Hora de término',t:'time',half:1},...(a.tipo==='mon'?[{k:'estacao',l:'Estação',t:'one',o:['Seca','Chuva']}]:[]),{k:'equipe',l:'Equipe',t:'text'},{k:'os',l:'Ordem de serviço',t:'sel',o:osOptions(a.cav)}],a);
  case'fis':{const prev=ativsOf(a.cav).find(x=>x.tipo==='mon'&&x.id!==a.id&&(x.zonacao||[]).length);return (prev?`<button type="button" class="lnk" data-a="copyfis">Copiar descrição, entorno e hidrologia da ${esc(atTitle(prev).toLowerCase())}</button>`:'')+fieldsH(F_FIS,a)}
  case'ent':return fieldsH(F_ENT,a);
  case'subst':return CUS.subst(a)+`<h3 style="font-size:19px;margin:20px 0 6px">Recursos tróficos medidos</h3>`+CUS.recs(a);
  case'cont':return CUS.cont(a);
  case'vert':return CUS.regs(a);
  case'col':return CUS.col(a);
  case'inter':return fieldsH(F_INTER,a)+`<h3 style="font-size:19px;margin:20px 0 0">Monitoramento climático</h3>`+CUS.clima(a);
  case'fin':return fieldH({k:'obs',l:'Observações',t:'area',rows:4},a)+CUS.fotos(a);
  case'recs':return CUS.recs(a);
  case'atrib':return relevH(c);
  case'espel':return fieldsH(F_ESPEL,a)+'<p class="mute small" style="margin-top:10px">Ao concluir a atividade, a espeleometria vai para o cadastro da cavidade.</p>';
  case'planta':return CUS.planta(a);
  case'loc':return CUS.gps(a)+fieldsH(F_LOC,a);
  case'entr':return fieldsH(F_ENTR,a);
 }
 return '';
}

/* ---------- ficha em etapas (salva sozinha no aparelho) ---------- */
function openAt(id,step){
 const a=S.ativs.find(x=>x.id===id);if(!a)return;const c=cavById(a.cav),T=TT_AT(a.tipo),flow=FLOW[a.tipo]||FLOW.mon;
 let i=Math.max(0,Math.min(step??0,flow.length-1));
 const subOf=()=>[c.code,a.camp?'campanha '+a.camp:'',osById(a.os)?.code,fmtD(a.data)].filter(Boolean).join(' · ');
 const el=openSheet({title:T.n,sub:subOf(),color:T.c,body:'',
  right:`<span class="saved" data-saved>${a.status==='concluída'?'Concluída':'Salvo'}</span><button class="ib" data-menu aria-label="Mais ações"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01"/></svg></button>`,
  top:`<div class="prog"><div><div class="prow"><select aria-label="Ir para a seção" data-sec>${flow.map((s,j)=>`<option value="${j}">${esc(SECN[s])}</option>`).join('')}</select><span data-secn></span></div><div class="bars" data-bars>${flow.map((s,j)=>`<button type="button" data-go="${j}" aria-label="Seção ${j+1}: ${esc(SECN[s])}"><i></i></button>`).join('')}</div></div></div>`,
  foot:`<button class="btn" data-a="prev">Anterior</button><button class="btn pri grow" data-a="next"></button>`});
 el.style.setProperty('--tint',T.tint);
 const bin=el.querySelector('.bin'),body=el.querySelector('.body');
 const saved=()=>{const s=el.querySelector('[data-saved]');if(s)s.textContent='Salvo '+hhmm()};
 const touch=()=>autosave('ativs',a,500,saved);
 const render=()=>{
  const sid=flow[i];bin.innerHTML=`<section class="fs"><h3>${esc(SECN[sid])}</h3>${secH(sid,a)}</section>`;
  el.querySelector('[data-sec]').value=String(i);el.querySelector('[data-secn]').textContent=`seção ${i+1} de ${flow.length}`;
  el.querySelectorAll('[data-go]').forEach((b,j)=>{b.className=j<i?'done':j===i?'cur':''});
  el.querySelector('[data-a="prev"]').disabled=i===0;
  el.querySelector('[data-a="next"]').textContent=i<flow.length-1?'Próxima: '+SECN[flow[i+1]]:(a.status==='concluída'?'Fechar ficha':'Concluir atividade');
  body.scrollTop=0;
 };
 el.render=render;
 bindForm(bin,a,k=>{if(k==='data'||k==='camp'||k==='os'){el.querySelector('.sub').textContent=subOf();if(k==='os'&&a.os)ensureMember(a.os,a.cav)}if((k==='lat'||k==='lon')&&a.lat!=null&&a.lon!=null){const u=toUTM(a.lat,a.lon);a.utmE=u.E;a.utmN=u.N;a.utmZ=u.zona;const q=s=>bin.querySelector(`[data-k="${s}"]`);if(q('utmE')){q('utmE').value=u.E;q('utmN').value=u.N;q('utmZ').value=u.zona}}touch()});
 const row=t=>a.cont[+t.closest('.cnt').dataset.i];
 const setTot=()=>{const b=bin.querySelector('[data-tot]');if(b)b.textContent=fTot(a);const r=bin.querySelector('[data-reg]');if(r)r.textContent=`${a.cont.filter(x=>+x.n>0).length} de ${a.cont.length} espécies`};
 const conclude=async()=>{
  if(a.status!=='concluída'){a.status='concluída';if(!a.hf)a.hf=hhmm()}
  if(a.tipo==='top'){const ks=['ph','area','desnivel','volume'],diff=ks.some(k=>a[k]!=null&&c[k]!=null&&c[k]!==a[k]),hasV=ks.some(k=>a[k]!=null);if(hasV&&(!diff||await ask('Atualizar a espeleometria do cadastro da cavidade com os valores desta topografia?','Atualizar'))){for(const k of ks)if(a[k]!=null)c[k]=a[k];if(a.dl!=null)c.dl=a.dl;await flushSave('cavs',c)}}
  if(a.tipo==='pro'){let ch=false;for(const k of ['lat','lon','utmE','utmN','utmZ','alt','municipio','uf','litologia'])if((c[k]==null||c[k]==='')&&a[k]!=null&&a[k]!==''){c[k]=a[k];ch=true}if(ch)await flushSave('cavs',c)}
  if(a.os)await ensureMember(a.os,a.cav);
  await flushSave('ativs',a);await el.close(true);renderAll();toast(atTitle(a)+' concluída');
 };
 el.onClose=()=>{flushSave('ativs',a);setTimeout(renderAll,0)};
 el.addEventListener('click',async e=>{
  const t=e.target;
  const mb=t.closest('[data-menu]');if(mb){const m=el.querySelector('.menu');if(m){m.remove();return}const d=document.createElement('div');d.className='menu';d.innerHTML=`<button type="button" data-a="print">Imprimir ou salvar PDF</button>${a.status==='concluída'?'<button type="button" data-a="reopen">Voltar para rascunho</button>':''}${can('at.del')?'<button type="button" class="del" data-a="del">Excluir atividade</button>':''}`;el.querySelector('header').append(d);return}
  if(!t.closest('.menu')){const m=el.querySelector('.menu');if(m)m.remove()}
  const go=t.closest('[data-go]');if(go){i=+go.dataset.go;render();return}
  const ct=t.closest('[data-ct]');
  if(ct&&ct.tagName==='BUTTON'){const k=ct.dataset.ct;
   if(k==='inc'||k==='dec'){const r=row(ct);r.n=Math.max(0,(+r.n||0)+(k==='inc'?1:-1));const v=ct.parentNode.querySelector('.cv');v.value=r.n;v.classList.toggle('z',!r.n);setTot();touch();if(k==='inc')try{navigator.vibrate&&navigator.vibrate(10)}catch(_){}}
   else if(k==='plot'){const r=row(ct);openReg(a,el,{id:uid(),g:'alvo',tx:r.m,o:r.o,f:r.f,n:1,obs:'',px:null,py:null,fotos:[]},true)}
   else if(k==='add'){const g=s=>bin.querySelector(`[data-ns="${s}"]`).value.trim();if(!g('m')){toast('Informe ao menos a morfoespécie');return}a.cont.push({o:g('o'),f:g('f'),m:g('m'),n:0,obs:''});touch();render()}
   return}
  const rg=t.closest('[data-rg]');
  if(rg){const[k,v]=rg.dataset.rg.split(':');if(k==='add')openReg(a,el,{id:uid(),g:v,tx:'',n:v==='vest'?null:1,obs:'',px:null,py:null,fotos:[]},true);else{const r=a.regs.find(x=>x.id===v);if(r)openReg(a,el,r,false)}return}
  const rm=t.closest('[data-rmf]');if(rm){a.fotos.splice(+rm.dataset.rmf,1);touch();render();return}
  const ph=t.closest('[data-ph]');if(ph){a.fotos=a.fotos||[];pickPhotos(a.fotos,()=>{touch();render()},ph.dataset.ph==='cam');return}
  const rf=t.closest('[data-rf]');if(rf){RELF=rf.dataset.rf;render();return}
  const op=t.closest('[data-open]');if(op){const[k,v]=op.dataset.open.split(':');if(k==='am')openAm(v,{onSaved:render});else if(k==='rec')openRec(v,{onSaved:render});return}
  const b=t.closest('[data-a]');if(!b||!el.contains(b))return;
  switch(b.dataset.a){
   case'prev':if(i>0){i--;render()}break;
   case'next':if(i<flow.length-1){i++;render()}else if(a.status==='concluída'){await el.close(true)}else await conclude();break;
   case'addam':openAm(null,{ativ:a.id,onSaved:render});break;
   case'addrec':openRec(null,{ativ:a.id,onSaved:render});break;
   case'labels':{const l=amOf(a.cav,a.id);if(l.length)printHTML(labelsH(l));break}
   case'planta':PLANTA_FOR={cid:a.cav,done:render};$('#inPlanta').click();break;
   case'gps':getGPS(a,()=>{touch();render()});break;
   case'copyfis':{const prev=ativsOf(a.cav).find(x=>x.tipo==='mon'&&x.id!==a.id&&(x.zonacao||[]).length);if(prev){for(const k of FIS_KEYS)a[k]=cloneRec(prev[k]);touch();render();toast('Descrição copiada')}break}
   case'print':printHTML(atPrintH(a));break;
   case'reopen':a.status='rascunho';touch();el.querySelector('[data-saved]').textContent='Rascunho';render();break;
   case'del':if(await ask(`Excluir ${atTitle(a).toLowerCase()} de ${fmtD(a.data)}? Ela vai para os itens excluídos (aba Mais) e pode ser restaurada.`,'Excluir')){await softDel('ativs',a);await el.close(true);renderAll();toast('Atividade excluída')}break;
  }
 });
 el.addEventListener('change',e=>{
  const t=e.target;
  if(t.dataset.sec!=null&&t.matches('[data-sec]')){i=+t.value;render();return}
  if(t.dataset.sb){const s=t.dataset.sb;let v=new Set(a.sub[s]||[]);t.checked?v.add(t.value):v.delete(t.value);if(t.checked&&t.value==='Ausente')v=new Set(['Ausente']);else if(t.checked)v.delete('Ausente');a.sub[s]=[...v];touch();render()}
  else if(t.dataset.pr){const g=t.dataset.pr;a.pres[g]=t.checked?t.value:'';if(t.value==='Ausente'&&t.checked&&a.regs.some(r=>r.g===g)){toast('Há registros deste grupo: exclua-os antes de marcar ausente');a.pres[g]='Presente'}touch();render()}
  else if(t.dataset.cl==='st'){const p=t.dataset.p;a.clima[p]=a.clima[p]||{};a.clima[p].st=t.checked?t.value:'';touch()}
  else if(t.dataset.cl==='bat'){let v=new Set(a.clima.bat||[]);t.checked?v.add(t.value):v.delete(t.value);if(t.checked&&t.value==='Não houve')v=new Set(['Não houve']);else if(t.checked)v.delete('Não houve');a.clima.bat=[...v];touch();render()}
  else if(t.dataset.rl){const cc=cavById(a.cav);cc.relev=cc.relev||{};cc.relev[t.dataset.rl]={...(cc.relev[t.dataset.rl]||{}),v:t.checked?t.value:''};relSave(cc);relUpdBar(bin,cc)}
 });
 el.addEventListener('input',e=>{
  const t=e.target;
  if(t.dataset.ct==='n'){const r=row(t);r.n=Math.max(0,parseInt(t.value,10)||0);t.classList.toggle('z',!r.n);setTot();touch()}
  else if(t.dataset.ct==='obs'){row(t).obs=t.value;touch()}
  else if(t.dataset.cl==='mot'){const p=t.dataset.p;a.clima[p]=a.clima[p]||{};a.clima[p].mot=t.value;touch()}
  else if(t.dataset.rlo){const cc=cavById(a.cav);cc.relev=cc.relev||{};cc.relev[t.dataset.rlo]={...(cc.relev[t.dataset.rlo]||{}),obs:t.value};relSave(cc)}
 });
 render();
 return el;
}
function getGPS(a,done){
 if(IN_FRAME||!navigator.geolocation){toast('GPS indisponível aqui. Use o app instalado no celular.');return}
 toast('Obtendo posição…');
 navigator.geolocation.getCurrentPosition(p=>{const q=p.coords;a.lat=+q.latitude.toFixed(6);a.lon=+q.longitude.toFixed(6);a.gpsPrec=Math.round(q.accuracy);if(q.altitude!=null)a.alt=Math.round(q.altitude);const u=toUTM(a.lat,a.lon);a.utmE=u.E;a.utmN=u.N;a.utmZ=u.zona;toast(`Posição registrada (± ${a.gpsPrec} m)`);done()},err=>toast('Não foi possível obter a posição: '+(err.message||'permissão negada')),{enableHighAccuracy:true,timeout:30000,maximumAge:0});
}

/* registro de fauna (folha sobre a ficha) */
function openReg(a,elA,reg,isNew){
 const r=cloneRec(reg);r.fotos=r.fotos||[];
 const gs=Object.keys(FGR).map(k=>({v:k,l:FGR[k].n,c:FGR[k].c}));
 const el=openSheet({title:isNew?'Novo registro de fauna':(r.tx||FGR[r.g].n),sub:atTitle(a)+' · '+fmtD(a.data),color:FGR[r.g].c,
  body:`<section class="fs">${fieldH({k:'g',l:'Grupo',t:'one',o:gs,req:1},r)}${fieldH({k:'tx',l:r.g==='vest'?'Identificação do vestígio':'Espécie / identificação',t:'text',list:'dlAlvos'},r)}${fieldH({k:'n',l:'Nº de indivíduos',t:'num'},r)}${fieldH({k:'obs',l:'Observações',t:'area',rows:2},r)}<span class="f">Posição na planta</span><div data-cus="pos">${posH(r)}</div><span class="f">Fotos</span><div data-cus="fotos">${fotosH(r.fotos,'rg'+r.id)}</div></section>`,
  foot:`${isNew?'':'<button class="btn danger" data-a="del">Excluir</button>'}<button class="btn pri grow" data-a="ok">Guardar registro</button>`});
 const dirty=()=>{el._dirty=true},rrF=()=>{el.querySelector('[data-cus="fotos"]').innerHTML=fotosH(r.fotos,'rg'+r.id)},rrP=()=>{el.querySelector('[data-cus="pos"]').innerHTML=posH(r)};
 bindForm(el.querySelector('.bin'),r,k=>{dirty();if(k==='g')el.style.setProperty('--c',FGR[r.g].c)});
 bindFotos(el.querySelector('[data-cus="fotos"]'),()=>r.fotos,rrF,dirty);
 el.addEventListener('click',async e=>{
  const b=e.target.closest('[data-a]');if(!b)return;
  if(b.dataset.a==='pos')pickOnMap(r.px!=null?[r.px,r.py]:null,FGR[r.g].c,xy=>{r.px=xy[0];r.py=xy[1];dirty();rrP()},a.cav);
  else if(b.dataset.a==='ok'){a.regs=a.regs||[];const i=a.regs.findIndex(x=>x.id===r.id);if(i>=0)a.regs[i]=r;else a.regs.push(r);if(PRES_G.includes(r.g)){a.pres=a.pres||{};a.pres[r.g]='Presente'}await flushSave('ativs',a);await el.close(true);elA.render&&elA.render();toast('Registro guardado')}
  else if(b.dataset.a==='del'){if(!await ask('Excluir este registro de fauna?','Excluir'))return;a.regs=a.regs.filter(x=>x.id!==r.id);await flushSave('ativs',a);await el.close(true);elA.render&&elA.render()}
 });
}

/* ---------- impressão (salvar em PDF pelo Chrome) ---------- */
function atPrintH(a){
 const c=cavById(a.cav),p=osById(a.os),v=x=>Array.isArray(x)?(x.join(', ')||'—'):(x==null||x===''?'—':String(x).replace('.',','));
 const tr=(l,x)=>`<tr><th>${esc(l)}</th><td>${esc(v(x))}</td></tr>`,tbl=fs=>`<table>${fs.map(f=>tr(f.l,a[f.k])).join('')}</table>`;
 let h=`<div class="pf"><h1>Ficha de campo — ${esc(TT_AT(a.tipo).nl)}${a.camp?' · campanha '+a.camp:''}</h1><p>${esc([p&&p.code,p&&p.nome].filter(Boolean).join(' — '))}</p><table>${tr('Cavidade',[c.code,c.nome].filter(Boolean).join(' — '))}${tr('Município',[c.municipio,c.uf].filter(Boolean).join(' – '))}${tr('Equipe',a.equipe)}${tr('Data',fmtD(a.data))}${tr('Horário',`${a.hi||''} – ${a.hf||''}`)}${a.tipo==='mon'?tr('Estação',a.estacao):''}${tr('Situação',a.status)}</table>`;
 for(const sid of (FLOW[a.tipo]||[]).slice(1)){
  h+=`<h2>${esc(SECN[sid])}</h2>`;
  if(sid==='fis')h+=tbl(F_FIS);else if(sid==='ent')h+=tbl(F_ENT);else if(sid==='espel')h+=tbl(F_ESPEL);else if(sid==='loc')h+=tbl(F_LOC);else if(sid==='entr')h+=tbl(F_ENTR);
  else if(sid==='subst')h+=`<table>${SUBST.map(x=>tr(x,(a.sub||{})[x])).join('')}</table>`+recPrint(a);
  else if(sid==='recs')h+=recPrint(a);
  else if(sid==='cont')h+=`<table class="ct"><tr><th>Ordem</th><th>Família</th><th>Morfoespécie</th><th>Nº</th><th>Observações</th></tr>${(a.cont||[]).map(r=>`<tr><td>${esc(r.o)}</td><td>${esc(r.f)}</td><td><i>${esc(r.m)}</i></td><td>${+r.n||0}</td><td>${esc(r.obs)}</td></tr>`).join('')}<tr><th colspan="3">Total</th><th>${fTot(a)}</th><td></td></tr></table>`;
  else if(sid==='vert')h+=`<table>${PRES_G.map(g=>{const rs=(a.regs||[]).filter(r=>r.g===g);return tr(PRES_N[g],rs.length?rs.map(r=>`${r.tx||'s/ id'}${r.n?` (${r.n})`:''}`).join('; '):(a.pres||{})[g])}).join('')}${tr('Espécies plotadas',(a.regs||[]).filter(r=>!PRES_G.includes(r.g)).map(r=>`${r.tx||'s/ id'} (${r.n||1})`))}</table>`;
  else if(sid==='col'){const l=amOf(a.cav,a.id);h+=l.length?`<table class="ct"><tr><th>Código</th><th>Táxon</th><th>Nº</th><th>Zona / micro-hábitat</th><th>Fixador</th></tr>${l.map(x=>`<tr><td>${esc(x.code)}</td><td><i>${esc(x.tx)}</i> ${esc([x.o,x.f].filter(Boolean).join(', '))}</td><td>${x.n??''}</td><td>${esc([x.zona,x.micro].filter(Boolean).join(', '))}</td><td>${esc(x.fixador)}</td></tr>`).join('')}</table>`:'<p>Nenhuma amostra.</p>'}
  else if(sid==='inter')h+=tbl(F_INTER)+`<table>${LPOS.map(x=>tr('Leitura do logger '+x.toLowerCase(),[(a.clima||{})[x]?.st,(a.clima||{})[x]?.mot].filter(Boolean).join(' — '))).join('')}${tr('Troca de bateria',(a.clima||{}).bat)}</table>`;
  else if(sid==='atrib'){const rv=c.relev||{};h+=`<table>${REL_ALL.filter(i=>rv[i[0]]&&rv[i[0]].v).map(i=>tr(i[1],[rv[i[0]].v,rv[i[0]].obs].filter(Boolean).join(' — '))).join('')||'<tr><td>Nenhum atributo avaliado.</td></tr>'}</table>`}
  else if(sid==='planta')h+=`<p>${c.planta?'Planta baixa carregada no aplicativo.':'Sem planta baixa.'}</p>`;
  else if(sid==='fin')h+=`<table>${tr('Observações',a.obs)}${tr('Fotos no aplicativo',(a.fotos||[]).length)}</table>`;
 }
 return h+`<p class="ft">Gerado pelo RTcav em ${fmtD(nowStr())}.</p></div>`;
}
const recPrint=a=>{const l=recsOf(a.cav,a.id);return l.length?`<table class="ct"><tr><th>Código</th><th>Tipo</th><th>Estado</th><th>Medida</th></tr>${l.map(r=>{const k=calc(r);return `<tr><td>${esc(r.code)}</td><td>${esc([TT(r.tipo).n,r.sub].filter(Boolean).join(' · '))}</td><td>${esc(r.estado)}</td><td>${k.aC!=null?nf(k.aC)+' m²':k.lC!=null?nf(k.lC,2)+' m':''}</td></tr>`}).join('')}</table>`:''};

/* ---------- planilhas ---------- */
const atScope=sc=>sc.cavs.flatMap(c=>ativsOf(c.id).reverse().filter(a=>!sc.os||a.os===sc.os).map(a=>[c,a]));
function csvAtivs(sc){const H=['os','cavidade','nome_cavidade','tipo','campanha','data','hora_inicio','hora_termino','equipe','situacao','resumo','n_amostras','n_recursos','n_registros_fauna','n_fotos','criado','modificado'];return[H,atScope(sc).map(([c,a])=>[osById(a.os)?.code,c.code,c.nome,TT_AT(a.tipo).nl,a.camp??'',a.data,a.hi,a.hf,a.equipe,a.status,atSummary(a),A('amostras').filter(x=>x.ativ===a.id).length,A('recs').filter(x=>x.ativ===a.id).length,(a.regs||[]).length,(a.fotos||[]).length,a.criado,a.mod])]}
function csvMon(sc){
 const flds=[...F_FIS,...F_ENT,...F_INTER];
 const H=['os','cavidade','campanha','data','hora_inicio','hora_termino','equipe','estacao','situacao',...flds.map(f=>f.k),...SUBST.map(s=>'substrato_'+safe(s).toLowerCase()),'total_individuos_alvo',...PRES_G.flatMap(g=>[`presenca_${g}`,`n_${g}`,`id_${g}`]),...LPOS.flatMap(p=>[`logger_${p.toLowerCase()}`,`motivo_${p.toLowerCase()}`]),'troca_bateria','n_registros_fauna','observacoes','n_fotos'];
 return[H,atScope(sc).filter(([,a])=>a.tipo==='mon').map(([c,a])=>[osById(a.os)?.code,c.code,a.camp??'',a.data,a.hi,a.hf,a.equipe,a.estacao,a.status,...flds.map(f=>a[f.k]),...SUBST.map(s=>(a.sub||{})[s]||''),fTot(a),...PRES_G.flatMap(g=>{const rs=(a.regs||[]).filter(r=>r.g===g);return[rs.length?'Presente':(a.pres||{})[g]||'',rs.reduce((s,r)=>s+(+r.n||0),0)||'',rs.map(r=>r.tx).filter(Boolean).join('; ')]}),...LPOS.flatMap(x=>[(a.clima||{})[x]?.st||'',(a.clima||{})[x]?.mot||'']),(a.clima||{}).bat||'',(a.regs||[]).length,a.obs,(a.fotos||[]).length])];
}
function csvCont(sc){const H=['os','cavidade','campanha','data','estacao','ordem','familia','morfoespecie','n','observacoes'];return[H,atScope(sc).filter(([,a])=>a.tipo==='mon').flatMap(([c,a])=>(a.cont||[]).map(r=>[osById(a.os)?.code,c.code,a.camp??'',a.data,a.estacao,r.o,r.f,r.m,+r.n||0,r.obs]))]}
function csvRegs(sc){const H=['os','cavidade','atividade','data','grupo','especie_id','ordem','familia','n','planta_x_pct','planta_y_pct','observacoes','n_fotos'];return[H,atScope(sc).flatMap(([c,a])=>(a.regs||[]).map(r=>[osById(a.os)?.code,c.code,atTitle(a),a.data,(FGR[r.g]||FGR.outro).n,r.tx,r.o||'',r.f||'',r.n??'',r.px!=null?cn(r.px*100,1):'',r.py!=null?cn(r.py*100,1):'',r.obs,(r.fotos||[]).length]))]}
function csvTop(sc){const H=['os','cavidade','data','equipe','situacao',...F_ESPEL.map(f=>f.k),'observacoes'];return[H,atScope(sc).filter(([,a])=>a.tipo==='top').map(([c,a])=>[osById(a.os)?.code,c.code,a.data,a.equipe,a.status,...F_ESPEL.map(f=>f.t==='num'?cn(a[f.k],2):a[f.k]),a.obs])]}
function csvPro(sc){const H=['os','cavidade','data','equipe','situacao',...F_LOC.map(f=>f.k),...F_ENTR.map(f=>f.k),'observacoes'];return[H,atScope(sc).filter(([,a])=>a.tipo==='pro').map(([c,a])=>[osById(a.os)?.code,c.code,a.data,a.equipe,a.status,...F_LOC.map(f=>f.k==='lat'||f.k==='lon'?cn(a[f.k],6):f.t==='num'?cn(a[f.k],1):a[f.k]),...F_ENTR.map(f=>f.t==='num'?cn(a[f.k],2):a[f.k]),a.obs])]}
