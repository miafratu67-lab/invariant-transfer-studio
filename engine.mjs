export const defaults={stiffness:1.15,damping:.28,cubic:.18,noise:.045,amplitude:2.35,seed:17};
const dt=.045, samples=120;
const terms=['1','x','v','x²','x³','x·v','v²'];
const stateFeatures=({x,v})=>[1,x,v,x*x,x*x*x,x*v,v*v];
const clockFeatures=({t})=>Array.from({length:6},(_,i)=>(t/(dt*samples))**i);
const meanSquare=values=>values.reduce((sum,x)=>sum+x*x,0)/values.length;
function rng(seed){
  let s=seed>>>0;
  return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return (s+.5)/2**32;};
}
function normal(random){return Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random());}

function roll(initial,acceleration) {
  let {x,v}=initial;
  const trace=[];
  for(let i=0;i<samples;i++) {
    const t=i*dt;
    if(!Number.isFinite(x+v)||Math.abs(x)>50||Math.abs(v)>100)break;
    trace.push({t,x,v});
    const a=acceleration({t,x,v});
    const b=acceleration({t:t+dt/2,x:x+dt*v/2,v:v+dt*a/2});
    const c=acceleration({t:t+dt/2,x:x+dt*(v+dt*a/2)/2,v:v+dt*b/2});
    const d=acceleration({t:t+dt,x:x+dt*(v+dt*b/2),v:v+dt*c});
    x+=dt*(v+2*(v+dt*a/2)+2*(v+dt*b/2)+(v+dt*c))/6;
    v+=dt*(a+2*b+2*c+d)/6;
  }
  return trace;
}

function solve(matrix,vector){
  const n=vector.length;
  const rows=matrix.map((row,i)=>[...row,vector[i]]);
  for(let j=0;j<n;j++){
    let pivot=j;
    for(let i=j+1;i<n;i++)if(Math.abs(rows[i][j])>Math.abs(rows[pivot][j]))pivot=i;
    [rows[j],rows[pivot]]=[rows[pivot],rows[j]];
    const scale=rows[j][j];
    for(let k=j;k<=n;k++)rows[j][k]/=scale;
    for(let i=0;i<n;i++){
      if(i===j)continue;
      const multiplier=rows[i][j];
      for(let k=j;k<=n;k++)rows[i][k]-=multiplier*rows[j][k];
    }
  }
  return rows.map(row=>row[n]);
}

function fit(data, features, indices, regularization){
  const n=indices.length;
  const gram=Array.from({length:n},()=>Array(n).fill(0)), rhs=Array(n).fill(0);
  for(const row of data){
    const all=features(row);
    for(let i=0;i<n;i++){
      rhs[i]+=all[indices[i]]*row.y;
      for(let j=0;j<n;j++)gram[i][j]+=all[indices[i]]*all[indices[j]];
    }
  }
  for(let i=0;i<n;i++)gram[i][i]+=regularization*data.length;
  const weights=solve(gram,rhs);
  return {indices,weights,predict(row){
    const vector=features(row);
    return weights.reduce((sum,w,i)=>sum+w*vector[indices[i]],0);
  }};
}

function error(data,model,key='y'){return Math.sqrt(meanSquare(data.map(row=>model.predict(row)-row[key])));}
function choose(train,validation){
  let best;
  for(let mask=1;mask<2**terms.length;mask++){
    const indices=terms.map((_,i)=>i).filter(i=>mask&(1<<i));
    if(indices.length>4)continue;
    const candidate=fit(train,stateFeatures,indices,1e-8);
    const fitError=error(validation,candidate);
    const score=fitError**2+.00012*indices.length;
    if(!best||score<best.score)best={...candidate,score,validation:fitError};
  }
  return best;
}

export function run(config){
  const s={...defaults,...config};
  const ranges={stiffness:[.6,1.8],damping:[.05,.8],cubic:[0,.5],noise:[0,.24],amplitude:[1.2,3.2],seed:[0,999]};
  for(const [k,[min,max]] of Object.entries(ranges)){
    if(!Number.isFinite(s[k])||s[k]<min||s[k]>max)throw Error('Invalid '+k);
  }
  const truth=({x,v})=>-s.stiffness*x-s.damping*v-s.cubic*x**3;
  const random=rng(s.seed);
  function dataset(count,noise){
    const rows=[];
    for(let j=0;j<count;j++){
      const initial={x:.42+.66*random(),v:(random()-.5)*.29};
      rows.push(...roll(initial,truth).map(r=>{
        const measured=truth(r);
        return {...r,truth:measured,y:measured+noise*normal(random)};
      }));
    }
    return rows;
  }
  const train=dataset(10,s.noise), validation=dataset(4,s.noise), inDomain=dataset(4,0);
  const initial={x:-s.amplitude,v:.64};
  const truthTrace=roll(initial,truth);
  const heldOut=truthTrace.map(r=>({...r,y:truth(r)}));
  const fitted=[
    ['Clock shortcut',fit(train,clockFeatures,[0,1,2,3,4,5],.00001)],
    ['Dense ridge',fit(train,stateFeatures,[0,1,2,3,4,5,6],.0025)],
    ['Sparse law',choose(train,validation)]
  ];
  const models=fitted.map(([name,model])=>{
    const trajectory=roll(initial,model.predict);
    return {name,indices:model.indices,weights:model.weights,inError:error(inDomain,model),
      shiftError:error(heldOut,model),trajectory,
      rolloutError:trajectory.length===truthTrace.length?
        Math.sqrt(meanSquare(trajectory.map((r,i)=>r.x-truthTrace[i].x))):null};
  });
  return {models,truthTrace,terms,trainCount:train.length,validationCount:validation.length,interval:dt,settings:s};
}
