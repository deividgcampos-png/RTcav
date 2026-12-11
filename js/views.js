/* RTcav — telas: banco de cavidades, página da cavidade, OS, campo e mais */
const GRAUS=['Máximo','Alto','Médio','Baixo'];
const grauLbl=g=>({Máximo:'Grau máximo',Alto:'Grau alto',Médio:'Grau médio',Baixo:'Grau baixo'})[g]||'';
const OS_TIPOS=['Prospecção','Topografia','Prospecção e topografia','Relevância','Monitoramento','Outro'];
const OS_ST=['Planejada','Em andamento','Concluída'];
const osKey=p=>{const s=(p&&p.tipo||'').toLowerCase();return T_ORD.find(t=>s.includes(TT_AT(t).n.toLowerCase()))||''};
const osCampBased=p=>['mon','rel'].includes(osKey(p))||(+p.campanhas>1);
const osCurCamp=p=>{const cs=A('ativs').filter(a=>a.os===p.id&&a.camp).map(a=>+a.camp);return cs.length?Math.max(...cs):1};
const OSCAMP={};
const plural=(n,s,p)=>`${n} ${n===1?s:(p||s+'s')}`;
const CHEV='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#E8D3BA" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
const BACK_SVG='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';
const PEN_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4l10-10-4-4L4 16z"/><path d="M13 7l4 4"/></svg>';
const CHECK_SVG='<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>';

/* índice por cavidade: fase, última atividade, tipos feitos e OSs (uma passada pelas atividades) */
function cavIndex(){
 const ix=new Map(),get=id=>{let o=ix.get(id);if(!o){o={fase:'',ord:0,last:null,types:new Set(),os:new Set()};ix.set(id,o)}return o};
 for(const p of A('projs'))for(const id of p.cavs||[])get(id).os.add(p.id);
 for(const a of A('ativs')){const o=get(a.cav),T=TT_AT(a.tipo);o.types.add(a.tipo);if(T.ord>o.ord){o.ord=T.ord;o.fase=a.tipo}if(a.os&&osById(a.os)&&!osById(a.os).del)o.os.add(a.os);const k=(a.data||'')+(a.hi||'');if(!o.last||k>((o.last.data||'')+(o.last.hi||'')))o.last=a}
 return id=>get(id);
}
const cavesOfOS=p=>{const ids=new Set(p.cavs||[]);for(const a of A('ativs'))if(a.os===p.id)ids.add(a.cav);return A('cavs').filter(c=>ids.has(c.id)).sort((a,b)=>(a.code||'').localeCompare(b.code||'','pt-BR',{numeric:true}))};
function caveStatus(p,c,camp){const as=A('ativs').filter(a=>a.os===p.id&&a.cav===c.id&&(!osCampBased(p)||+a.camp===+camp));if(!as.length)return{k:'pend'};const d=as.find(a=>a.status==='concluída');return d?{k:'done',a:d}:{k:'draft',a:as[0]}}

