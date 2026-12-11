/* RTcav — recursos tróficos: ficha, medição por RA e resumo */
const TIPOS={
 GUA:{n:'Guano',c:'#8a5a2b',sub:['Hematófago','Insetívoro','Frugívoro','Misto','Indeterminado','De ave']},
 DVE:{n:'Detrito vegetal',c:'#3f8a3a',sub:['Folhiço','Galhos e troncos','Frutos e sementes','Particulado/misto']},
 RAI:{n:'Raízes',c:'#c08a10',sub:['Pendentes do teto','Na parede','No piso']},
 CAR:{n:'Carcaça / restos',c:'#b23a48',sub:['Vertebrado','Invertebrado']},
 FEZ:{n:'Fezes de outros animais',c:'#6a4c93',sub:['Mamífero não voador','Ave','Réptil ou anfíbio','Indeterminado']},
 OUT:{n:'Outro',c:'#5b6770',sub:['Biofilme / colônia microbiana','Matéria orgânica no sedimento','Outro']}
};
const ORD=Object.keys(TIPOS),ESTADOS=['Fresco','Seco','Antigo/compactado','Em decomposição'],UMID=['Seco','Úmido','Encharcado'];
const TT=t=>TIPOS[t]||TIPOS.OUT;
const recsOf=id=>S.recs.filter(r=>r.cav===id).sort((a,b)=>ORD.indexOf(a.tipo)-ORD.indexOf(b.tipo)||(a.nn||0)-(b.nn||0));
function calc(r){const kA=r.metA==='RA'?(r.kA||1):1,kL=r.metL==='RA'?(r.kL||1):1;const aC=r.area!=null?r.area*kA*kA:null,lC=r.len!=null?r.len*kL:null;return{aC,lC,kA,kL,vol:aC!=null&&r.esp!=null?aC*r.esp*10:null}}

function renderRec(){
 const c=cav(),box=$('#recList'),sum=$('#resumo');
 if(!c){sum.hidden=true;box.innerHTML=noCavH();return}
 const rs=recsOf(c.id);
 if(!rs.length){sum.hidden=true;box.innerHTML=`<div class="empty">${CAVE_SVG}<h2>Nenhum recurso nesta cavidade</h2><p>Toque em <b>+ Recurso</b> para abrir a ficha: tipo, medida por RA, posição na planta e fotos.</p></div>`;return}
 const ag={};for(const r of rs){const a=ag[r.tipo]||(ag[r.tipo]={n:0,a:0,l:0});const k=calc(r);a.n++;a.a+=k.aC||0;a.l+=k.lC||0}
 const tot=Object.values(ag).reduce((s,x)=>s+x.a,0),used=ORD.filter(t=>ag[t]);
 sum.hidden=false;
 sum.innerHTML=`<div class="vh"><h2>${rs.length} recurso${rs.length>1?'s':''}</h2><span class="mute">área total ${nf(tot)} m²</span></div>`+(tot>0?`<div class="stackbar" role="img" aria-label="Proporção da área por tipo">${used.filter(t=>ag[t].a>0).map(t=>`<i style="--c:${TT(t).c};width:${(ag[t].a/tot*100).toFixed(2)}%"></i>`).join('')}</div>`:'')+`<div class="sumg"><span class="h">Tipo</span><span class="h n">n</span><span class="h n">Área (m²)</span><span class="h n">Compr. (m)</span>${used.map(t=>`<b><i style="--c:${TT(t).c}"></i>${TT(t).n}</b><span class="n">${ag[t].n}</span><span class="n">${ag[t].a?nf(ag[t].a):'—'}</span><span class="n">${ag[t].l?nf(ag[t].l,2):'—'}</span>`).join('')}</div>`;
 box.innerHTML=rs.map(r=>{const k=calc(r);const val=k.aC!=null?nf(k.aC)+' m²':k.lC!=null?nf(k.lC,2)+' m':'sem medida';const met=r.area!=null?r.metA:r.len!=null?r.metL:'';const tag=[met,r.px!=null?'na planta':'sem posição',r.fotos&&r.fotos.length?r.fotos.length+(r.fotos.length>1?' fotos':' foto'):''].filter(Boolean).join(' · ');return `<button class="rrow" data-open="rec:${esc(r.id)}"><i class="sw" style="--c:${TT(r.tipo).c}"></i><span class="rm"><b>${esc(r.code)}</b><span>${esc([TT(r.tipo).n,r.sub,r.estado].filter(Boolean).join(' · '))}</span></span><span class="rv">${val}<small>${esc(tag)}</small></span></button>`}).join('');
}

