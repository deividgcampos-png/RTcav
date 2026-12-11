/* RTcav — medição por realidade aumentada (WebXR + hit-test) */
const AR={s:null,gl:null,ref:null,hts:null,mode:'area',pts:[],hit:null,st:'',done:null,res:null,ov:false,lb:'',ls:''};
const MODES={area:{t:'Área',h:'Contorne a mancha pela borda, sem pisar no recurso. Mínimo de 3 pontos.',min:3},linha:{t:'Comprimento',h:'Marque o início e o fim. Em formas curvas, marque pontos ao longo.',min:2},aferir:{t:'Aferição',h:'Estenda a trena no piso e marque as duas pontas da referência.',min:2,max:2}};
const STXT={start:'Abrindo a câmera…',search:'Procurando superfície: aponte para o piso iluminado e mova devagar',ok:'Superfície detectada',lost:'Rastreamento perdido: ilumine a área e mova devagar'};
async function arCheck(){
 let fr=false;try{fr=window.top!==window}catch(e){fr=true}
 const inst='Abra o app pelo endereço instalado, no Chrome do Android.';
 if(fr){S.arWhy='esta prévia roda dentro do Claude, que não libera a câmera. '+inst;return false}
 if(!/^https?:$/.test(location.protocol)){S.arWhy='o app foi aberto como arquivo no celular, e o Chrome só libera a RA para páginas abertas por um endereço https.';return false}
 if(!window.isSecureContext){S.arWhy='a página precisa ser aberta por um endereço https.';return false}
 if(!navigator.xr){S.arWhy='este navegador não tem WebXR. Use o Chrome no Android (iPhone não é compatível).';return false}
 try{const ok=await navigator.xr.isSessionSupported('immersive-ar');if(!ok)S.arWhy='este aparelho não oferece RA no navegador. Instale ou atualize o Google Play Services para RA (ARCore).';return ok}catch(e){S.arWhy='o navegador bloqueou a RA.';return false}
}
const VS='attribute vec3 p;uniform mat4 P,V,M;void main(){gl_Position=P*V*M*vec4(p,1.0);}',FS='precision mediump float;uniform vec4 c;void main(){gl_FragColor=c;}';
function glInit(gl){const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o};const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);AR.prog=pr;AR.u={P:gl.getUniformLocation(pr,'P'),V:gl.getUniformLocation(pr,'V'),M:gl.getUniformLocation(pr,'M'),c:gl.getUniformLocation(pr,'c')};AR.a=gl.getAttribLocation(pr,'p');AR.buf=gl.createBuffer()}
const I4=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
function ring(r1,r2,n){const v=[];for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a);v.push(r1*c,0,r1*s,r2*c,0,r2*s)}return new Float32Array(v)}
function disc(r,n){const v=[0,0,0];for(let i=0;i<=n;i++){const a=i/n*Math.PI*2;v.push(r*Math.cos(a),0,r*Math.sin(a))}return new Float32Array(v)}
const RING=ring(.03,.04,40),DOT=disc(.005,12),DISC=disc(.011,20);
const hpos=m=>[m[12],m[13],m[14]],hnor=m=>nrm([m[4],m[5],m[6]]);
function ribbon(a,b,n,hw){const d=nrm(sub(b,a));let w=cross(d,n);if(vlen(w)<1e-6)w=cross(d,[1,0,0]);w=scl(nrm(w),hw);const L=scl(n,.002),A=add(a,L),B=add(b,L),p1=add(A,w),p2=sub(A,w),p3=add(B,w),p4=sub(B,w);return[...p1,...p2,...p3,...p3,...p2,...p4]}
function gdraw(v,mode,col,M){const gl=AR.gl;gl.uniformMatrix4fv(AR.u.M,false,M||I4);gl.uniform4fv(AR.u.c,col);gl.bindBuffer(gl.ARRAY_BUFFER,AR.buf);gl.bufferData(gl.ARRAY_BUFFER,v,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(AR.a);gl.vertexAttribPointer(AR.a,3,gl.FLOAT,false,0,0);gl.drawArrays(mode,0,v.length/3)}
function drawScene(Pm,Vm){
 const gl=AR.gl;gl.useProgram(AR.prog);gl.uniformMatrix4fv(AR.u.P,false,Pm);gl.uniformMatrix4fv(AR.u.V,false,Vm);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 const pts=AR.pts,hit=AR.hit,C=[.18,.85,.78,1],W=[1,1,1,.9],F=[1,1,1,.35],mx=MODES[AR.mode].max;
 const v=[];for(let i=1;i<pts.length;i++)v.push(...ribbon(pts[i-1].p,pts[i].p,pts[i].n,.004));if(v.length)gdraw(new Float32Array(v),gl.TRIANGLES,C);
 if(hit&&pts.length&&(!mx||pts.length<mx)){const hp=hpos(hit),hn=hnor(hit);gdraw(new Float32Array(ribbon(pts[pts.length-1].p,hp,hn,.003)),gl.TRIANGLES,W);if(AR.mode==='area'&&pts.length>=2)gdraw(new Float32Array(ribbon(hp,pts[0].p,hn,.002)),gl.TRIANGLES,F)}
 else if(AR.mode==='area'&&pts.length>=3)gdraw(new Float32Array(ribbon(pts[pts.length-1].p,pts[0].p,pts[0].n,.002)),gl.TRIANGLES,F);
 for(const q of pts)gdraw(DISC,gl.TRIANGLE_FAN,C,q.m);
 if(hit){gdraw(RING,gl.TRIANGLE_STRIP,[1,1,1,.95],hit);gdraw(DOT,gl.TRIANGLE_FAN,[1,1,1,.95],hit)}
}
function arStatus(st){if(st===AR.st)return;AR.st=st;const e=$('#arSt');e.textContent=STXT[st];e.dataset.s=st;$('#arCross').hidden=st==='ok'}
function arRead(){
 const P=AR.pts.map(q=>q.p),mx=MODES[AR.mode].max,live=AR.hit&&(!mx||P.length<mx)?[...P,hpos(AR.hit)]:P;let big='—',small='';
 if(AR.mode==='area'){const m=measure(live,true);big=live.length>=3?nf(m.area)+' m²':'—';small=`${P.length} ponto${P.length===1?'':'s'} · perímetro ${nf(m.perim,2)} m`}
 else{const m=measure(live,false);big=live.length>=2?nf(m.len,AR.mode==='aferir'?3:2)+' m':'—';small=`${P.length} ponto${P.length===1?'':'s'}`}
 if(big!==AR.lb){$('#arBig').textContent=big;AR.lb=big}if(small!==AR.ls){$('#arSmall').textContent=small;AR.ls=small}
 $('#arDone').disabled=P.length<MODES[AR.mode].min;$('#arUndo').disabled=!P.length;$('#arAdd').disabled=!!mx&&P.length>=mx;
}
function arFrame(t,frame){
 const s=frame.session;s.requestAnimationFrame(arFrame);const gl=AR.gl,layer=s.renderState.baseLayer;if(!gl||!layer)return;
 gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
 const pose=frame.getViewerPose(AR.ref);AR.hit=null;
 if(!pose){arStatus('lost');arRead();return}
 const hits=AR.hts?frame.getHitTestResults(AR.hts):[];if(hits.length){const hp=hits[0].getPose(AR.ref);if(hp)AR.hit=hp.transform.matrix}
 arStatus(pose.emulatedPosition?'lost':AR.hit?'ok':'search');
 for(const view of pose.views){const vp=layer.getViewport(view);gl.viewport(vp.x,vp.y,vp.width,vp.height);drawScene(view.projectionMatrix,view.transform.inverse.matrix)}
 arRead();
}
let flashT;function arFlash(m){const e=$('#arHint');e.textContent=m;clearTimeout(flashT);flashT=setTimeout(()=>{e.textContent=MODES[AR.mode].h},2200)}
function arAdd(){const mx=MODES[AR.mode].max;if(mx&&AR.pts.length>=mx)return;if(!AR.hit){arFlash('Sem superfície na mira. Ilumine o piso e mova devagar.');return}const m=Float32Array.from(AR.hit);AR.pts.push({p:hpos(m),n:hnor(m),m});try{navigator.vibrate&&navigator.vibrate(15)}catch(e){}arRead()}
function arResult(){const P=AR.pts.map(q=>q.p.map(x=>+x.toFixed(4)));return{mode:AR.mode,pts:P,...measure(P,AR.mode==='area')}}
function arEnd(){try{AR.hts&&AR.hts.cancel()}catch(e){}$('#ar').hidden=true;if(!AR.ov&&!AR.res&&!AR.cancel&&AR.pts.length>=MODES[AR.mode].min)AR.res=arResult();const cb=AR.done,res=AR.res;Object.assign(AR,{s:null,hts:null,gl:null,done:null,res:null,pts:[],hit:null});if(cb&&res)cb(res)}
async function arStart(mode,done){
 if(!S.ar){toast('RA indisponível: '+S.arWhy);return}if(AR.s)return;
 Object.assign(AR,{mode,pts:[],hit:null,st:'',done,res:null,cancel:false,lb:'',ls:''});
 const ov=$('#ar');ov.hidden=false;$('#arMode').textContent=MODES[mode].t;$('#arHint').textContent=MODES[mode].h;arStatus('start');arRead();
 let s;try{s=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['hit-test'],optionalFeatures:['dom-overlay'],domOverlay:{root:ov}})}
 catch(e){try{s=await navigator.xr.requestSession('immersive-ar',{optionalFeatures:['hit-test','dom-overlay'],domOverlay:{root:ov}})}catch(e2){ov.hidden=true;toast(e.name==='NotSupportedError'?'O Chrome recusou a RA. Abra o app pelo endereço https e confira se o Google Play Services para RA está atualizado.':'Não foi possível abrir a RA ('+(e.message||e.name||e)+')');return}}
 AR.s=s;AR.ov=!!s.domOverlayState;s.addEventListener('end',arEnd);if(!AR.ov)s.addEventListener('select',arAdd);
 try{const cv=document.createElement('canvas'),gl=cv.getContext('webgl',{xrCompatible:true,alpha:true,antialias:true});if(!gl)throw new Error('WebGL indisponível');AR.gl=gl;glInit(gl);s.updateRenderState({baseLayer:new XRWebGLLayer(s,gl)});AR.ref=await s.requestReferenceSpace('local');const viewer=await s.requestReferenceSpace('viewer');AR.hts=await s.requestHitTestSource({space:viewer});s.requestAnimationFrame(arFrame)}
 catch(e){toast('Falha ao iniciar a RA: '+(e.message||e));AR.cancel=true;try{await s.end()}catch(_){arEnd()}}
}
$('#ar').addEventListener('beforexrselect',e=>e.preventDefault());
$('#arAdd').onclick=arAdd;$('#arUndo').onclick=()=>{AR.pts.pop();arRead()};
$('#arDone').onclick=()=>{if(AR.pts.length<MODES[AR.mode].min)return;AR.res=arResult();AR.s?AR.s.end():arEnd()};
$('#arCancel').onclick=()=>{AR.res=null;AR.cancel=true;AR.s?AR.s.end():arEnd()};