/* ---------- banco de cavidades ---------- */
function fillSel(id,opts,val){const s=$('#'+id);s.innerHTML=opts.map(o=>`<option value="${esc(o.v)}">${esc(o.l)}</option>`).join('');s.value=val;s.classList.toggle('on',!!val)}
function renderHome(){
 const IX=cavIndex(),all=A('cavs'),osA=A('projs').sort((a,b)=>(a.status==='Em andamento'?0:1)-(b.status==='Em andamento'?0:1)||(a.code||'').localeCompare(b.code||'','pt-BR',{numeric:true}));
 const nAnd=osA.filter(p=>p.status==='Em andamento').length;
 $('#homeSub').textContent=all.length?`${plural(all.length,'cadastrada')} · ${plural(nAnd,'OS em andamento','OSs em andamento')}`:'Banco de cavidades do aparelho';
 if(S.fOS&&!osById(S.fOS))S.fOS='';
 fillSel('fOS',[{v:'',l:'Todas as OS'},...osA.map(p=>({v:p.id,l:p.code||'OS sem número'}))],S.fOS);
 fillSel('fFase',[{v:'',l:'Fase'},...T_ORD.map(t=>({v:t,l:TT_AT(t).n})),{v:'none',l:'Sem atividade'}],S.fFase);
 fillSel('fRel',[{v:'',l:'Relevância'},...GRAUS.map(g=>({v:g,l:g})),{v:'Em análise',l:'Em análise'},{v:'none',l:'Sem grau'}],S.fRel);
 const q=(S.q||'').trim().toLowerCase();
 const base=all.filter(c=>{const o=IX(c.id);if(q&&![c.code,c.nome,c.municipio,...[...o.os].map(id=>osById(id)?.code)].some(x=>(x||'').toLowerCase().includes(q)))return false;if(S.fOS&&!o.os.has(S.fOS))return false;if(S.fRel&&(S.fRel==='none'?!!c.grau:c.grau!==S.fRel))return false;return true});
 const cnt={};for(const c of base){const f=IX(c.id).fase||'none';cnt[f]=(cnt[f]||0)+1}
 $('#phGrid').innerHTML=T_ORD.map(t=>{const T=TT_AT(t);return `<button class="phb" data-ph="${t}" aria-pressed="${S.fFase===t}" style="--c:${T.c};--tint:${T.tint}"><i></i><span>${T.n}</span><b>${cnt[t]||0}</b></button>`}).join('');
 const list=base.filter(c=>!S.fFase||(IX(c.id).fase||'none')===S.fFase).sort((a,b)=>{const la=IX(a.id).last,lb=IX(b.id).last;const ka=la?(la.data||'')+(la.hi||''):'',kb=lb?(lb.data||'')+(lb.hi||''):'';return kb.localeCompare(ka)||(b.criado||'').localeCompare(a.criado||'')});
 $('#nRes').textContent=all.length?plural(list.length,'resultado'):'';
 const box=$('#caveList'),filt=S.q||S.fOS||S.fFase||S.fRel;
 if(!all.length){box.innerHTML=`<div class="empty">${CAVE_ART}<h2>Nenhuma cavidade ainda</h2><p>Cada cavidade guarda o próprio histórico: prospecção, topografia, análise de relevância e monitoramento, com planta, coletas, recursos tróficos e loggers.</p><div class="row2">${can('cav.create')?'<button class="btn pri" data-act="newcav">+ Cavidade</button>':''}<button class="btn" data-act="demo">Ver um exemplo</button></div></div>`;return}
 if(!list.length){box.innerHTML=`<div class="empty"><h2>Nada encontrado</h2><p>Nenhuma cavidade com ${filt?'esses filtros':'essa busca'}.</p><div class="row2"><button class="btn" data-act="clrf">Limpar filtros</button></div></div>`;return}
 box.innerHTML=list.map(c=>caveCardH(c,IX(c.id))).join('');
}
function caveCardH(c,o){
 const T=o.fase?TT_AT(o.fase):null,last=o.last,p=last&&last.os&&osById(last.os)&&!osById(last.os).del?osById(last.os):osById([...o.os][0]);
 const l2=[c.nome||'Sem nome',p&&p.code].filter(Boolean).join(' · ');
 const l3=last?`${TT_AT(last.tipo).n} · ${last.status==='rascunho'?'em campo':fmtD(last.data)}`:'Sem atividade registrada';
 const rt=c.restricao?`<span class="lock">${ICON_LOCK}restrita</span>`:GRAUS.includes(c.grau)?`<span class="grade">${esc(c.grau)}</span>`:`<span class="mute" style="font-size:11px">${c.grau==='Em análise'?'em análise':'sem grau'}</span>`;
 return `<button class="ccard" data-open="cave:${esc(c.id)}" style="--c:${T?T.c:'#B9A898'};--tint:${T?T.tint:'#2A211C'}"><span class="ic">${ICON_CAVE}</span><span class="mid"><span class="code">${esc(c.code||'Sem código')}</span><span class="l2">${esc(l2)}</span><span class="l3">${esc(l3)}</span></span><span class="rt">${rt}<span class="track" aria-label="Fases feitas: ${esc(T_ORD.filter(t=>o.types.has(t)).map(t=>TT_AT(t).n).join(', ')||'nenhuma')}">${T_ORD.map(t=>`<i${o.types.has(t)?` style="background:${TT_AT(t).c}"`:''}></i>`).join('')}</span></span></button>`;
}

