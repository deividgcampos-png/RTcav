/* RTcav — coleta de amostras e etiquetas */
const METODOS=['Busca ativa manual','Pinça','Pincel','Aspirador entomológico','Armadilha','Outro'];
const FIXADORES=['Álcool 70%','Álcool 92%','Álcool 100%','Seco','Outro'];
const ZONAS=['Eufótica','Penumbra','Afótica'];
const amOf=(cid,aid)=>A('amostras').filter(a=>a.cav===cid&&(aid===undefined||a.ativ===aid)).sort((a,b)=>(a.nn||0)-(b.nn||0));
const amRowH=a=>`<button type="button" class="rrow" data-open="am:${esc(a.id)}"><i class="sw" style="--c:#E8D3BA"></i><span class="rm"><b>${esc(a.code)}</b><span>${esc([a.tx||[a.o,a.f].filter(Boolean).join(' · ')||'táxon não informado',a.zona].filter(Boolean).join(' · '))}</span></span><span class="rv">${a.n!=null?a.n+' ind.':''}<small>${a.px!=null?'na planta':''}</small></span></button>`;
function nextAmNN(cid){const u=S.amostras.filter(x=>x.cav===cid).map(x=>x.nn||0);return(u.length?Math.max(...u):0)+1}
function openAm(id,opts={}){
 const old=id?S.amostras.find(x=>x.id===id):null,c=old?cavById(old.cav):opts.ativ?cavById((S.ativs.find(x=>x.id===opts.ativ)||{}).cav):cav(),isNew=!old;if(!c||!c.id)return;
 const ats=A('ativs').filter(x=>x.cav===c.id).sort((a,b)=>(b.data||'').localeCompare(a.data||''));
 const at0=opts.ativ?S.ativs.find(x=>x.id===opts.ativ):null,os=at0&&osById(at0.os);
 const a=old?cloneRec(old):{id:uid(),cav:c.id,ativ:opts.ativ||'',nn:null,code:'',data:at0?at0.data:today(),coletor:at0?at0.equipe||'':'',o:'',f:'',tx:'',n:1,metodo:'Busca ativa manual',fixador:'Álcool 70%',zona:'',micro:'',px:null,py:null,obs:'',fotos:[]};
 a.fotos=a.fotos||[];
 const nextCode=`${c.code||'CAV'}-A${pad3(nextAmNN(c.id))}`;
 const el=openSheet({title:isNew?'Nova amostra':a.code,sub:isNew?`Número previsto: ${nextCode}`:`${c.code||''} · ${fmtD(a.data)}`,color:'#E8D3BA',
  body:`<section class="fs"><h3>Identificação</h3>${fieldsH([{k:'data',l:'Data',t:'date',half:1},{k:'coletor',l:'Coletor(es)',t:'text',half:1}],a)}${fieldH({k:'ativ',l:'Atividade',t:'sel',o:[{v:'',l:'Sem atividade'},...ats.map(x=>({v:x.id,l:atLabel(x)}))]},a)}</section>
  <section class="fs"><h3>Material</h3>${fieldH({k:'tx',l:'Táxon / morfoespécie',t:'text',list:'dlAlvos',ph:'Ex.: Mesabolivar sp.'},a)}${fieldsH([{k:'o',l:'Ordem',t:'text',half:1},{k:'f',l:'Família',t:'text',half:1}],a)}${fieldH({k:'n',l:'Nº de indivíduos',t:'num'},a)}${fieldH({k:'metodo',l:'Método',t:'one',o:METODOS},a)}${fieldH({k:'fixador',l:'Fixador',t:'one',o:FIXADORES},a)}</section>
  <section class="fs"><h3>Local</h3>${fieldH({k:'zona',l:'Zona',t:'one',o:ZONAS},a)}${fieldH({k:'micro',l:'Micro-hábitat / substrato',t:'text',ph:'Ex.: sob bloco, guano antigo'},a)}<span class="f">Posição na planta</span><div data-cus="pos">${posH(a)}</div></section>
  <section class="fs"><h3>Observações e fotos</h3>${fieldH({k:'obs',l:'Observações',t:'area',rows:2},a)}<span class="f">Fotos</span><div data-cus="fotos">${fotosH(a.fotos,'am'+a.id)}</div></section>`,
  foot:`${isNew||!can('am.del')?'':'<button class="btn danger" data-a="del">Excluir</button>'}<button class="btn pri grow" data-a="save">Salvar amostra</button>`});
 const dirty=()=>{el._dirty=true};
 const alvos=()=>{const at=S.ativs.find(x=>x.id===a.ativ),p=at&&osById(at.os);return(p&&p.alvos)||[]};
 bindForm(el.querySelector('.bin'),a,k=>{dirty();if(k==='tx'){const m=alvos().find(x=>x.m===a.tx);if(m){if(!a.o){a.o=m.o;el.querySelector('[data-k="o"]').value=m.o||''}if(!a.f){a.f=m.f;el.querySelector('[data-k="f"]').value=m.f||''}}}});
 bindFotos(el.querySelector('[data-cus="fotos"]'),()=>a.fotos,()=>{el.querySelector('[data-cus="fotos"]').innerHTML=fotosH(a.fotos,'am'+a.id)},dirty);
 el.addEventListener('click',async e=>{
  const b=e.target.closest('[data-a]');if(!b)return;
  if(b.dataset.a==='pos')pickOnMap(a.px!=null?[a.px,a.py]:null,'#E8D3BA',xy=>{a.px=xy[0];a.py=xy[1];dirty();el.querySelector('[data-cus="pos"]').innerHTML=posH(a)},a.cav);
  else if(b.dataset.a==='save'){if(isNew){a.nn=nextAmNN(c.id);a.code=`${c.code||'CAV'}-A${pad3(a.nn)}`}stamp(a);const i=S.amostras.findIndex(x=>x.id===a.id);if(i>=0)S.amostras[i]=a;else S.amostras.push(a);await dbPut('amostras',a);await el.close(true);opts.onSaved&&opts.onSaved();renderAll();toast('Amostra salva: '+a.code)}
  else if(b.dataset.a==='del'){const o=S.amostras.find(x=>x.id===a.id);if(!o||!await ask(`Excluir a amostra ${a.code}? Ela vai para os itens excluídos (aba Mais).`,'Excluir'))return;await softDel('amostras',o);await el.close(true);opts.onSaved&&opts.onSaved();renderAll()}
 });
 return el;
}
/* etiquetas: 4 × 11 por folha A4, para imprimir ou salvar em PDF */
function labelsH(list){
 return `<div class="lbls">${list.map(a=>{const c=cavById(a.cav),at=S.ativs.find(x=>x.id===a.ativ),p=at&&osById(at.os);return `<div class="lbl"><b>${esc(a.code)}</b><br>${esc([p&&p.loc||c.municipio,'Cav. '+(c.code||'')].filter(Boolean).join(' · '))}<br>${esc([a.zona,a.micro].filter(Boolean).join(', '))}<br>${esc(fmtD(a.data))} · ${esc(a.coletor||'')}<br><i>${esc(a.tx||'')}</i> ${esc([a.o,a.f].filter(Boolean).join(', '))}${a.n?` (${a.n})`:''}<br>${esc([a.fixador,p&&p.code].filter(Boolean).join(' · '))}</div>`}).join('')}</div>`;
}
function csvAm(sc){const H=['os','localidade','cavidade','codigo','data','coletor','atividade','taxon','ordem','familia','n','metodo','fixador','zona','micro_habitat','planta_x_pct','planta_y_pct','observacoes','n_fotos'];const rows=[];for(const c of sc.cavs)for(const a of amOf(c.id)){const at=S.ativs.find(x=>x.id===a.ativ);if(sc.os&&(!at||at.os!==sc.os))continue;const p=at&&osById(at.os);rows.push([p&&p.code,p&&p.loc||c.municipio,c.code,a.code,a.data,a.coletor,at?atLabel(at):'',a.tx,a.o,a.f,a.n??'',a.metodo,a.fixador,a.zona,a.micro,a.px!=null?cn(a.px*100,1):'',a.py!=null?cn(a.py*100,1):'',a.obs,(a.fotos||[]).length])}return[H,rows]}
