import {stressAnalysis, rosetteAnalysis, fmt} from './analysis.mjs';
import {CASES, checkResults} from './validation.mjs';

const $ = id => document.getElementById(id);
const num = id => { const el = $(id); if (el.value.trim() === '') throw new RangeError(`${el.getAttribute('aria-label') || id} is required.`); const n = Number(el.value); if(!Number.isFinite(n))throw new RangeError('Input values must be finite numbers.'); return n; };
const set = (id, value, digits=2) => $(id).textContent = value === null ? 'Any angle' : fmt(value,digits);
const wrap = (v, lo=-90, hi=90) => ((v-lo) % (hi-lo) + (hi-lo)) % (hi-lo) + lo;
let currentStress;
let currentRosette;
let selectedRosette='rectangular';
const presets={mixed:{sx:80,sy:20,txy:30,theta:30},uniaxial:{sx:100,sy:0,txy:0,theta:25},shear:{sx:0,sy:0,txy:40,theta:45},biaxial:{sx:120,sy:-30,txy:0,theta:40}};
const rosePresets={rectangular:{ea:400,eb:350,ec:100,E:200,nu:0.3},delta:{ea:300,eb:150,ec:0,E:70,nu:0.33}};

function svgText(x,y,content,extra='') {return `<text x="${x}" y="${y}" ${extra}>${content}</text>`;}
function line(x1,y1,x2,y2,color='#334a65',width=1,extra=''){return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}" ${extra}/>`;}
function arrow(x1,y1,x2,y2,color,wide=2.5){return line(x1,y1,x2,y2,color,wide,'marker-end="url(#stress-arrow)"');}
function niceStep(target){let mag=10**Math.floor(Math.log10(Math.max(target,1e-10)));const x=target/mag;return (x<=1?1:x<=2?2:x<=5?5:10)*mag;}
function plotMohr(v){
 const xlo=Math.min(v.s2,0)-Math.max(v.radius*.18,10);
 const xhi=Math.max(v.s1,0)+Math.max(v.radius*.18,10);
 const span=xhi-xlo;
 const scale=Math.min(448/span, 122/Math.max(v.radius,.001));
 const x=stress=>66+(stress-xlo)*scale;
 const y=shear=>173-shear*scale;
 const cx=x(v.average),cy=y(0),R=v.radius*scale;
 let s=`<defs><marker id="stress-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill="context-stroke"/></marker></defs>`;
 const step=niceStep(span/6),tickFrom=Math.ceil(xlo/step)*step;
 for(let t=tickFrom;t<=xhi+1e-7;t+=step){const xp=x(t);s+=line(xp,29,xp,307,'#223249',1,'stroke-dasharray="3 5"');s+=svgText(xp,324,fmt(t,step<1?2:1),'fill="#7188a6" font-size="10" text-anchor="middle"');}
 for(let i=-2;i<=2;i++){const tau=i*(Math.max(v.radius,10)/2);let yp=y(tau);if(yp<24||yp>312)continue;s+=line(53,yp,523,yp,'#203147',1,'stroke-dasharray="3 5"'); if(i!==0)s+=svgText(46,yp+3,fmt(tau,1),'fill="#647e9a" font-size="10" text-anchor="end"');}
 s+=line(53,cy,525,cy,'#6c85a2',1.6,'marker-end="url(#stress-arrow)"')+line(x(0),307,x(0),29,'#536d89',1.4,'marker-end="url(#stress-arrow)"');
 s+=svgText(528,166,'σ (MPa)','fill="#9cb5d1" font-size="12"');
 s+=svgText(Math.max(34,x(0)+7),20,'τ (+up)','fill="#9cb5d1" font-size="11"');
 if(R>0.5){s+=`<circle cx="${cx}" cy="${cy}" r="${R}" stroke="#4bd4de" stroke-width="2.5" fill="#183a53" fill-opacity=".24"/>`;
 const ax=x(v.sx),ay=y(v.txy),bx=x(v.sigmaTheta),by=y(v.tauTheta);
 s+=line(cx,cy,ax,ay,'#57d5e5',2,'stroke-dasharray="5 4"')+line(cx,cy,bx,by,'#ffbd67',2.4);
 const a=Math.atan2(ay-cy,ax-cx),b=Math.atan2(by-cy,bx-cx);
 // Because +tau is plotted upward, physical +theta rotates clockwise on the Mohr plot.
 const samples=25;let path='';for(let i=0;i<=samples;i++){let angle=a+2*v.theta*Math.PI/180*i/samples; // screen plot: moving with increasing screen-angle represents clockwise
 path+=(i===0?'M':' L')+(cx+Math.min(24,R*.35)*Math.cos(angle)).toFixed(2)+' '+(cy+Math.min(24,R*.35)*Math.sin(angle)).toFixed(2);}
 s+=`<path d="${path}" stroke="#ffd39b" stroke-width="1.5" stroke-dasharray="3 3" fill="none"/>`;
 s+=`<circle cx="${ax}" cy="${ay}" r="5.5" fill="#38d6e7" stroke="#0c1627" stroke-width="2"/>`;
 s+=`<circle cx="${bx}" cy="${by}" r="6" fill="#ffbd67" stroke="#0c1627" stroke-width="2"/>`;
 s+=`<circle cx="${x(v.s1)}" cy="${cy}" r="4.2" fill="#b3a0ff"/>`;
 s+=`<circle cx="${x(v.s2)}" cy="${cy}" r="4.2" fill="#b3a0ff"/>`;
 s+=svgText(Math.min(513,ax+9),ay-10,'A','fill="#38d6e7" font-size="13" font-weight="700"');
 s+=svgText(Math.min(513,bx+10),by-10,'Pθ','fill="#ffbd67" font-size="13" font-weight="700"');
 s+=svgText(Math.min(513,x(v.s1)+7),cy+20,'σ₁','fill="#b3a0ff" font-size="12"');
 s+=svgText(Math.max(45,x(v.s2)-20),cy+20,'σ₂','fill="#b3a0ff" font-size="12"');
 }
 s+=`<circle cx="${cx}" cy="${cy}" r="3.5" fill="#aec1d8"/>`;
 s+=svgText(65,342,'C = '+fmt(v.average,2)+' MPa   ·   R = '+fmt(v.radius,2)+' MPa','fill="#8ea5c0" font-size="11"');
 const arcLabel = v.theta === 0 ? '0°' : fmt(Math.abs(2*v.theta),1)+'° '+(v.theta>0?'CW':'CCW');
 s+=svgText(512,36,'2θ = '+arcLabel,'fill="#ffcf9d" font-size="11" text-anchor="end"');
 $('mohr').innerHTML=s;
}
function plotElement(v){
 const theta=wrap(v.theta,-180,180);
 const sx=v.sigmaTheta,sy=v.sigmaPerpendicular,t=v.tauTheta;
 // On the +x' face, positive shear acts toward +y' (up).
 const stressArrow=(x1,y1,x2,y2,color)=>arrow(x1,y1,x2,y2,color,2.7);
 const nx=sx>=0?1:-1,ny=sy>=0?1:-1,nt=t>=0?1:-1;
 let s=`<defs><marker id="stress-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill="context-stroke"/></marker></defs>`;
 s+=line(240,25,240,323,'#213349',1,'stroke-dasharray="4 5"')+line(72,174,403,174,'#213349',1,'stroke-dasharray="4 5"');
 s+=svgText(404,169,'x','fill="#728dab" font-size="12"')+svgText(250,25,'y','fill="#728dab" font-size="12"');
 s+=`<g transform="translate(240 174) rotate(${-theta})">`;
 s+=`<rect x="-68" y="-68" width="136" height="136" rx="5" fill="#142f43" stroke="#60c9d8" stroke-width="2"/>`;
 // Only draw arrows for nonzero stress components: an unloaded face must not look loaded.
 // Normal stress is tensile when positive (arrows outward), compressive otherwise.
 for(const sign of [-1,1]){
  if(Math.abs(sx)>1e-10)s+=stressArrow(sign*(nx>0?83:122),0,sign*(nx>0?122:83),0,'#38d6e7');
  if(Math.abs(sy)>1e-10)s+=stressArrow(0,sign*(ny>0?83:122),0,sign*(ny>0?122:83),'#38d6e7');
 }
 if(Math.abs(t)>1e-10){
  // Shear on +x' face acts along +y' when positive; opposite on -x' face.
  s+=stressArrow(80,nt>0?30:-30,80,nt>0?-30:30,'#ffbd67');
  s+=stressArrow(-80,nt>0?-30:30,-80,nt>0?30:-30,'#ffbd67');
  // Complementary shear on +y' face acts along +x' when positive.
  s+=stressArrow(nt>0?-30:30,-80,nt>0?30:-30,-80,'#ffbd67');
  s+=stressArrow(nt>0?30:-30,80,nt>0?-30:30,80,'#ffbd67');
 }
 s+=`<circle cx="0" cy="0" r="2.5" fill="#dfecfa"/>`;
 s+=line(0,0,105,0,'#c4d6e6',1.1,'stroke-dasharray="3 3"');
 s+=svgText(107,6,'+x′','fill="#d6e7f4" font-size="13"');
 s+=line(0,0,0,-100,'#c4d6e6',1.1,'stroke-dasharray="3 3"');
 s+=svgText(9,-105,'+y′','fill="#d6e7f4" font-size="13"');
 s+=`</g>`;
 s+=svgText(18,322,'θ = '+fmt(v.theta,1)+'°','fill="#f1c488" font-size="13" font-weight="700"');
 s+=svgText(462,322, 'σx′ = '+fmt(sx,1)+' MPa','fill="#38d6e7" font-size="12" text-anchor="end"');
 s+=svgText(462,341,'τx′y′ = '+fmt(t,1)+' MPa','fill="#ffbd67" font-size="12" text-anchor="end"');
 $('element').innerHTML=s;
}
function updateStress(){
 const error=$('stress-error');
 try{
  const r=stressAnalysis(num('sx'),num('sy'),num('txy'),num('theta'));
  error.hidden=true;currentStress=r;
  set('val-s1',r.s1);set('val-s2',r.s2);set('val-tmax',r.tauMax);
  set('val-angle',r.principalAngle);$('val-angle-2').textContent=r.secondaryAngle===null?'Any angle':fmt(r.secondaryAngle,2)+'°';$('val-angle-unit').textContent=r.principalAngle===null?'':'°';set('val-stheta',r.sigmaTheta);set('val-tautheta',r.tauTheta);set('val-perp',r.sigmaPerpendicular);
  $('selected-theta').textContent=fmt(r.theta,1)+'°';
  const slider=$('theta-slider');slider.value=Math.max(-90,Math.min(90,r.theta));
  plotMohr(r);plotElement(r);
 }catch(e){
  error.textContent=e.message;error.hidden=false;currentStress=null;
  for(const id of ['val-s1','val-s2','val-tmax','val-angle','val-angle-2','val-stheta','val-tautheta','val-perp','selected-theta'])$(id).textContent='—';
  $('val-angle-unit').textContent='';
  $('mohr').replaceChildren();$('element').replaceChildren();
 }
}
function drawRosette(r){
 let s=`<defs><marker id="rose-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill="#677e9a"/></marker></defs>`;
 const x=240,y=170;
 s+=line(x-163,y,x+170,y,'#425a73',1.4,'marker-end="url(#rose-arrow)"')+line(x,y+151,x,y-147,'#425a73',1.4,'marker-end="url(#rose-arrow)"');
 s+=svgText(x+175,y+4,'+x','fill="#8c9fb9" font-size="13"')+svgText(x+9,y-147,'+y','fill="#8c9fb9" font-size="13"');
 const angles=r.type==='rectangular'?[0,45,90]:[0,60,120];
 const colors=['#38d6e7','#ffbd67','#b3a0ff'];
 angles.forEach((a,i)=>{
  const rad=a*Math.PI/180;const dx=Math.cos(rad),dy=-Math.sin(rad);
  s+=line(x-100*dx,y-100*dy,x+100*dx,y+100*dy,colors[i],11,'stroke-linecap="round" opacity=".90"');
  s+=`<circle cx="${x}" cy="${y}" r="3" fill="#f1f7fd"/>`;
  const tx=x+119*dx,ty=y+119*dy;
  s+=svgText(tx,ty,`${'ABC'[i]} · ${fmt([r.a,r.b,r.c][i],0)} με`,`fill="${colors[i]}" font-size="12" font-weight="700" text-anchor="${dx<-.3?'end':dx>.3?'start':'middle'}"`);
 });
 if(r.principalAngle!==null){const a=r.principalAngle*Math.PI/180;const dx=Math.cos(a),dy=-Math.sin(a);
  s+=line(x-142*dx,y-142*dy,x+142*dx,y+142*dy,'#5ee1ae',1.8,'stroke-dasharray="7 6"');
  s+=svgText(18,330,'Principal strain direction: '+fmt(r.principalAngle,2)+'°','fill="#5ee1ae" font-size="12"');
 }else s+=svgText(18,330,'Principal strain direction: any angle','fill="#5ee1ae" font-size="12"');
 $('rosette-diagram').innerHTML=s;
 $('r-type').textContent=r.type==='rectangular'?'RECTANGULAR / 0–45–90°':'DELTA / 0–60–120°';
}
function updateRosette(){
 const error=$('rosette-error');
 try{
  const r=rosetteAnalysis(selectedRosette,num('ea'),num('eb'),num('ec'),num('E'),num('nu'));
  error.hidden=true;currentRosette=r;
  for(const [id,key] of [['r-ex','ex'],['r-ey','ey'],['r-gxy','gxy'],['r-angle','principalAngle'],['r-eps1','eps1'],['r-eps2','eps2'],['r-s1','s1'],['r-s2','s2'],['r-sx','sx'],['r-sy','sy'],['r-txy','txy']])set(id,r[key]);
  $('r-angle-2').textContent=r.principalAngle===null?'Any angle':fmt(r.principalAngle+90,2)+'°';$('r-angle-unit').textContent=r.principalAngle===null?'':'°';
  drawRosette(r);
 }catch(e){
  error.textContent=e.message;error.hidden=false;currentRosette=null;
  for(const id of ['r-ex','r-ey','r-gxy','r-angle','r-angle-2','r-eps1','r-eps2','r-s1','r-s2','r-sx','r-sy','r-txy'])$(id).textContent='—';
  $('r-angle-unit').textContent='';$('rosette-diagram').replaceChildren();
 }
}
function loadStressPreset(id){const p=presets[id];for(const k of Object.keys(p))$(k).value=p[k];document.querySelectorAll('[data-stress-preset]').forEach(el=>el.classList.toggle('selected',el.dataset.stressPreset===id));updateStress();}
function setRosetteType(type,reset=true){selectedRosette=type;document.querySelectorAll('[data-rosette]').forEach(el=>el.classList.toggle('selected',el.dataset.rosette===type));if(reset)Object.entries(rosePresets[type]).forEach(([k,v])=>$(k).value=v);updateRosette();}
function activateView(view,updateHash=true){if(!['stress','rosette','validation'].includes(view))view='stress';for(const key of ['stress','rosette','validation']){const active=key===view;$(key+'-view').hidden=!active;document.querySelector(`[data-view="${key}"]`).classList.toggle('active',active);document.querySelector(`[data-view="${key}"]`).setAttribute('aria-selected',String(active));}if(updateHash)history.replaceState(null,'','#'+view);if(view==='validation')renderValidation();}
function renderValidation(){
 const docs={stress:['s1','s2','tauMax','principalAngle','sigmaTheta','tauTheta'],rosette:['ex','ey','gxy','eps1','eps2','principalAngle','s1','s2']};
 const labels={s1:'σ₁ (MPa)',s2:'σ₂ (MPa)',tauMax:'τ max (MPa)',principalAngle:'θₚ (degrees)',sigmaTheta:'σθ (MPa)',tauTheta:'τθ (MPa)',ex:'εx (με)',ey:'εy (με)',gxy:'γxy (με)',eps1:'ε₁ (με)',eps2:'ε₂ (με)'};
 let total=0,pass=0;
 $('validation-cases').innerHTML=CASES.map(c=>{
  const input=c.input;
  const computed=c.category==='stress'?stressAnalysis(input.sx,input.sy,input.txy,input.theta):rosetteAnalysis(input.type,input.a,input.b,input.c,input.E,input.nu);
  const checks=checkResults(c,computed);total+=checks.length;pass+=checks.filter(v=>v.pass).length;
  const inputs=Object.entries(c.input).map(([k,v])=>`${k}: ${v}`).join(' · ');
  return `<div class="panel case-panel"><div class="case-head"><div><div class="case-name">${c.id} / ${c.category.toUpperCase()}</div><h3>${c.name}</h3></div><strong class="${checks.every(v=>v.pass)?'pass':'fail'}">${checks.every(v=>v.pass)?'PASS':'FAIL'}</strong></div><div class="case-input">${inputs}</div><table class="validation-table"><thead><tr><th>Quantity</th><th>Expected</th><th>Computed</th><th>Match</th></tr></thead><tbody>${checks.map(t=>`<tr><td>${labels[t.key]}</td><td>${fmt(t.expected,4)}</td><td>${fmt(t.computed,4)}</td><td class="${t.pass?'pass':'fail'}">${t.pass?'✓':'✕'}</td></tr>`).join('')}</tbody></table></div>`;
 }).join('');
 $('test-score').textContent=pass+' / '+total;
 $('test-status').textContent=pass===total?'All comparisons pass':'Some checks failed';
}
// UI initialization
for(const id of ['sx','sy','txy','theta'])$(id).addEventListener('input',()=>{document.querySelectorAll('[data-stress-preset]').forEach(x=>x.classList.remove('selected'));updateStress();});
$('theta-slider').addEventListener('input',e=>{$('theta').value=e.target.value;updateStress();});
document.querySelectorAll('[data-stress-preset]').forEach(x=>x.addEventListener('click',()=>loadStressPreset(x.dataset.stressPreset)));
for(const id of ['ea','eb','ec','E','nu'])$(id).addEventListener('input',updateRosette);
document.querySelectorAll('[data-rosette]').forEach(x=>x.addEventListener('click',()=>setRosetteType(x.dataset.rosette)));
$('reset-rosette').addEventListener('click',()=>setRosetteType(selectedRosette));
$('send-to-stress').addEventListener('click',()=>{if(!currentRosette)return;const r=currentRosette;['sx','sy','txy'].forEach(k=>$(k).value=r[k].toFixed(9));$('theta').value=r.principalAngle===null?0:r.principalAngle.toFixed(6);activateView('stress');document.querySelectorAll('[data-stress-preset]').forEach(x=>x.classList.remove('selected'));updateStress();window.scrollTo({top:0,behavior:'smooth'});});
document.querySelectorAll('.tab').forEach(x=>x.addEventListener('click',()=>activateView(x.dataset.view)));
window.addEventListener('hashchange',()=>activateView(location.hash.slice(1),false));
updateStress();updateRosette();renderValidation();activateView(location.hash.slice(1)||'stress',false);