/* ---------- página da cavidade ---------- */
function zoneH(c){
 const a=ativsOf(c.id).find(x=>x.tipo==='mon'&&(x.zonacao||[]).length),z=a?a.zonacao:[];
 const W={Eufótica:70,Penumbra:80,Afótica:176},COL={Eufótica:'#F3D9A8',Penumbra:'#B5652F',Afótica:'#2B201A'},LB={Eufótica:'entrada',Penumbra:'penumbra',Afótica:'afótica'};
 const ks=['Eufótica','Penumbra','Afótica'].filter(k=>z.includes(k)),tot=ks.reduce((s,k)=>s+W[k],0),pred=a&&({Entrada:'Eufótica'})[a.predom]||(a&&a.predom);
 const P='M4 30C10 14 30 8 60 10S110 4 150 8s70 0 100 6 60 10 70 18-10 14-40 16-80 6-120 4-70 6-110 2S14 44 4 30z',id='cz'+c.id.replace(/\W/g,'');
 let x=0;const rects=ks.map(k=>{const w=W[k]/tot*326,r=`<rect x="${x.toFixed(1)}" y="0" width="${(w+.6).toFixed(1)}" height="58" fill="${COL[k]}"/>`;x+=w;return r}).join('');
 return `<svg viewBox="0 0 326 58" role="img" aria-label="${ks.length?'Perfil da cavidade com as zonas '+ks.map(k=>k.toLowerCase()).join(', '):'Perfil da cavidade sem zonação registrada'}"><defs><clipPath id="${id}"><path d="${P}"/></clipPath></defs><g clip-path="url(#${id})">${ks.length?rects:'<rect width="326" height="58" fill="#2A211C"/>'}</g><path d="${P}" fill="none" stroke="#E8D3BA" stroke-width="1.5"/><path d="M20 30H300" stroke="#F2E8DD" stroke-opacity=".55" stroke-dasharray="4 4"/><g fill="#F2E8DD">${[40,110,180,250].map(v=>`<path d="M${v} 26l4 7h-8z"/>`).join('')}</g></svg>`+
  (ks.length?`<div class="zleg" style="display:grid;gap:0;grid-template-columns:${ks.map(k=>(W[k]/tot*100).toFixed(2)+'%').join(' ')}">${ks.map(k=>`<span>${k===pred?`<b>${LB[k]} · predomina</b>`:LB[k]}</span>`).join('')}</div>`:`<div class="zleg"><span>Zonação ainda não registrada: ela vem da ficha de monitoramento.</span></div>`);
}
function renderCaveHead(c){
 const f=faseOf(c),T=f?TT_AT(f):null;
 $('#cvCode').textContent=c.code||'Sem código';$('#cvNome').textContent=c.nome||'Sem nome';$('#cvMun').textContent=[c.municipio,c.uf].filter(Boolean).join(' – ')||'Município não informado';
 const ph=$('#cvPhase');ph.innerHTML=`<i></i>${T?T.n:'Sem atividade'}`;ph.style.setProperty('--c',T?T.c:'#B9A898');ph.style.setProperty('--tint',T?T.tint:'#2A211C');
 $('#cvChips').innerHTML=[GRAUS.includes(c.grau)?`<span class="grade" style="font-size:12px;padding:4px 10px">${grauLbl(c.grau)}</span>`:c.grau==='Em análise'?'<span class="pill">Relevância em análise</span>':'',...osOfCave(c).map(p=>`<button class="pill" data-os="${esc(p.id)}" style="min-height:28px">${esc(p.code||'OS')}</button>`),c.restricao?`<span class="lock" style="background:#3A2119;border-radius:99px;padding:4px 10px;font-size:12px">${ICON_LOCK}${esc(c.restricao)}</span>`:''].filter(Boolean).join('');
 $('#cvZone').innerHTML=zoneH(c);
 $('#cvMet').innerHTML=[['Projeção hor.',c.ph,'m'],['Área',c.area,'m²'],['Desnível',c.desnivel,'m'],['Volume',c.volume,'m³']].map(([l,v,u])=>`<div><span>${l}</span><b>${v!=null&&v!==''?nfx(v,1)+' '+u:'—'}</b></div>`).join('');
 const prev=NAVS[NAVS.length-1];$('#cvBack').lastChild.textContent=({os:'OS',campo:'Campo',mais:'Mais'})[prev]||'Cavidades';
}
function renderCave(){
 const c=cav();if(!c){S.view='home';$('#v-cave').hidden=true;$('#v-home').hidden=false;renderHome();return}
 document.body.classList.toggle('picking',!!S.pick);
 renderCaveHead(c);
 $$('#cvTabs [data-ct]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.ct===S.caveTab)));
 for(const [t,id] of [['hist','#cvHist'],['planta','#cvPlanta'],['cad','#cvCad'],['log','#cvLog']])$(id).hidden=S.caveTab!==t;
 if(S.caveTab==='hist')renderHist();else if(S.caveTab==='planta')renderMap();else if(S.caveTab==='cad')renderCad();else renderClima();
}
const TRI=(c,fill)=>`<svg class="st" viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path d="M9 2.5l6.6 12.2H2.4z" fill="${fill?c:'#14100E'}" stroke="${c}" stroke-width="${fill?0:1.6}" stroke-linejoin="round"/></svg>`;
function tiH(a){const T=TT_AT(a.tipo),p=osById(a.os),dr=a.status!=='concluída';return `<button class="ti" data-open="at:${esc(a.id)}">${TRI(T.c,!dr)}<span class="tb"><span class="tt"><span>${esc(atTitle(a))}${dr?'<span class="draft">em campo</span>':''}</span><small>${esc(fmtD(a.data))}</small></span><span class="td">${esc([p&&p.code,atSummary(a)].filter(Boolean).join(' · '))}</span></span></button>`}
function renderHist(){
 const c=cav(),as=ativsOf(c.id),box=$('#cvHist');
 let h=can('at.create')?`<button class="btn pri wide" data-act="newat" style="margin-top:12px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Nova atividade</button>`:'';
 if(!as.length){box.innerHTML=h+`<div class="empty">${CAVE_ART}<h2>Sem atividades</h2><p>Registre a prospecção, a topografia, a análise de relevância ou uma campanha de monitoramento. Tudo o que for feito nesta cavidade fica neste histórico.</p></div>`;return}
 const mons=as.filter(a=>a.tipo==='mon'),old=mons.slice(1),hide=!S.histAll&&old.length>0;let put=false;
 h+='<div class="tl">';
 for(const a of as){
  if(old.includes(a)&&!put){put=true;h+=`<button class="tmore" data-act="histall">${TRI('#7FC8B4',false)}${hide?`+ ${plural(old.length,'campanha anterior','campanhas anteriores')} de monitoramento`:'Recolher campanhas anteriores'}</button>`}
  if(hide&&old.includes(a))continue;h+=tiH(a);
 }
 box.innerHTML=h+'</div>';
}
let CADV=0;
function renderCad(){
 const c=cav(),box=$('#cvCad');if(!c)return;
 if(box.contains(document.activeElement)&&box.dataset.cid===c.id&&!box.dataset.force)return;
 delete box.dataset.force;box.dataset.cid=c.id;box.dataset.code0=c.code||'';
 const oss=osOfCave(c),others=A('projs').filter(p=>!oss.includes(p)),nRel=c.relev?Object.values(c.relev).filter(v=>v&&v.v).length:0;
 const nAtOS=p=>A('ativs').filter(a=>a.os===p.id&&a.cav===c.id).length;
 box.innerHTML=`<div class="card"><h2>Identificação</h2>${fieldH({k:'code',l:'Código *',t:'text'},c)}${fieldH({k:'nome',l:'Nome',t:'text',ph:'Sem nome'},c)}${fieldsH([{k:'municipio',l:'Município',t:'text',half:1},{k:'uf',l:'UF',t:'text',half:1}],c)}${fieldH({k:'litologia',l:'Litologia',t:'one',o:LITOS},c)}${fieldH({k:'restricao',l:'Restrição de entrada',t:'text',ph:'Ex.: aguardando avaliação geotécnica'},c)}${fieldH({k:'obs',l:'Observações',t:'area',rows:2},c)}</div>
 <div class="card"><h2>Relevância</h2>${fieldH({k:'grau',l:'Grau de relevância',t:'one',o:[...GRAUS,'Em análise']},c)}<p class="mute small" style="margin-top:8px">Checklist de atributos: ${nRel} de ${REL_ALL.length} avaliados (preenchido na ficha de relevância).</p></div>
 <div class="card"><h2>Localização</h2>${fieldsH([{k:'lat',l:'Latitude (graus decimais)',t:'num',half:1},{k:'lon',l:'Longitude (graus decimais)',t:'num',half:1},{k:'alt',l:'Altitude (m)',t:'num',half:1},{k:'datum',l:'Datum',t:'text',half:1,ph:'SIRGAS 2000'}],c)}<p class="mute small" data-utm style="margin-top:8px">${utmTxt(c)}</p></div>
 <div class="card"><h2>Espeleometria</h2>${fieldsH(F_ESPEL.slice(0,5),c)}<p class="mute small" style="margin-top:8px">Atualizada ao concluir uma topografia. Ajuste aqui se precisar.</p></div>
 <div class="card"><h2>Ordens de serviço</h2>${oss.map(p=>{const n=nAtOS(p);return `<div class="orow"><button class="crow" data-os="${esc(p.id)}"><span class="code">${esc(p.code||'OS')}</span><span class="nm">${esc([p.tipo,p.status].filter(Boolean).join(' · '))}</span></button>${n?`<span class="mute small" style="white-space:nowrap">${plural(n,'atividade')}</span>`:`<button class="btn sm" data-act="rmos" data-os2="${esc(p.id)}">Remover</button>`}</div>`}).join('')||'<p class="mute small">Nenhuma OS.</p>'}${others.length?`<label class="f" for="addOS">Incluir em uma OS</label><select class="t" id="addOS" data-addos><option value="">Escolha a OS</option>${others.map(p=>`<option value="${esc(p.id)}">${esc(p.code||'OS sem número')}${p.tipo?' · '+esc(p.tipo):''}</option>`).join('')}</select>`:''}</div>
 <div class="card"><h2>Planta baixa</h2>${c.planta?`<img class="plth" src="${burl('pl-'+c.id,c.planta)}" alt="Planta baixa de ${esc(c.code)}"><p class="mute small">Imagem de ${c.plW||'?'} × ${c.plH||'?'} px.</p>`:'<p class="mute small">Nenhuma planta carregada. Use uma imagem (JPG ou PNG) exportada do desenho da topografia.</p>'}<div class="row2"><button class="btn${c.planta?'':' pri'}" data-act="planta">${c.planta?'Trocar planta':'Carregar planta'}</button>${c.planta?'<button class="btn" data-act="plrm">Remover</button>':''}</div></div>
 <div class="card"><h2>Aferição da RA</h2><p class="mute small">${c.k?`Fator atual <b style="color:var(--ink)">${nf(c.k,3)}</b>: a RA mediu ${nf(c.kMed,3)} m para ${nf(c.kRef,3)} m de referência (${esc(fmtD(c.kData))}). Comprimentos medidos por RA são multiplicados por ${nf(c.k,3)} e áreas por ${nf(c.k*c.k,3)}.`:'Sem aferição nesta cavidade: as medidas por RA ficam sem correção. Meça uma distância conhecida (trena, régua ou objeto de tamanho conhecido) de pelo menos 1 m.'}</p><div class="g2" style="align-items:end"><div><label class="f" for="kRef">Referência (m)</label><input class="t" id="kRef" inputmode="decimal" value="${c.kRef?String(c.kRef).replace('.',','):'1'}"></div><div><button class="btn ac wide" data-act="kra"${S.ar?'':' disabled'}>Aferir com RA</button></div></div>${S.ar?'':`<p class="mute small">${esc(S.arWhy||'RA indisponível neste aparelho.')}</p>`}${c.k?'<div class="row2"><button class="btn" data-act="kclr">Remover aferição</button></div>':''}</div>
 ${can('cav.del')?'<div class="row2" style="margin-top:22px"><button class="btn danger" data-act="delcav">Excluir cavidade</button></div>':''}`;
}
const utmTxt=c=>{if(c.lat==null||c.lon==null)return 'UTM calculada a partir da latitude e da longitude.';const u=toUTM(c.lat,c.lon);return `UTM ${u.zona} · ${nf(u.E,0)} E · ${nf(u.N,0)} N`};

/* ---------- OS ---------- */
function osCardH(p){const k=osKey(p),T=k?TT_AT(k):null,n=cavesOfOS(p).length,cb=osCampBased(p)&&A('ativs').some(a=>a.os===p.id);return `<button class="ccard" data-os="${esc(p.id)}" style="--c:${T?T.c:'#B9A898'};--tint:${T?T.tint:'#2A211C'}"><span class="ic">${k?icoAt(k):ICON_CAVE}</span><span class="mid"><span class="code">${esc(p.code||'OS sem número')}</span><span class="l2">${esc(p.nome||p.tipo||'—')}</span><span class="l3">${esc([p.tipo,plural(n,'cavidade'),cb?`campanha ${osCurCamp(p)}${p.campanhas?' de '+p.campanhas:''}`:''].filter(Boolean).join(' · '))}</span></span></button>`}
function renderOS(){
 const box=$('#osBox'),p=S.osCur&&osById(S.osCur);
 if(!p||p.del){S.osCur=null;const all=A('projs'),g=s=>all.filter(p=>(p.status||'Em andamento')===s).sort((a,b)=>(a.code||'').localeCompare(b.code||'','pt-BR',{numeric:true}));
  box.innerHTML=`<h1 class="big" style="margin-top:8px">Ordens de serviço</h1><p class="mute" style="margin:6px 0 0;font-size:14px">${all.length?`${plural(g('Em andamento').length,'em andamento','em andamento')} · ${plural(all.length,'no total','no total')}`:'Agrupe as cavidades por OS, com tipo de trabalho, campanhas e espécies-alvo.'}</p>`+
  (all.length?OS_ST.slice().sort((a,b)=>(a==='Em andamento'?-1:b==='Em andamento'?1:0)).map(s=>{const l=g(s);return l.length?`<div class="lhead"><span>${s}</span><span>${l.length}</span></div>${l.map(osCardH).join('')}`:''}).join(''):`<div class="empty">${CAVE_ART}<h2>Nenhuma OS</h2><p>Crie a OS com o tipo de trabalho, as campanhas previstas e a lista de espécies-alvo do monitoramento.</p><div class="row2">${can('os.edit')?'<button class="btn pri" data-act="newos">+ OS</button>':''}<button class="btn" data-act="demo">Ver um exemplo</button></div></div>`);
  return}
 const k=osKey(p),T=k?TT_AT(k):null,cavs=cavesOfOS(p),cb=osCampBased(p),cur=osCurCamp(p),camp=cb?(OSCAMP[p.id]||cur):null,nC=Math.max(+p.campanhas||0,cur);
 const st=cavs.map(c=>({c,s:caveStatus(p,c,camp)})),done=st.filter(x=>x.s.k==='done').length,draft=st.filter(x=>x.s.k==='draft').length;
 const ds=A('ativs').filter(a=>a.os===p.id&&(!cb||+a.camp===+camp)).map(a=>a.data).filter(Boolean).sort(),per=[p.inicio&&p.inicio.slice(0,4),p.fim&&p.fim.slice(0,4)].filter(Boolean);
 const and=(p.status||'')==='Em andamento';
 box.innerHTML=`<div class="topbar"><button class="back" data-act="oslist">${BACK_SVG}Ordens de serviço</button>${can('os.edit')?`<button class="ib" data-act="osedit" aria-label="Editar OS">${PEN_SVG}</button>`:''}</div>
 <h1 class="big" style="margin-top:4px">${esc(p.code||'OS sem número')}</h1><p style="font-size:16px;font-weight:500;margin:4px 0 0">${esc(p.nome||'Sem nome')}</p>${p.cliente||p.loc?`<p class="mute small" style="margin:2px 0 0">${esc([p.cliente,p.loc].filter(Boolean).join(' · '))}</p>`:''}
 <div class="chips2"><span class="phase" style="--c:${T?T.c:'#B9A898'};--tint:${T?T.tint:'#2A211C'}"><i></i>${esc(p.tipo||'Tipo não definido')}</span><span class="pill" style="display:inline-flex;align-items:center">${esc([p.status,[...new Set(per)].join('–')].filter(Boolean).join(' · '))}</span></div>
 ${cavs.length?`<div class="card"><div class="fl" style="align-items:center">${cb?`<span class="fsel"><select data-camp aria-label="Campanha">${Array.from({length:nC},(_,i)=>`<option value="${i+1}"${i+1===+camp?' selected':''}>Campanha ${i+1}${p.campanhas?' de '+p.campanhas:''}</option>`).join('')}</select>${CHEV}</span>`:'<b>Andamento</b>'}<span class="mute small">${ds.length?fmtM(ds[ds.length-1]):''}</span></div><div class="segs" aria-hidden="true">${st.map(x=>`<i class="${x.s.k}"></i>`).join('')}</div><p class="mute small" style="margin:0">${done} de ${plural(cavs.length,'cavidade')} com ficha concluída${cb?' nesta campanha':''}${draft?` · ${draft} em campo`:''}</p></div>`:''}
 <div class="row2"><button class="btn" data-act="osalvos">Espécies-alvo (${(p.alvos||[]).length})</button><button class="btn" data-act="osexp">Exportar</button>${can('os.edit')?'<button class="btn" data-act="oscavs">Incluir cavidades</button>':''}</div>
 <div class="lhead"><span>Cavidades desta OS</span><span>${cavs.length}</span></div>
 ${st.map(({c,s})=>`<div class="orow"><button class="crow" data-open="cave:${esc(c.id)}"><span class="code">${esc(c.code||'—')}</span><span class="nm">${esc(c.nome||'Sem nome')}${c.restricao?' · restrita':''}</span>${s.k==='done'?`<span class="stt" style="color:#9FDCCB;display:inline-flex;gap:4px;align-items:center">${CHECK_SVG}${esc(fmtD(s.a.data).slice(0,5))}</span>`:s.k==='draft'?'<span class="stt" style="color:var(--lamp)">em campo</span>':'<span class="stt mute">pendente</span>'}</button>${s.k==='pend'&&and&&can('at.create')?`<button class="btn sm" data-act="start" data-cid="${esc(c.id)}">Iniciar</button>`:''}</div>`).join('')||'<p class="mute">Nenhuma cavidade nesta OS. Use “Incluir cavidades”.</p>'}`;
}
function openOSDetail(id){if(S.view!=='os'){S.osCur=id;go('os');return}if(S.osCur===id)return;NAVS.push('os:list');navPush();S.osCur=id;renderAll();window.scrollTo(0,0)}
function parseAlvos(t){return t.split(/\r?\n/).map(l=>l.split(/\t|;|\|/).map(s=>s.trim())).filter(a=>a.some(Boolean)).map(a=>a.length>=3?{o:a[0],f:a[1],m:a.slice(2).join(' ')}:a.length===2?{o:'',f:a[0],m:a[1]}:{o:'',f:'',m:a[0]})}
function openOSEdit(id,opts={}){
 const old=id?osById(id):null,isNew=!old;
 const p=old?cloneRec(old):{id:uid(),code:'',nome:'',tipo:opts.tipo||'',status:'Em andamento',cliente:'',loc:'',inicio:'',fim:'',campanhas:null,equipe:'',alvos:[],cavs:[],obs:''};
 const el=openSheet({title:isNew?'Nova OS':(p.code||'OS'),sub:'Ordem de serviço',color:'#FFD9A3',
  body:`<section class="fs">${fieldH({k:'code',l:'Número da OS *',t:'text',ph:'Ex.: OS 000-2026'},p)}${fieldH({k:'nome',l:'Nome ou objeto',t:'text'},p)}${fieldH({k:'tipo',l:'Tipo de trabalho',t:'one',o:OS_TIPOS},p)}${fieldH({k:'status',l:'Situação',t:'one',o:OS_ST,req:1},p)}${fieldsH([{k:'inicio',l:'Início',t:'date',half:1},{k:'fim',l:'Término previsto',t:'date',half:1},{k:'campanhas',l:'Campanhas previstas',t:'num',half:1}],p)}${fieldH({k:'cliente',l:'Cliente ou empreendimento',t:'text'},p)}${fieldH({k:'loc',l:'Localidade (vai nas etiquetas)',t:'text',ph:'Ex.: Município – UF'},p)}${fieldH({k:'equipe',l:'Equipe padrão',t:'text',ph:'Nomes separados por vírgula'},p)}${fieldH({k:'obs',l:'Observações',t:'area',rows:2},p)}</section>`,
  foot:`${isNew||!can('os.del')?'':'<button class="btn danger" data-a="del">Excluir</button>'}<button class="btn pri grow" data-a="save">${isNew?'Criar OS':'Salvar OS'}</button>`});
 bindForm(el.querySelector('.bin'),p,()=>{el._dirty=true});
 el.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;
  if(b.dataset.a==='save'){p.code=(p.code||'').trim();if(!p.code){toast('Informe o número da OS');return}if(A('projs').some(x=>x.id!==p.id&&(x.code||'').toLowerCase()===p.code.toLowerCase())){toast('Já existe uma OS com este número');return}stamp(p);const i=S.projs.findIndex(x=>x.id===p.id);if(i>=0)S.projs[i]=p;else S.projs.push(p);await dbPut('projs',p);await el.close(true);renderAll();toast(isNew?'OS criada':'OS salva');opts.onSaved&&opts.onSaved(p)}
  else if(b.dataset.a==='del'){const o=osById(p.id),n=A('ativs').filter(a=>a.os===p.id).length;if(!o||!await ask(`Excluir a ${p.code}? As cavidades e as ${plural(n,'atividade')} continuam guardadas. A OS vai para os itens excluídos (aba Mais).`,'Excluir'))return;await softDel('projs',o);await el.close(true);if(S.osCur===p.id){S.osCur=null;if(NAVS[NAVS.length-1]==='os:list')back();}renderAll()}
 });
}
function openAlvos(id){
 const p=osById(id);if(!p)return;const txt=(p.alvos||[]).map(a=>[a.o,a.f,a.m].join('; ')).join('\n');
 const el=openSheet({title:'Espécies-alvo',sub:p.code,color:'#7FC8B4',body:`<section class="fs"><p class="mute small">Uma por linha: Ordem; Família; Morfoespécie. Dá para colar direto de uma planilha. A lista entra nas fichas de monitoramento novas desta OS; fichas já abertas mantêm a lista da época.</p><textarea class="t" data-al rows="14" placeholder="Ordem; Família; Morfoespécie">${esc(txt)}</textarea><p class="mute small" data-aln>${plural((p.alvos||[]).length,'espécie')}</p></section>`,foot:can('os.edit')?'<button class="btn pri grow" data-a="save">Salvar lista</button>':''});
 const ta=el.querySelector('[data-al]');ta.addEventListener('input',()=>{el._dirty=true;el.querySelector('[data-aln]').textContent=plural(parseAlvos(ta.value).length,'espécie')});
 el.addEventListener('click',async e=>{if(!e.target.closest('[data-a="save"]'))return;p.alvos=parseAlvos(ta.value);stamp(p);await dbPut('projs',p);await el.close(true);renderAll();updDL();toast('Lista salva')});
}
function openOSCavs(id){
 const p=osById(id);if(!p)return;const sel=new Set(cavesOfOS(p).map(c=>c.id)),lockd=new Set(A('ativs').filter(a=>a.os===p.id).map(a=>a.cav));let q='';
 const el=openSheet({title:'Incluir cavidades',sub:p.code,color:'#FFD9A3',body:`<section class="fs"><div class="search" style="margin-top:4px"><input type="search" data-q placeholder="Código, nome ou município" aria-label="Buscar cavidade" style="padding-left:14px"></div><div data-list></div></section>`,foot:'<button class="btn pri grow" data-a="save"></button>'});
 const draw=()=>{const s=q.toLowerCase(),l=A('cavs').filter(c=>!s||[c.code,c.nome,c.municipio].some(x=>(x||'').toLowerCase().includes(s))).sort((a,b)=>(a.code||'').localeCompare(b.code||'','pt-BR',{numeric:true}));el.querySelector('[data-list]').innerHTML=l.map(c=>`<label class="cbx"><input type="checkbox" value="${esc(c.id)}"${sel.has(c.id)?' checked':''}${lockd.has(c.id)?' disabled':''}><span><b class="code" style="font-size:19px">${esc(c.code||'—')}</b> <span class="mute small">${esc([c.nome,c.municipio].filter(Boolean).join(' · '))}${lockd.has(c.id)?' · tem atividades nesta OS':''}</span></span></label>`).join('')||'<p class="mute">Nenhuma cavidade encontrada.</p>';el.querySelector('[data-a="save"]').textContent=`Salvar (${plural(sel.size,'cavidade')})`};
 el.addEventListener('input',e=>{if(e.target.matches('[data-q]')){q=e.target.value;draw()}});
 el.addEventListener('change',e=>{const t=e.target;if(t.type!=='checkbox')return;t.checked?sel.add(t.value):sel.delete(t.value);el._dirty=true;el.querySelector('[data-a="save"]').textContent=`Salvar (${plural(sel.size,'cavidade')})`});
 el.addEventListener('click',async e=>{if(!e.target.closest('[data-a="save"]'))return;p.cavs=[...sel];stamp(p);await dbPut('projs',p);await el.close(true);renderAll();toast('Cavidades da OS atualizadas')});
 draw();
}