/* ---------- ficha do recurso (folha fixa #ficha) ---------- */
const RS={d:null,isNew:true,dirty:false};
const rchips=(name,opts,val)=>opts.map(o=>{const v=o.v??o,l=o.l??o;return `<label class="chip"><input type="radio" name="${name}" value="${esc(v)}"${v===val?' checked':''}><span>${o.c?`<i style="--c:${o.c}"></i>`:''}${esc(l)}</span></label>`}).join('');
function openRec(id){
 const c=cav();if(!c)return;const r=id?S.recs.find(x=>x.id===id):null;
 RS.d=r?cloneRec(r):{id:uid(),cav:c.id,tipo:null,sub:'',estado:'',umid:'',area:null,perim:null,len:null,metA:'',metL:'',kA:1,kL:1,ptsA:null,ptsL:null,esp:null,px:null,py:null,fauna:'',obs:'',data:nowStr(),fotos:[]};
 RS.d.fotos=RS.d.fotos||[];RS.isNew=!r;RS.dirty=false;fillRec();$('#ficha').hidden=false;$('#ficha .body').scrollTop=0;
}
function fillRec(){
 const d=RS.d;
 $('#fTitle').textContent=RS.isNew?'Novo recurso':d.code;$('#fSub').textContent=(cav()?.code||'')+' · '+fmtD(d.data);
 $('#ficha').style.setProperty('--c',d.tipo?TT(d.tipo).c:'var(--line)');
 $('#fTipo').innerHTML=rchips('tipo',ORD.map(k=>({v:k,l:TT(k).n,c:TT(k).c})),d.tipo);
 fillSub();
 $('#fEst').innerHTML=rchips('estado',ESTADOS,d.estado);$('#fUmi').innerHTML=rchips('umid',UMID,d.umid);
 $('#fArea').value=d.area!=null?nf(d.area):'';$('#fLen').value=d.len!=null?nf(d.len,2):'';$('#fEsp').value=d.esp!=null?String(d.esp).replace('.',','):'';
 $('#fFauna').value=d.fauna||'';$('#fObs').value=d.obs||'';
 $('#fDel').hidden=RS.isNew;
 $('#mArea').disabled=$('#mLen').disabled=!S.ar;$('#arNote').hidden=S.ar;$('#arNote').textContent='RA indisponível: '+S.arWhy+' Digite a medida feita com trena.';
 updMeas();updPos();renderRecFotos();
}
function fillSub(){const d=RS.d,opts=d.tipo?TT(d.tipo).sub:[];if(d.sub&&!opts.includes(d.sub))d.sub='';$('#fSubt').innerHTML=`<option value="">${d.tipo?'Selecione':'Escolha o tipo primeiro'}</option>`+opts.map(o=>`<option${o===d.sub?' selected':''}>${esc(o)}</option>`).join('');$('#fSubt').disabled=!d.tipo}
function updMeas(){
 const d=RS.d,k=calc(d),lines=[];
 if(d.area!=null)lines.push(`<p><b>Área</b> · ${esc(d.metA||'Manual')}${d.metA==='RA'?` · perímetro ${nf(d.perim,2)} m`:''}${k.kA!==1?` · corrigida ${nf(k.aC)} m² (fator ${nf(k.kA,3)})`:''}</p>`);
 if(d.len!=null)lines.push(`<p><b>Comprimento</b> · ${esc(d.metL||'Manual')}${k.kL!==1?` · corrigido ${nf(k.lC,2)} m (fator ${nf(k.kL,3)})`:''}</p>`);
 const P=d.ptsA&&d.metA==='RA'?d.ptsA:d.ptsL&&d.metL==='RA'?d.ptsL:null;
 $('#mInfo').innerHTML=lines.join('')+(P?shapeSVG(P,P===d.ptsA):'');
 $('#mInfo').style.setProperty('--c',d.tipo?TT(d.tipo).c:'#0b8277');
 $('#fVol').textContent=k.vol!=null?nf(k.vol,1)+' L':'—';
}
function updPos(){const d=RS.d,c=cav();$('#fPos').textContent=d.px!=null?`Marcada (x ${nf(d.px*100,0)}%, y ${nf(d.py*100,0)}%)`:c&&c.planta?'Não marcada':'Sem planta carregada';$('#fPick').textContent=d.px!=null?'Remarcar':'Marcar na planta';$('#fPick').disabled=!(c&&c.planta)}
function renderRecFotos(){const d=RS.d;$('#fFotos').innerHTML=d.fotos.map((b,i)=>`<div class="foto"><img src="${burl('ft-'+d.id+'-'+i+'-'+b.size,b)}" alt="Foto ${i+1}"><button data-rmfoto="${i}" aria-label="Remover foto ${i+1}">✕</button></div>`).join('')||'<p class="mute" style="grid-column:1/-1;margin:0">Nenhuma foto. Inclua uma escala na imagem.</p>'}
async function closeRec(force){if(!force&&RS.dirty&&!await ask('Descartar as alterações desta ficha?','Descartar'))return;$('#ficha').hidden=true;RS.d=null;RS.dirty=false}
async function saveRec(){
 const d=RS.d,c=cav();if(!d.tipo){toast('Escolha o tipo do recurso');$('#fTipo').scrollIntoView({block:'center'});return}
 const old=S.recs.find(x=>x.id===d.id);
 if(!old||old.tipo!==d.tipo){const used=S.recs.filter(x=>x.cav===c.id&&x.tipo===d.tipo&&x.id!==d.id).map(x=>x.nn||0);d.nn=(used.length?Math.max(...used):0)+1}
 d.code=`${c.code||'CAV'}_${d.tipo}_${pad(d.nn)}`;d.mod=nowStr();
 const rec={...d,fotos:[...d.fotos]};
 const i=S.recs.findIndex(x=>x.id===d.id);if(i>=0)S.recs[i]=rec;else S.recs.push(rec);
 await dbPut('recs',rec);await closeRec(true);renderAll();toast('Salvo: '+rec.code);
}
async function delRec(){const d=RS.d;if(!await ask(`Excluir ${d.code}? Esta ação não pode ser desfeita.`,'Excluir'))return;S.recs=S.recs.filter(r=>r.id!==d.id);await dbDel('recs',d.id);await closeRec(true);renderAll();toast('Recurso excluído')}

