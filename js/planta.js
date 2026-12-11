/* RTcav — planta baixa com camadas: recursos, fauna, coletas e loggers */
const LAYERS=[{k:'rec',n:'Recursos'},{k:'fau',n:'Fauna'},{k:'col',n:'Coletas'},{k:'log',n:'Loggers'}];
const ZS=[1,1.5,2,3,4,6];
const atLabel=a=>`${(TIPOS_AT[a.tipo]||{}).n||'Atividade'}${a.camp?' · camp. '+a.camp:''} · ${fmtD(a.data)}`;

/* pinos visíveis da cavidade (filtrados pela atividade escolhida) */
function pinsOf(c){
 const P=[];if(!c)return P;const f=S.mapAt,okA=id=>f==='all'||id===f;
 if(S.lay.rec)for(const r of A('recs').filter(r=>r.cav===c.id&&r.px!=null&&(f==='all'||r.ativ===f)))P.push({x:r.px,y:r.py,c:TT(r.tipo).c,lab:(r.tipo||'O')[0]+(r.nn||''),sh:'c',open:'rec:'+r.id,t:r.code,ly:'Recurso: '+TT(r.tipo).n});
 if(S.lay.fau)for(const a of A('ativs').filter(a=>a.cav===c.id&&okA(a.id)))for(const g of a.regs||[])if(g.px!=null)P.push({x:g.px,y:g.py,c:(FGR[g.g]||FGR.outro).c,lab:(FGR[g.g]||FGR.outro).s,sh:'q',open:'at:'+a.id,t:`${g.tx||(FGR[g.g]||FGR.outro).n} (${atLabel(a)})`,ly:'Fauna: '+(FGR[g.g]||FGR.outro).n});
 if(S.lay.col)for(const x of A('amostras').filter(x=>x.cav===c.id&&x.px!=null&&(f==='all'||x.ativ===f)))P.push({x:x.px,y:x.py,c:'#1f1510',lab:String(x.nn),sh:'s',open:'am:'+x.id,t:x.code,ly:'Coleta'});
 if(S.lay.log)for(const l of A('loggers').filter(l=>l.cav===c.id&&l.px!=null))P.push({x:l.px,y:l.py,c:'#c2410c',lab:(l.pos||'?')[0],sh:'t',open:'lg:'+l.id,t:'Logger '+(l.pos||'').toLowerCase()+(l.serial?' · '+l.serial:''),ly:'Logger'});
 return P;
}
function renderLays(){
 const c=cav(),as=c?A('ativs').filter(a=>a.cav===c.id).sort((a,b)=>(b.data||'').localeCompare(a.data||'')):[];
 if(S.mapAt!=='all'&&!as.some(a=>a.id===S.mapAt))S.mapAt='all';
 $('#lays').innerHTML=S.pick?'':`<div class="chips">${LAYERS.map(l=>`<label class="chip"><input type="checkbox" data-lay="${l.k}"${S.lay[l.k]?' checked':''}><span>${l.n}</span></label>`).join('')}</div>${as.length?`<select class="t" id="mapAt" aria-label="Atividade exibida" style="width:auto"><option value="all">Todas as atividades</option>${as.map(a=>`<option value="${esc(a.id)}"${a.id===S.mapAt?' selected':''}>${esc(atLabel(a))}</option>`).join('')}</select>`:''}`;
}
function renderMap(){
 const c=cav(),has=!!(c&&c.planta);
 renderLays();
 $('#mapEmpty').hidden=has;$('#mapWrap').hidden=!has;$('#pickbar').hidden=!S.pick;$('#pickOk').disabled=!(S.pick&&S.pick.tmp);
 if(!has){$('#mapEmpty').innerHTML=c?`${CAVE_ART}<h2>Sem planta baixa</h2><p>Carregue a planta da cavidade como imagem (JPG ou PNG). Recursos, fauna, coletas e loggers aparecem nela como pinos.</p><div class="row2"><button class="btn pri" data-act="planta">Carregar planta</button></div>`:'';return}
 const img=$('#mapimg'),u=burl('pl-'+c.id,c.planta);if(img.getAttribute('src')!==u)img.src=u;
 $('#mapin').style.width=(S.zoom*100)+'%';$('#zLbl').textContent=Math.round(S.zoom*100)+'%';$('#mapin').classList.toggle('pick',!!S.pick);
 const P=pinsOf(c);
 let h=P.map(p=>`<button class="pin p-${p.sh}" style="left:${(p.x*100).toFixed(2)}%;top:${(p.y*100).toFixed(2)}%;--c:${p.c}" data-open="${esc(p.open)}" aria-label="${esc(p.t)}" title="${esc(p.t)}">${esc(p.lab)}</button>`).join('');
 const dp=S.pick?(S.pick.tmp||S.pick.xy):null;
 if(dp)h+=`<span class="pin draftpin" style="left:${(dp[0]*100).toFixed(2)}%;top:${(dp[1]*100).toFixed(2)}%;--c:${S.pick.color}"></span>`;
 $('#pins').innerHTML=h;
 const ly=[...new Map(P.map(p=>[p.ly,p])).values()];
 $('#legend').innerHTML=ly.length?ly.map(p=>`<span><i class="p-${p.sh}" style="--c:${p.c}"></i>${esc(p.ly)} (${P.filter(q=>q.ly===p.ly).length})</span>`).join(''):'<span class="mute">Nenhum ponto marcado nas camadas visíveis.</span>';
}
function zoom(z){const b=$('#mapbox');const cx=(b.scrollLeft+b.clientWidth/2)/(b.scrollWidth||1),cy=(b.scrollTop+b.clientHeight/2)/(b.scrollHeight||1);S.zoom=Math.min(6,Math.max(1,z));renderMap();requestAnimationFrame(()=>{b.scrollLeft=cx*b.scrollWidth-b.clientWidth/2;b.scrollTop=cy*b.scrollHeight-b.clientHeight/2})}