/* ---------- campo ---------- */
function renderCampo(){
 const box=$('#campoBox'),alive=a=>!cavById(a.cav).del&&cavById(a.cav).id;
 const drafts=A('ativs').filter(a=>a.status!=='concluída'&&alive(a)).sort((a,b)=>((b.data||'')+(b.hi||'')).localeCompare((a.data||'')+(a.hi||'')));
 const hoje=A('ativs').filter(a=>a.status==='concluída'&&a.data===today()&&alive(a));
 const row=a=>{const c=cavById(a.cav),T=TT_AT(a.tipo),p=osById(a.os);return `<button class="ti" data-open="at:${esc(a.id)}">${TRI(T.c,a.status==='concluída')}<span class="tb"><span class="tt"><span><b class="code" style="font-size:18px">${esc(c.code||'—')}</b> · ${esc(atTitle(a))}</span><small>${esc(fmtD(a.data))}</small></span><span class="td">${esc([p&&p.code,atSummary(a)].filter(Boolean).join(' · '))}</span></span></button>`};
 let h=`<h1 class="big" style="margin-top:8px">Campo</h1><p class="mute" style="margin:6px 0 0;font-size:14px">Fichas abertas e o que falta nas OSs em andamento.</p>`;
 h+=`<div class="lhead"><span>Em campo (fichas abertas)</span><span>${drafts.length}</span></div>`+(drafts.length?`<div class="tl">${drafts.map(row).join('')}</div>`:'<p class="mute small">Nenhuma ficha aberta. Comece pela página da cavidade (Nova atividade) ou pelas pendências abaixo.</p>');
 if(hoje.length)h+=`<div class="lhead"><span>Concluídas hoje</span><span>${hoje.length}</span></div><div class="tl">${hoje.map(row).join('')}</div>`;
 const oss=A('projs').filter(p=>p.status==='Em andamento');
 for(const p of oss){const cb=osCampBased(p),camp=cb?(OSCAMP[p.id]||osCurCamp(p)):null,pend=cavesOfOS(p).filter(c=>caveStatus(p,c,camp).k==='pend');if(!pend.length)continue;
  h+=`<div class="lhead"><span>${esc(p.code)}${cb?` · campanha ${camp}`:''} · pendentes</span><span>${pend.length}</span></div>`+pend.slice(0,6).map(c=>`<div class="orow"><button class="crow" data-open="cave:${esc(c.id)}"><span class="code">${esc(c.code||'—')}</span><span class="nm">${esc(c.nome||'Sem nome')}${c.restricao?' · restrita':''}</span></button>${can('at.create')?`<button class="btn sm" data-act="startos" data-os2="${esc(p.id)}" data-cid="${esc(c.id)}">Iniciar</button>`:''}</div>`).join('')+(pend.length>6?`<button class="lnk" data-os="${esc(p.id)}">Ver as ${pend.length} na OS</button>`:'');
 }
 const lb=LS.get('mt-bk');
 h+=`<div class="card"><h2>Fim do dia de campo</h2><p class="mute">Os dados ficam só neste aparelho. ${lb?'Último backup: '+esc(fmtD(lb))+'.':'Nenhum backup feito ainda.'} Faça o backup ao voltar do campo e guarde o arquivo fora do celular.</p><div class="row2"><button class="btn pri" data-act="backup">Fazer backup</button></div></div>`;
 box.innerHTML=h;
}

