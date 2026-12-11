/* RTcav — checklist de atributos para análise de relevância (IN MMA nº 2/2017, Art. 3º e Anexo II) */
const PA=['Presença','Ausência'],ABM=['Alta (> P50)','Média (P20 a P50)','Baixa (< P20)'],USO=['Constatação de uso','Uso não constatado'],PIA=['Perene','Intermitente','Ausente'];
const REL=[
 {g:'Atributos de grau máximo (Art. 3º)',e:'',it:[
  ['m1','Gênese única ou rara',PA],['m2','Morfologia única',PA],['m3','Dimensões notáveis em extensão, área ou volume',PA],['m4','Espeleotemas únicos',PA],['m5','Isolamento geográfico',PA],
  ['m6','Abrigo essencial para a preservação de populações geneticamente viáveis de espécies animais em risco de extinção, constantes de listas oficiais',PA,1],
  ['m7','Habitat essencial para preservação de populações geneticamente viáveis de espécies de troglóbios endêmicos ou relictos',PA,1],
  ['m8','Habitat de troglóbio raro',PA,1],['m9','Interações ecológicas únicas',PA,1],['m10','Cavidade testemunho',PA],['m11','Destacada relevância histórico-cultural ou religiosa',PA]]},
 {g:'Ecossistema cavernícola',e:'Local',it:[['l1','Presença de populações estabelecidas de espécies com função ecológica importante',PA,1],['l2','Presença de população excepcional em tamanho',PA,1],['l3','Constatação de uso da cavidade por aves silvestres como local de nidificação',USO,1],['l4','Constatação de uso da cavidade por espécies migratórias',USO,1],['l5','População residente de quirópteros',PA,1]]},
 {g:'Ocorrência de espécies',e:'Local',it:[['l6','Presença de táxons novos',PA,1],['l7','Presença de espécies troglomórficas',PA,1],['l8','Presença de trogloxeno obrigatório',PA,1]]},
 {g:'Sedimentação química e clástica',e:'Local',it:[['l9','Diversidade de depósitos químicos',['Muitos tipos de espeleotemas e processos de deposição','Muitos tipos de espeleotemas ou processos de deposição','Poucos tipos ou processos','Ausência de tipos e processos']],['l10','Configuração dos espeleotemas',['Notável','Pouco significativo']],['l11','Sedimentação clástica ou química com valor científico',['Presença com valor científico','Presença sem valor científico ou ausência']]]},
 {g:'Hidrologia',e:'Local',it:[['l12','Presença de água de percolação',PA],['l13','Presença de água de condensação',PA]]},
 {g:'Espeleometria',e:'Local',it:[['l14','Projeção horizontal',ABM],['l15','Área',ABM],['l16','Desnível',ABM],['l17','Volume',ABM]]},
 {g:'Interesse científico',e:'Local',it:[['l18','Localidade tipo',PA,1],['l19','Presença de registros paleontológicos',PA],['l20','Presença de estrutura geológica de interesse científico',PA]]},
 {g:'Geossistemas',e:'Local',it:[['l21','Influência da cavidade sobre o sistema cárstico',['Alta','Baixa']],['l22','Presença de inter-relação da cavidade com alguma de relevância máxima',PA]]},
 {g:'Histórico-culturais e socioeconômicos',e:'Local',it:[['l23','Reconhecimento do valor estético/cênico da cavidade',['Mundial ou nacional','Regional','Local','Sem reconhecimento']],['l24','Visitação pública na cavidade',['Regular ou frequente','Esporádica ou casual','Sem visitação']]]},
 {g:'Ecossistema cavernícola',e:'Regional',it:[['r1','Presença de composição singular da fauna',PA,1],['r2','Presença de singularidade dos elementos faunísticos da cavidade',PA,1],['r3','Riqueza de espécies',['Alta','Média','Baixa'],1],['r4','Diversidade de espécies',['Alta','Média','Baixa'],1]]},
 {g:'Ocorrência de espécies',e:'Regional',it:[['r5','Presença de espécie rara',PA,1],['r6','Presença de troglóbios que não sejam considerados raros, endêmicos ou relictos',PA,1]]},
 {g:'Espeleometria',e:'Regional',it:[['r7','Projeção horizontal',ABM],['r8','Área',ABM],['r9','Desnível',ABM],['r10','Volume',ABM]]},
 {g:'Hidrologia',e:'Regional',it:[['r11','Presença de drenagem subterrânea',PIA],['r12','Presença de lago',PIA]]}
];
const REL_ALL=REL.flatMap(g=>g.it);
function renderRelev(){
 const c=cav(),box=$('#sub-relev');if(!c){box.innerHTML=noCavH();return}
 const rv=c.relev||{},bio=S.relF==='bio',items=bio?REL_ALL.filter(i=>i[3]):REL_ALL,done=items.filter(i=>rv[i[0]]&&rv[i[0]].v).length;
 box.innerHTML=`<div class="card"><h2>Atributos de relevância</h2><p class="mute">Checklist de campo conforme a IN MMA nº 2/2017 (Art. 3º e Anexo II). A classificação do grau de relevância é feita depois, no escritório, com a análise local e regional. Confira os termos com o texto oficial antes de usar no relatório.</p><div class="seg" style="margin:12px 0 0" id="relSeg"><button data-rf="all" aria-pressed="${!bio}">Todos (${REL_ALL.length})</button><button data-rf="bio" aria-pressed="${bio}">Biológicos (${REL_ALL.filter(i=>i[3]).length})</button></div><div class="prog" role="img" aria-label="${done} de ${items.length} avaliados"><i style="width:${(done/items.length*100).toFixed(1)}%"></i></div><p class="small mute" style="margin:0">${done} de ${items.length} avaliados${c.relevMod?` · atualizado em ${esc(fmtD(c.relevMod))}`:''}</p></div>`+
  REL.map(g=>{const its=bio?g.it.filter(i=>i[3]):g.it;if(!its.length)return'';return `<div class="card"><h2>${esc(g.e?g.e+' · ':'')}${esc(g.g)}</h2>${its.map(i=>{const v=rv[i[0]]||{};return `<div class="rel"><p>${esc(i[1])}${i[3]?'<span class="tag">bio</span>':''}</p><div class="chips">${chipsH('rl'+i[0],i[2],v.v||'',false,null,`data-rl="${i[0]}"`)}</div><input class="t" style="margin-top:8px" data-rlo="${i[0]}" placeholder="Evidência / observação" value="${esc(v.obs||'')}"></div>`}).join('')}</div>`}).join('');
}
let relT;
function relSave(){const c=cav();if(!c)return;c.relevMod=nowStr();clearTimeout(relT);relT=setTimeout(()=>dbPut('cavs',c),400)}
(()=>{const box=$('#sub-relev');
 bindForm(box,{},()=>{});
 box.addEventListener('click',e=>{const b=e.target.closest('[data-rf]');if(b){S.relF=b.dataset.rf;renderRelev()}});
 box.addEventListener('change',e=>{const t=e.target,id=t.dataset.rl,c=cav();if(!id||!c)return;c.relev=c.relev||{};c.relev[id]={...(c.relev[id]||{}),v:t.checked?t.value:''};relSave();const items=S.relF==='bio'?REL_ALL.filter(i=>i[3]):REL_ALL,done=items.filter(i=>c.relev[i[0]]&&c.relev[i[0]].v).length;const p=box.querySelector('.prog i');if(p)p.style.width=(done/items.length*100).toFixed(1)+'%';const s=box.querySelector('.prog+p');if(s)s.textContent=`${done} de ${items.length} avaliados`});
 box.addEventListener('input',e=>{const t=e.target,id=t.dataset.rlo,c=cav();if(!id||!c)return;c.relev=c.relev||{};c.relev[id]={...(c.relev[id]||{}),obs:t.value};relSave()});
})();
function csvRel(cs){const H=['projeto','cavidade','enfoque','grupo','codigo','atributo','biologico','avaliacao','evidencia_observacao'];const rows=[];for(const c of cs){const p=projOf(c),rv=c.relev||{};for(const g of REL)for(const i of g.it)rows.push([p&&p.code,c.code,g.e||'Grau máximo',g.g,i[0],i[1],i[3]?'sim':'',rv[i[0]]?.v||'',rv[i[0]]?.obs||''])}return[H,rows]}
