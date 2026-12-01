import {defaults,run} from './engine.mjs';
import {$,text,number,controls,download,plot,legend} from './ui.mjs';
const fields=[
 ['stiffness','Linear stiffness',.6,1.8,.01,''],['damping','Damping',.05,.8,.01,''],
 ['cubic','Cubic stiffness',0,.5,.01,''],['noise','Label noise',0,.24,.001,''],
 ['amplitude','Shifted amplitude',1.2,3.2,.05,''],['seed','Sample seed',0,999,1,'']
];
const colors=['#b34339','#926010','#4840a5'];
let settings={...defaults}, result;
const apply=controls('#settings',fields,settings,(k,v)=>{
 settings[k]=v;text('#status','Settings changed. Train models to apply them.');
});
function draw(){
 const series=[{name:'Ground truth',color:'#26382f',points:result.truthTrace.map(r=>r.x),width:2.3},
  ...result.models.map((m,i)=>({name:m.name,color:colors[i],dash:i===0?[5,4]:[],points:m.trajectory.map(r=>r.x)}))];
 const ticks=[0,25,50,75,100,119].map(i=>[i,number(result.interval*i,1)+' s']);
 const available=series.flatMap(s=>s.points);
 const bound=Math.min(10,Math.max(1,...available.map(x=>Math.abs(x)))*1.08);
 plot('#rollout',series,{ticks,range:[-bound,bound]});legend('#legend',series);
}
const metric=x=>x===null?'Diverged':number(x,3);
function train(){
 try{
  result=run(settings);
  const sparse=result.models[2];
  const formula=sparse.indices.map((index,i)=>{
   const w=sparse.weights[i], term=result.terms[index];
   return (w<0?'− ':i?'+ ':'')+number(Math.abs(w),3)+(term==='1'?'':' '+term);
  }).join(' ');
  text('#equation','a = '+formula);
  const s=result.settings;
  text('#truth','Simulator equation · a = −'+number(s.stiffness)+' x − '+number(s.damping)+' v − '+number(s.cubic)+' x³');
  $('#results').replaceChildren(...result.models.map(m=>{
   const row=document.createElement('tr');
   for(const value of [m.name,metric(m.inError),metric(m.shiftError),metric(m.rolloutError)])
    row.append(Object.assign(document.createElement('td'),{textContent:value}));
   return row;
  }));
  text('#status',result.trainCount+' training samples · '+result.validationCount+' validation samples.');
  draw();
 }catch(error){text('#status',error.message);}
}
$('#run').addEventListener('click',train);
$('#reset').addEventListener('click',()=>{settings={...defaults};apply(settings);train();});
$('#export').addEventListener('click',()=>download('invariant-transfer-rollout.csv',
 result.truthTrace.map((row,i)=>({time:row.t,truth:row.x,clock:result.models[0].trajectory[i]?.x,
   ridge:result.models[1].trajectory[i]?.x,sparse:result.models[2].trajectory[i]?.x}))));
window.addEventListener('resize',draw);
train();