/* ---------- mais: exportação, backup, itens excluídos, exemplo ---------- */
const XP=[['cavs','Cavidades','cavidades',sc=>csvCavs(sc)],['ativs','Histórico de atividades','atividades',sc=>csvAtivs(sc)],['mon','Fichas de monitoramento','fichas_monitoramento',sc=>csvMon(sc)],['cont','Contagem de espécies-alvo','contagem_especies_alvo',sc=>csvCont(sc)],['regs','Registros de fauna','registros_fauna',sc=>csvRegs(sc)],['am','Amostras (coletas)','amostras',sc=>csvAm(sc)],['rec','Recursos tróficos','recursos_troficos',sc=>csvRecursos(sc)],['rel','Atributos de relevância','relevancia_atributos',sc=>csvRel(sc)],['top','Topografia','topografia',sc=>csvTop(sc)],['pro','Prospecção','prospeccao',sc=>csvPro(sc)],['lg','Loggers','loggers',sc=>csvLg(sc)],['ser','Séries climáticas','series_climaticas',sc=>csvSer(sc)]];
function scope(){
 const v=S.xsc||'all',[k,id]=v.split(':');
 if(k==='os'){const p=osById(id);if(p&&!p.del)return{cavs:cavesOfOS(p),os:p.id,name:safe(p.code)}}
 if(k==='cav'){const c=cavById(id);if(c.id&&!c.del)return{cavs:[c],os:null,name:safe(c.code)}}
 S.xsc='all';return{cavs:A('cavs'),os:null,name:'todas'};
}
function csvCavs(sc){const IX=cavIndex(),H=['codigo','nome','municipio','uf','litologia','latitude','longitude','utm_e','utm_n','zona_utm','altitude_m','datum','projecao_horizontal_m','desenvolvimento_linear_m','area_m2','desnivel_m','volume_m3','grau_relevancia','atributos_avaliados','restricao_entrada','fase_atual','ultima_atividade','data_ultima','os','n_atividades','observacoes'];return[H,sc.cavs.map(c=>{const o=IX(c.id),u=c.lat!=null&&c.lon!=null?toUTM(c.lat,c.lon):null;return[c.code,c.nome,c.municipio,c.uf,c.litologia,cn(c.lat,6),cn(c.lon,6),u?cn(u.E,0):'',u?cn(u.N,0):'',u?u.zona:'',cn(c.alt,0),c.datum,cn(c.ph,1),cn(c.dl,1),cn(c.area,1),cn(c.desnivel,1),cn(c.volume,1),c.grau,c.relev?Object.values(c.relev).filter(v=>v&&v.v).length:0,c.restricao,o.fase?TT_AT(o.fase).n:'',o.last?atTitle(o.last):'',o.last?o.last.data:'',[...o.os].map(id=>osById(id)?.code).filter(Boolean),A('ativs').filter(a=>a.cav===c.id).length,c.obs]})]}
const delLabel=(st,o)=>st==='cavs'?`Cavidade ${o.code||''}`:st==='projs'?`OS ${o.code||''}`:st==='ativs'?`${atTitle(o)} · ${cavById(o.cav).code||''} · ${fmtD(o.data)}`:st==='recs'?`Recurso ${o.code||''}`:st==='amostras'?`Amostra ${o.code||''}`:`Logger ${(o.pos||'').toLowerCase()} · ${cavById(o.cav).code||''}`;
function renderMais(){
 const box=$('#maisBox'),sc=scope(),lb=LS.get('mt-bk'),osA=A('projs'),c=cav();
 const dels=DATA_STORES.flatMap(st=>S[st].filter(o=>o.del&&!o.delCas).map(o=>({st,o}))).sort((a,b)=>(b.o.delEm||'').localeCompare(a.o.delEm||''));
 const hasDemo=DATA_STORES.some(st=>S[st].some(o=>o.demo));
 box.innerHTML=`<h1 class="big" style="margin-top:8px">Mais</h1>
 <div class="card"><h2>Exportar planilhas</h2><p class="mute small">CSV com ponto e vírgula, abre direto no Excel. Escolha a abrangência:</p><select class="t" id="xsc" aria-label="Abrangência da exportação"><option value="all">Todas as cavidades (${A('cavs').length})</option>${osA.map(p=>`<option value="os:${esc(p.id)}"${S.xsc==='os:'+p.id?' selected':''}>${esc(p.code||'OS')} (${cavesOfOS(p).length})</option>`).join('')}${c?`<option value="cav:${esc(c.id)}"${S.xsc==='cav:'+c.id?' selected':''}>Só a cavidade ${esc(c.code||'')}</option>`:''}</select><div class="exp">${XP.map(x=>`<button class="btn" data-act="xp" data-x="${x[0]}">${esc(x[1])}</button>`).join('')}</div><div class="row2"><button class="btn" data-act="fotos">Fotos</button><button class="btn" data-act="labels">Etiquetas das amostras</button></div></div>
 <div class="card"><h2>Backup</h2><p class="mute">Tudo fica só neste aparelho: cavidades, atividades, plantas, fotos e séries dos loggers. ${lb?'Último backup: '+esc(fmtD(lb))+'.':'Nenhum backup feito ainda.'} O arquivo também serve para passar os dados para outro aparelho.</p><div class="row2"><button class="btn pri" data-act="backup">Fazer backup</button><button class="btn" data-act="restore">Restaurar backup</button></div></div>
 <div class="card"><h2>Itens excluídos</h2>${dels.length?dels.slice(0,40).map(({st,o})=>`<div class="orow"><span class="crow" style="cursor:default"><span class="nm" style="color:var(--ink2)">${esc(delLabel(st,o))}</span><span class="stt mute">${esc(fmtD(o.delEm||''))}</span></span><button class="btn sm" data-act="undel" data-st="${st}" data-id="${esc(o.id)}">Restaurar</button></div>`).join('')+(can('purge')?'<div class="row2"><button class="btn danger" data-act="purge">Apagar definitivamente</button></div>':''):'<p class="mute small">Nada na lixeira. O que for excluído fica aqui até ser apagado definitivamente.</p>'}</div>
 <div class="card"><h2>Exemplo</h2><p class="mute">Cavidades, OSs e fichas fictícias para conhecer o app.</p><div class="row2"><button class="btn" data-act="demo">${hasDemo?'Carregar de novo':'Carregar exemplo'}</button>${hasDemo?'<button class="btn danger" data-act="demorm">Remover exemplo</button>':''}</div></div>
 <div class="card"><h2>Este aparelho</h2><p class="mute">${S.ar?'A medição por realidade aumentada funciona aqui.':'Realidade aumentada indisponível: '+esc(S.arWhy||'')}</p><p class="mute">Perfil: administrador (acesso completo). Os perfis da equipe, com permissões por função, entram numa próxima versão.</p><p class="mute small">RTcav 3.0</p></div>`;
}