/* forma medida, projetada no plano do recurso */
function shapeSVG(P,closed){
 if(!P||P.length<2)return'';
 let n=[0,1,0];
 if(closed&&P.length>=3){const o=P[0];let s=[0,0,0];for(let i=0;i<P.length;i++)s=add(s,cross(sub(P[i],o),sub(P[(i+1)%P.length],o)));if(vlen(s)>1e-9)n=nrm(s)}
 else{const d=sub(P[P.length-1],P[0]);if(Math.hypot(d[0],d[2])<.3*vlen(d)){const w=cross(d,[0,1,0]);n=vlen(w)>1e-9?nrm(w):[0,0,1]}}
 const u=nrm(cross(n,Math.abs(n[1])<.9?[0,1,0]:[1,0,0])),v=cross(n,u),Q=P.map(p=>[dot(p,u),dot(p,v)]);
 const xs=Q.map(q=>q[0]),ys=Q.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 const W=320,H=170,pd=20,bh=22,s=Math.min((W-2*pd)/Math.max(x1-x0,1e-3),(H-2*pd-bh)/Math.max(y1-y0,1e-3));
 const ox=pd+((W-2*pd)-(x1-x0)*s)/2,oy=pd+((H-2*pd-bh)-(y1-y0)*s)/2,X=x=>(ox+(x-x0)*s).toFixed(1),Y=y=>(oy+(y-y0)*s).toFixed(1);
 const nice=[.02,.05,.1,.2,.25,.5,1,2,5,10,20],tg=(W-2*pd)/s*.3,sb=nice.reduce((b,c)=>c<=tg?c:b,nice[0]),sp=(sb*s).toFixed(1);
 return `<svg class="shape" viewBox="0 0 ${W} ${H}" role="img" aria-label="Forma medida pela RA, vista de cima"><${closed?'polygon':'polyline'} points="${Q.map(q=>X(q[0])+','+Y(q[1])).join(' ')}" fill="${closed?'var(--c)':'none'}" fill-opacity=".2" stroke="var(--c)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${Q.map(q=>`<circle cx="${X(q[0])}" cy="${Y(q[1])}" r="3.5" fill="var(--c)"/>`).join('')}<path d="M${pd} ${H-14}h${sp}M${pd} ${H-19}v10M${(pd+ +sp).toFixed(1)} ${H-19}v10" stroke="currentColor" stroke-width="2"/><text x="${(pd+ +sp+8).toFixed(1)}" y="${H-9}" font-size="13" fill="currentColor" font-family="Barlow,sans-serif">${String(sb).replace('.',',')} m</text></svg>`;
}

