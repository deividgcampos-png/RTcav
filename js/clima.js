/* RTcav — monitoramento climático com data loggers */
const lgOf=id=>A('loggers').filter(l=>l.cav===id).sort((a,b)=>LPOS.indexOf(a.pos)-LPOS.indexOf(b.pos)||(a.inst||'').localeCompare(b.inst||''));
const lgPts=l=>(l.files||[]).flatMap(f=>f.pts||[]).sort((a,b)=>a[0]-b[0]);

function renderClima(){
 const c=cav(),box=$('#cvLog');if(!c){box.innerHTML='';return}
 const ls=lgOf(c.id);
 box.innerHTML=`<div class="card" style="margin-bottom:10px"><h2>Data loggers</h2><p class="mute">Cadastre cada logger com a posição na planta. Na volta, importe o arquivo baixado (CSV ou TXT) para ver o gráfico e exportar a série. A leitura de cada campanha fica registrada na ficha de monitoramento.</p><div class="row2">${can('lg.edit')?'<button class="btn pri" data-act="newlg">+ Logger</button>':''}</div></div>`+(ls.length?ls.map(l=>{const P=lgPts(l),st=lgStats(P);return `<button class="rrow" data-open="lg:${esc(l.id)}"><i class="sw" style="--c:#e0703a"></i><span class="rm"><b>Logger ${esc((l.pos||'').toLowerCase())}${l.serial?' · '+esc(l.serial):''}</b><span>${esc([l.modelo,l.inst?'instalado '+fmtD(l.inst):'',l.ret?'retirado '+fmtD(l.ret):'',(l.files||[]).length+' arquivo(s)'].filter(Boolean).join(' · '))}</span></span><span class="rv">${st?nf(st.tmed,1)+' °C':'—'}<small>${st&&st.umed!=null?nf(st.umed,0)+'% UR':P.length?'':'sem dados'}</small></span></button>`}).join(''):'');
}
function lgStats(P){if(!P.length)return null;let tn=1e9,tx=-1e9,ts=0,tc=0,un=1e9,ux=-1e9,us=0,uc=0;for(const p of P){if(p[1]!=null){tn=Math.min(tn,p[1]);tx=Math.max(tx,p[1]);ts+=p[1];tc++}if(p[2]!=null){un=Math.min(un,p[2]);ux=Math.max(ux,p[2]);us+=p[2];uc++}}return{n:P.length,t0:P[0][0],t1:P[P.length-1][0],tmin:tc?tn:null,tmax:tc?tx:null,tmed:tc?ts/tc:null,umin:uc?un:null,umax:uc?ux:null,umed:uc?us/uc:null}}
const tsStr=ms=>{const d=new Date(ms);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`};

/* leitura de arquivos exportados (HOBOware, Testo, Elitech e similares) */
function splitCSV(line,sep){const out=[];let cur='',q=false;for(let i=0;i<line.length;i++){const ch=line[i];if(q){if(ch==='"'){if(line[i+1]==='"'){cur+='"';i++}else q=false}else cur+=ch}else if(ch==='"')q=true;else if(ch===sep){out.push(cur);cur=''}else cur+=ch}out.push(cur);return out.map(s=>s.trim())}
function parseLogger(text){
 const lines=text.replace(/^﻿/,'').split(/\r?\n/).filter(l=>l.trim());
 if(lines.length<3)throw new Error('arquivo vazio');
 const sample=lines.slice(0,30).join('\n'),sep=['\t',';',','].map(s=>[s,(sample.split(s).length-1)]).sort((a,b)=>b[1]-a[1])[0][0];
 let hi=-1,cols;
 for(let i=0;i<Math.min(lines.length,40);i++){const c=splitCSV(lines[i],sep).map(x=>x.toLowerCase());if(c.some(x=>/temp|°c|ºc/.test(x))){hi=i;cols=c;break}}
 if(hi<0)throw new Error('não encontrei a coluna de temperatura');
 const fi=re=>cols.findIndex(x=>re.test(x));
 const iT=fi(/temp|°c|ºc/),iH=fi(/\brh\b|umid|hum|%/),iDT=fi(/date ?time|data ?hora|timestamp/);
 const iD=iDT>=0?iDT:fi(/date|data/),iTm=iDT>=0?-1:fi(/^time$|^hora|^tempo|time\b/);
 if(iD<0)throw new Error('não encontrei a coluna de data');
 const raw=[];for(const l of lines.slice(hi+1)){const c=splitCSV(l,sep);let ds=c[iD]||'';if(iTm>=0&&iTm!==iD)ds+=' '+(c[iTm]||'');const t=num(c[iT]),h=iH>=0&&iH!==iT?num(c[iH]):null;if(ds.trim()&&(t!=null||h!=null))raw.push([ds.trim(),t,h])}
 if(!raw.length)throw new Error('nenhuma leitura reconhecida');
 const RE=/^(\d{1,4})[\/.\-](\d{1,2})[\/.\-](\d{1,4})[ T,]+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:[.,]\d+)?\s*([AaPp][Mm])?/;
 let dmy=null;for(const r of raw){const m=RE.exec(r[0]);if(!m||m[1].length===4)continue;if(+m[1]>12){dmy=true;break}if(+m[2]>12){dmy=false;break}}
 if(dmy===null)dmy=!raw.some(r=>/[ap]m/i.test(r[0]));
 const pts=[];
 for(const r of raw){const m=RE.exec(r[0]);if(!m)continue;let y,mo,d;if(m[1].length===4){y=+m[1];mo=+m[2];d=+m[3]}else{y=+m[3];if(y<100)y+=2000;if(dmy){d=+m[1];mo=+m[2]}else{mo=+m[1];d=+m[2]}}let H=+m[4];if(m[7]){const pm=/p/i.test(m[7]);if(pm&&H<12)H+=12;if(!pm&&H===12)H=0}const ts=new Date(y,mo-1,d,H,+m[5],+(m[6]||0)).getTime();if(!isNaN(ts))pts.push([ts,r[1],r[2]])}
 if(!pts.length)throw new Error('formato de data não reconhecido');
 pts.sort((a,b)=>a[0]-b[0]);
 return{pts,cols:{temp:cols[iT],ur:iH>=0?cols[iH]:'',data:cols[iD]}};
}
function chartH(P){
 if(P.length<2)return'';
 const W=640,H=230,ml=40,mr=40,mt=14,mb=30,b=Math.ceil(P.length/500),Q=[];
 for(let i=0;i<P.length;i+=b){const g=P.slice(i,i+b),t=g.filter(p=>p[1]!=null),u=g.filter(p=>p[2]!=null);Q.push([g[0][0],t.length?t.reduce((s,p)=>s+p[1],0)/t.length:null,u.length?u.reduce((s,p)=>s+p[2],0)/u.length:null])}
 const x0=Q[0][0],x1=Q[Q.length-1][0]||x0+1,ts=Q.filter(q=>q[1]!=null).map(q=>q[1]),us=Q.filter(q=>q[2]!=null).map(q=>q[2]);
 const tl=ts.length?Math.floor(Math.min(...ts)-.5):0,th=ts.length?Math.ceil(Math.max(...ts)+.5):1,ul=us.length?Math.max(0,Math.floor(Math.min(...us)/5)*5-5):0,uh=us.length?Math.min(100,Math.ceil(Math.max(...us)/5)*5+5):100;
 const X=x=>(ml+(x-x0)/(x1-x0||1)*(W-ml-mr)).toFixed(1),YT=v=>(mt+(th-v)/(th-tl||1)*(H-mt-mb)).toFixed(1),YU=v=>(mt+(uh-v)/(uh-ul||1)*(H-mt-mb)).toFixed(1);
 const path=(k,Y)=>{let d='',pen=false;for(const q of Q){if(q[k]==null){pen=false;continue}d+=(pen?'L':'M')+X(q[0])+' '+Y(q[k]);pen=true}return d};
 const d0=new Date(x0),d1=new Date(x1),lab=d=>`${pad(d.getDate())}/${pad(d.getMonth()+1)}`;
 return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Temperatura e umidade relativa ao longo do tempo"><g font-family="Inter,sans-serif" font-size="12" fill="currentColor"><line x1="${ml}" y1="${H-mb}" x2="${W-mr}" y2="${H-mb}" stroke="currentColor" stroke-opacity=".3"/>${ts.length?`<text x="4" y="${mt+4}" fill="#F0915F">${th} °C</text><text x="4" y="${H-mb}" fill="#F0915F">${tl} °C</text>`:''}${us.length?`<text x="${W-36}" y="${mt+4}" fill="#7FC8B4">${uh}%</text><text x="${W-36}" y="${H-mb}" fill="#7FC8B4">${ul}%</text>`:''}<text x="${ml}" y="${H-10}">${lab(d0)}</text><text x="${W-mr}" y="${H-10}" text-anchor="end">${lab(d1)}</text></g>${us.length?`<path d="${path(2,YU)}" fill="none" stroke="#7FC8B4" stroke-width="1.6" stroke-linejoin="round"/>`:''}${ts.length?`<path d="${path(1,YT)}" fill="none" stroke="#F0915F" stroke-width="1.8" stroke-linejoin="round"/>`:''}</svg>`;
}
function lgFilesH(l){
 const P=lgPts(l),st=lgStats(P);
 return (l.files||[]).map((f,i)=>`<div class="pg"><div class="pgh"><b>${esc(f.nome)}</b><button type="button" class="lnk" data-rmfile="${i}">Remover</button></div><p class="mute small" style="margin:0">${f.pts.length} leituras · ${esc(fmtD(tsStr(f.pts[0][0])))} a ${esc(fmtD(tsStr(f.pts[f.pts.length-1][0])))} · importado em ${esc(fmtD(f.imp))}</p></div>`).join('')+
  (st?`<div class="stat"><div>T mín<b>${nf(st.tmin,1)} °C</b></div><div>T média<b>${nf(st.tmed,1)} °C</b></div><div>T máx<b>${nf(st.tmax,1)} °C</b></div>${st.umed!=null?`<div>UR mín<b>${nf(st.umin,0)}%</b></div><div>UR média<b>${nf(st.umed,0)}%</b></div><div>UR máx<b>${nf(st.umax,0)}%</b></div>`:''}</div>${chartH(P)}<p class="small" style="margin:6px 0 0"><span style="color:#F0915F">━ temperatura</span> · <span style="color:#7FC8B4">━ umidade relativa</span></p>`:'<p class="mute">Nenhum arquivo importado.</p>')+
  `<div class="row2"><button type="button" class="btn ac" data-a="imp">Importar arquivo baixado</button></div>`;
}
let LGIMP=null;
function openLg(id){
 const old=id?S.loggers.find(x=>x.id===id):null,c=old?cavById(old.cav):cav(),isNew=!old;if(!c||!c.id)return;
 const l=old?cloneRec(old):{id:uid(),cav:c.id,pos:'',serial:'',modelo:'',intervalo:null,altura:null,inst:today(),ret:'',px:null,py:null,obs:'',fotos:[],files:[]};
 l.fotos=l.fotos||[];l.files=l.files||[];
 const el=openSheet({title:isNew?'Novo data logger':`Logger ${(l.pos||'').toLowerCase()}${l.serial?' · '+l.serial:''}`,sub:c.code||'',color:'#e0703a',
  body:`<section class="fs"><h3>Cadastro</h3>${fieldH({k:'pos',l:'Posição na cavidade',t:'one',o:LPOS},l)}<div class="g2"><div>${fieldH({k:'serial',l:'Nº de série / ID',t:'text'},l)}</div><div>${fieldH({k:'modelo',l:'Modelo',t:'text',ph:'Ex.: HOBO MX2301'},l)}</div><div>${fieldH({k:'intervalo',l:'Intervalo de registro (min)',t:'num'},l)}</div><div>${fieldH({k:'altura',l:'Altura do piso (m)',t:'num'},l)}</div><div>${fieldH({k:'inst',l:'Instalação',t:'date'},l)}</div><div>${fieldH({k:'ret',l:'Retirada',t:'date'},l)}</div></div><span class="f">Posição na planta</span><div data-cus="pos">${posH(l)}</div></section>
  <section class="fs"><h3>Dados baixados</h3><div data-cus="files">${lgFilesH(l)}</div></section>
  <section class="fs"><h3>Observações e fotos</h3>${fieldH({k:'obs',l:'Observações',t:'area',rows:2},l)}<span class="f">Fotos</span><div data-cus="fotos">${fotosH(l.fotos,'lg'+l.id)}</div></section>`,
  foot:`${isNew||!can('lg.del')?'':'<button class="btn danger" data-a="del">Excluir</button>'}<button class="btn pri grow" data-a="save">Salvar logger</button>`});
 const dirty=()=>{el._dirty=true},rrFiles=()=>{el.querySelector('[data-cus="files"]').innerHTML=lgFilesH(l)};
 bindForm(el.querySelector('.bin'),l,dirty);
 bindFotos(el.querySelector('[data-cus="fotos"]'),()=>l.fotos,()=>{el.querySelector('[data-cus="fotos"]').innerHTML=fotosH(l.fotos,'lg'+l.id)},dirty);
 el.addEventListener('click',async e=>{
  const rf=e.target.closest('[data-rmfile]');if(rf){if(await ask('Remover este arquivo importado do logger?','Remover')){l.files.splice(+rf.dataset.rmfile,1);dirty();rrFiles()}return}
  const b=e.target.closest('[data-a]');if(!b)return;
  if(b.dataset.a==='pos')pickOnMap(l.px!=null?[l.px,l.py]:null,'#e0703a',xy=>{l.px=xy[0];l.py=xy[1];dirty();el.querySelector('[data-cus="pos"]').innerHTML=posH(l)},l.cav);
  else if(b.dataset.a==='imp'){LGIMP=async f=>{try{const r=parseLogger(await f.text());l.files.push({id:uid(),nome:f.name,imp:nowStr(),cols:r.cols,pts:r.pts});dirty();rrFiles();toast(`${r.pts.length} leituras importadas`)}catch(err){toast('Não consegui ler o arquivo: '+err.message)}};$('#inLog').click()}
  else if(b.dataset.a==='save'){if(!l.pos){toast('Escolha a posição do logger');return}stamp(l);const i=S.loggers.findIndex(x=>x.id===l.id);if(i>=0)S.loggers[i]=l;else S.loggers.push(l);await dbPut('loggers',l);await el.close(true);renderAll();toast('Logger salvo')}
  else if(b.dataset.a==='del'){const o=S.loggers.find(x=>x.id===l.id);if(!o||!await ask('Excluir este logger? Ele vai para os itens excluídos (aba Mais), com os dados importados.','Excluir'))return;await softDel('loggers',o);await el.close(true);renderAll()}
 });
}
$('#inLog').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f&&LGIMP){const fn=LGIMP;LGIMP=null;fn(f)}};