/* planta anotada em PNG com as camadas visíveis e legenda abaixo do desenho */
async function plantaPNG(c){
 const bmp=await createImageBitmap(c.planta),s=Math.min(1,4096/Math.max(bmp.width,bmp.height)),W=Math.round(bmp.width*s),H=Math.round(bmp.height*s);
 const P=pinsOf(c),ly=[...new Map(P.map(p=>[p.ly,p])).values()];
 const R=Math.max(10,Math.round(Math.max(W,H)/110)),fs=Math.round(R*1.15),lh=Math.round(fs*1.7),pd=fs,lgH=pd*2+lh*(2+Math.ceil(ly.length/2));
 const cv=document.createElement('canvas');cv.width=W;cv.height=H+lgH;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H+lgH);g.drawImage(bmp,0,0,W,H);if(bmp.close)bmp.close();
 const shape=(x,y,r,sh)=>{g.beginPath();if(sh==='c'||sh==='t')g.arc(x,y,r,0,Math.PI*2);else if(sh==='q'&&g.roundRect)g.roundRect(x-r,y-r,2*r,2*r,r*.35);else g.rect(x-r,y-r,2*r,2*r)};
 g.textBaseline='middle';g.lineJoin='round';
 for(const p of P){const x=p.x*W,y=p.y*H,r=p.sh==='s'?R*.85:R;shape(x,y,r,p.sh);g.fillStyle=p.c;g.fill();g.lineWidth=Math.max(2,R/4);g.strokeStyle='#fff';g.stroke();
  const lab=p.t.split(' (')[0].split('_').slice(-2).join('-');g.font=`700 ${fs}px Inter, sans-serif`;g.lineWidth=Math.max(3,R/2.5);g.strokeStyle='#fff';g.strokeText(lab,x+R*1.4,y);g.fillStyle='#1f1510';g.fillText(lab,x+R*1.4,y)}
 g.fillStyle='#1f1510';g.fillRect(0,H,W,2);let y=H+pd+lh/2;const os=lastOS(c);
 g.font=`700 ${Math.round(fs*1.2)}px Inter, sans-serif`;g.fillText(`${c.code||''}${c.nome?' — '+c.nome:''}`,pd,y);y+=lh;
 g.font=`400 ${fs}px Inter, sans-serif`;g.fillStyle='#6c5d52';g.fillText([os&&os.code,c.municipio,today()].filter(Boolean).join(' · '),pd,y);y+=lh;
 ly.forEach((q,i)=>{const x=pd+(i%2)*W/2,yy=y+Math.floor(i/2)*lh;shape(x+fs*.5,yy,fs*.5,q.sh);g.fillStyle=q.c;g.fill();g.fillStyle='#1f1510';g.fillText(`${q.ly} (${P.filter(z=>z.ly===q.ly).length})`,x+fs*1.5,yy)});
 return new Promise(res=>cv.toBlob(res,'image/png'));
}

$('#zIn').onclick=()=>zoom(ZS.find(z=>z>S.zoom+.01)||6);
$('#zOut').onclick=()=>zoom([...ZS].reverse().find(z=>z<S.zoom-.01)||1);
$('#mapin').addEventListener('click',e=>{if(!S.pick)return;const r=$('#mapin').getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;if(x<0||x>1||y<0||y>1)return;S.pick.tmp=[x,y];renderMap()});
$('#pickOk').onclick=()=>endPick(true);$('#pickNo').onclick=()=>endPick(false);
$('#lays').addEventListener('change',e=>{const t=e.target;if(t.dataset.lay){S.lay[t.dataset.lay]=t.checked;renderMap()}else if(t.id==='mapAt'){S.mapAt=t.value;renderMap()}});