/* eventos da ficha do recurso */
$('#fClose').onclick=()=>closeRec(false);$('#fSave').onclick=saveRec;$('#fDel').onclick=delRec;
$('#fCam').onclick=()=>pickPhotos(RS.d.fotos,()=>{RS.dirty=true;renderRecFotos()},true);
$('#fGal').onclick=()=>pickPhotos(RS.d.fotos,()=>{RS.dirty=true;renderRecFotos()},false);
$('#fFotos').addEventListener('click',e=>{const b=e.target.closest('[data-rmfoto]');if(b){RS.d.fotos.splice(+b.dataset.rmfoto,1);RS.dirty=true;renderRecFotos()}});
$('#fPick').onclick=()=>{const d=RS.d;pickOnMap(d.px!=null?[d.px,d.py]:null,d.tipo?TT(d.tipo).c:'#0b8277',xy=>{d.px=xy[0];d.py=xy[1];RS.dirty=true;updPos()})};
$('#ficha').addEventListener('pointerdown',e=>{const l=e.target.closest('.chip');if(l){const i=l.querySelector('input');i.dataset.was=i.checked?'1':''}});
$('#ficha').addEventListener('click',e=>{const i=e.target.closest('.chip input');if(!i)return;const was=i.dataset.was==='1';i.dataset.was='';if(was&&i.name!=='tipo'){i.checked=false;RS.d[i.name]='';RS.dirty=true}});
$('#ficha').addEventListener('change',e=>{
 const d=RS.d,t=e.target;if(!d)return;RS.dirty=true;
 if(t.name==='tipo'){d.tipo=t.value;$('#ficha').style.setProperty('--c',TT(d.tipo).c);fillSub();updMeas()}
 else if(t.name==='estado'||t.name==='umid')d[t.name]=t.value;
 else if(t.id==='fSubt')d.sub=t.value;
});
$('#ficha').addEventListener('input',e=>{
 const d=RS.d,t=e.target;if(!d)return;RS.dirty=true;
 if(t.id==='fArea'){d.area=num(t.value);d.metA=d.area!=null?'Manual':'';d.kA=1;d.ptsA=null;d.perim=null;updMeas()}
 else if(t.id==='fLen'){d.len=num(t.value);d.metL=d.len!=null?'Manual':'';d.kL=1;d.ptsL=null;updMeas()}
 else if(t.id==='fEsp'){d.esp=num(t.value);updMeas()}
 else if(t.id==='fFauna')d.fauna=t.value;else if(t.id==='fObs')d.obs=t.value;
});
$('#mArea').onclick=()=>arStart('area',res=>{const d=RS.d;if(!d)return;d.area=+res.area.toFixed(4);d.perim=+res.perim.toFixed(3);d.ptsA=res.pts;d.metA='RA';d.kA=cav().k||1;$('#fArea').value=nf(d.area);RS.dirty=true;updMeas()});
$('#mLen').onclick=()=>arStart('linha',res=>{const d=RS.d;if(!d)return;d.len=+res.len.toFixed(3);d.ptsL=res.pts;d.metL='RA';d.kL=cav().k||1;$('#fLen').value=nf(d.len,2);RS.dirty=true;updMeas()});

/* planilha de recursos */
function csvRecursos(cs){
 const H=['projeto','cavidade','nome_cavidade','campanha','equipe','codigo','data_hora','tipo','subtipo','estado','umidade_substrato','metodo_area','area_m2','fator_afericao_area','area_corrigida_m2','perimetro_m','metodo_comprimento','comprimento_m','fator_afericao_comprimento','comprimento_corrigido_m','espessura_cm','volume_estimado_L','planta_x_pct','planta_y_pct','fauna_associada','observacoes','n_fotos'];
 const rows=[];for(const c of cs){const p=projOf(c);for(const r of recsOf(c.id)){const k=calc(r);rows.push([p&&p.code,c.code,c.nome,c.camp,c.eq,r.code,r.data,TT(r.tipo).n,r.sub,r.estado,r.umid,r.area!=null?r.metA:'',cn(r.area),r.area!=null?cn(k.kA,4):'',cn(k.aC),cn(r.perim,2),r.len!=null?r.metL:'',cn(r.len,2),r.len!=null?cn(k.kL,4):'',cn(k.lC,2),cn(r.esp,1),cn(k.vol,1),r.px!=null?cn(r.px*100,1):'',r.py!=null?cn(r.py*100,1):'',r.fauna,r.obs,(r.fotos||[]).length])}}
 return[H,rows];
}
