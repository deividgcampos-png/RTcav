/* RTcav — coleta de amostras e etiquetas */
const METODOS=['Busca ativa manual','Pinça','Pincel','Aspirador entomológico','Armadilha','Outro'];
const FIXADORES=['Álcool 70%','Álcool 92%','Álcool 100%','Seco','Outro'];
const ZONAS=['Eufótica','Penumbra','Afótica'];
const amOf=id=>S.amostras.filter(a=>a.cav===id).sort((a,b)=>(a.nn||0)-(b.nn||0));

function renderCol(){
 const c=cav(),box=$('#colList');if(!c){box.innerHTML=noCavH();return}
 const as=amOf(c.id);
 if(!as.length){box.innerHTML=`<div class="empty">${CAVE_SVG}<h2>Nenhuma amostra nesta cavidade</h2><p>Toque em <b>+ Amostra</b> para registrar a coleta: número automático, táxon, método, fixador, ponto na planta e fotos. As etiquetas saem prontas para imprimir.</p></div>`;return}
 const tot=as.reduce((s,a)=>s+(+a.n||0),0);
 box.innerHTML=`<div class="vh"><h2>${as.length} amostra${as.length>1?'s':''}</h2><span class="mute">${tot} indivíduo(s)</span></div><div class="row2" style="margin:0 0 12px"><button class="btn" data-act="labels">Imprimir etiquetas</button></div>`+as.map(a=>`<button class="rrow" data-open="am:${esc(a.id)}"><i class="sw" style="--c:#1f1510"></i><span class="rm"><b>${esc(a.code)}</b><span>${esc([a.tx||[a.o,a.f].filter(Boolean).join(' · ')||'táxon não informado',fmtD(a.data)].filter(Boolean).join(' · '))}</span></span><span class="rv">${a.n!=null?a.n+' ind.':''}<small>${a.px!=null?'na planta':'sem posição'}</small></span></button>`).join('');
}
function openAm(id){
 const c=cav();if(!c)return;const old=id?S.amostras.find(x=>x.id===id):null,isNew=!old;
 const fs=fichasOf(c.id),last=fs[0];
 const a=old?cloneRec(old):{id:uid(),cav:c.id,nn:null,code:'',data:today(),coletor:c.eq||'',ficha:last&&last.data===today()?last.id:'',o:'',f:'',tx:'',n:1,metodo:'Busca ativa manual',fixador:'Álcool 70%',zona:'',micro:'',px:null,py:null,obs:'',fotos:[]};
 a.fotos=a.fotos||[];
 const nextCode=`${c.code||'CAV'}-A${pad3(nextNN(S.amostras,c.id))}`;
 const el=openSheet({title:isNew?'Nova amostra':a.code,sub:isNew?`Número previsto: ${nextCode}`:`${c.code||''} · ${fmtD(a.data)}`,color:'#1f1510',
  body:`<section class="fs"><h3>Identificação</h3><div class="g2"><div>${fieldH({k:'data',l:'Data',t:'date'},a)}</div><div>${fieldH({k:'ficha',l:'Ficha de monitoramento',t:'sel',o:[{v:'',l:'Nenhuma'},...fs.map(f=>({v:f.id,l:`Ficha ${pad(f.nn)} · ${fmtD(f.data)}`}))]},a)}</div></div>${fieldH({k:'coletor',l:'Coletor(es)',t:'text'},a)}</section>
  <section class="fs"><h3>Material</h3>${fieldH({k:'tx',l:'Táxon / morfoespécie',t:'text',list:'dlAlvos',ph:'Ex.: Mesabolivar sp.'},a)}<div class="g2"><div>${fieldH({k:'o',l:'Ordem',t:'text'},a)}</div><div>${fieldH({k:'f',l:'Família',t:'text'},a)}</div></div>${fieldH({k:'n',l:'Nº de indivíduos',t:'num'},a)}${fieldH({k:'metodo',l:'Método',t:'one',o:METODOS},a)}${fieldH({k:'fixador',l:'Fixador',t:'one',o:FIXADORES},a)}</section>
  <section class="fs"><h3>Local</h3>${fieldH({k:'zona',l:'Zona',t:'one',o:ZONAS},a)}${fieldH({k:'micro',l:'Micro-hábitat / substrato',t:'text',ph:'Ex.: sob bloco, guano antigo'},a)}<span class="f">Posição na planta</span><div data-cus="pos">${posH(a)}</div></section>
  <section class="fs"><h3>Observações e fotos</h3>${fieldH({k:'obs',l:'Observações',t:'area',rows:2},a)}<span class="f">Fotos</span><div data-cus="fotos">${fotosH(a.fotos,'am'+a.id)}</div></section>`,
  foot:`${isNew?'':'<button class="btn danger" data-a="del">Excluir</button>'}<button class="btn pri grow" data-a="save">Salvar amostra</button>`});
 const dirty=()=>{el._dirty=true};
 bindForm(el.querySelector('.bin'),a,k=>{dirty();if(k==='tx'){const p=projOf(c),m=p&&(p.alvos||[]).find(x=>x.m===a.tx);if(m){if(!a.o){a.o=m.o;el.querySelector('[data-k="o"]').value=m.o||''}if(!a.f){a.f=m.f;el.querySelector('[data-k="f"]').value=m.f||''}}}});
 bindFotos(el.querySelector('[data-cus="fotos"]'),()=>a.fotos,()=>{el.querySelector('[data-cus="fotos"]').innerHTML=fotosH(a.fotos,'am'+a.id)},dirty);
 el.addEventListener('click',async e=>{
  const b=e.target.closest('[data-a]');if(!b)return;
  if(b.dataset.a==='pos')pickOnMap(a.px!=null?[a.px,a.py]:null,'#1f1510',xy=>{a.px=xy[0];a.py=xy[1];dirty();el.querySelector('[data-cus="pos"]').innerHTML=posH(a)});
  else if(b.dataset.a==='save'){if(isNew){a.nn=nextNN(S.amostras,c.id);a.code=`${c.code||'CAV'}-A${pad3(a.nn)}`}a.mod=nowStr();const i=S.amostras.findIndex(x=>x.id===a.id);if(i>=0)S.amostras[i]=a;else S.amostras.push(a);await dbPut('amostras',a);await el.close(true);renderAll();toast('Amostra salva: '+a.code)}
  else if(b.dataset.a==='del'){if(!await ask(`Excluir a amostra ${a.code}?`,'Excluir'))return;S.amostras=S.amostras.filter(x=>x.id!==a.id);await dbDel('amostras',a.id);await el.close(true);renderAll()}
 });
}
/* etiquetas: 4 × 11 por folha A4, para imprimir ou salvar em PDF */
function labelsH(list){
 return `<div class="lbls">${list.map(a=>{const c=cavById(a.cav),p=projOf(c);return `<div class="lbl"><b>${esc(a.code)}</b><br>${esc([p&&p.loc,'Cav. '+(c.code||'')].filter(Boolean).join(' · '))}<br>${esc([a.zona,a.micro].filter(Boolean).join(', '))}<br>${esc(fmtD(a.data))} · ${esc(a.coletor||'')}<br><i>${esc(a.tx||'')}</i> ${esc([a.o,a.f].filter(Boolean).join(', '))}${a.n?` (${a.n})`:''}<br>${esc([a.fixador,p&&p.code].filter(Boolean).join(' · '))}</div>`}).join('')}</div>`;
}
function csvAm(cs){const H=['projeto','localidade','cavidade','codigo','data','coletor','ficha','taxon','ordem','familia','n','metodo','fixador','zona','micro_habitat','planta_x_pct','planta_y_pct','observacoes','n_fotos'];const rows=[];for(const c of cs){const p=projOf(c);for(const a of amOf(c.id)){const fi=S.fichas.find(f=>f.id===a.ficha);rows.push([p&&p.code,p&&p.loc,c.code,a.code,a.data,a.coletor,fi?fi.nn:'',a.tx,a.o,a.f,a.n??'',a.metodo,a.fixador,a.zona,a.micro,a.px!=null?cn(a.px*100,1):'',a.py!=null?cn(a.py*100,1):'',a.obs,(a.fotos||[]).length])}}return[H,rows]}