function csvLg(sc){const cs=sc.cavs;const H=['os','cavidade','posicao','serial','modelo','intervalo_min','altura_m','instalacao','retirada','planta_x_pct','planta_y_pct','arquivos','leituras','inicio','fim','T_min','T_media','T_max','UR_min','UR_media','UR_max','observacoes'];const rows=[];for(const c of cs){const p=lastOS(c);for(const l of lgOf(c.id)){const P=lgPts(l),s=lgStats(P)||{};rows.push([p&&p.code,c.code,l.pos,l.serial,l.modelo,l.intervalo??'',cn(l.altura,2),l.inst,l.ret,l.px!=null?cn(l.px*100,1):'',l.py!=null?cn(l.py*100,1):'',(l.files||[]).length,s.n||0,s.t0?tsStr(s.t0):'',s.t1?tsStr(s.t1):'',cn(s.tmin,2),cn(s.tmed,2),cn(s.tmax,2),cn(s.umin,1),cn(s.umed,1),cn(s.umax,1),l.obs])}}return[H,rows]}
function csvSer(sc){const cs=sc.cavs;const H=['os','cavidade','posicao','serial','data_hora','temperatura_C','umidade_relativa_pct'];const rows=[];for(const c of cs){const p=lastOS(c);for(const l of lgOf(c.id))for(const q of lgPts(l))rows.push([p&&p.code,c.code,l.pos,l.serial,tsStr(q[0]),cn(q[1],2),cn(q[2],1)])}return[H,rows]}
