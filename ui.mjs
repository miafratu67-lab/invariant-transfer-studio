export const $=selector=>document.querySelector(selector);
export const text=(selector,value)=>{$(selector).textContent=value;};
export const number=(value,digits=2)=>value.toFixed(digits);
export const percent=value=>number(value*100,1)+'%';
export function controls(container,fields,values,onChange) {
  const elements=new Map();
  for(const [key,label,min,max,step,unit] of fields){
    const row=Object.assign(document.createElement('div'),{className:'range'});
    const caption=Object.assign(document.createElement('label'),{htmlFor:key,textContent:label});
    const val=document.createElement('output');
    const input=Object.assign(document.createElement('input'),{id:key,type:'range',min,max,step});
    caption.append(val); row.append(caption,input); $(container).append(row);
    elements.set(key,{input,val,unit});
    input.addEventListener('input',()=>{
      val.value=input.value+unit;onChange(key,input.valueAsNumber);
    });
  }
  function apply(snapshot){
    for(const [key,{input,val,unit}] of elements){
      input.value=snapshot[key];val.value=input.value+unit;
    }
  }
  apply(values);
  return apply;
}
export function download(name,rows){
  const columns=Object.keys(rows[0]);
  const csv=[columns.join(','),...rows.map(row=>columns.map(k=>row[k]??'').join(','))].join('\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
  Object.assign(document.createElement('a'),{href:url,download:name}).click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function plot(selector, series, options={}){
  const {yLabel=v=>String(+v.toFixed(2)),ticks, range, marker, bands=[]}=options;
  const canvas=$(selector);
  const width=canvas.clientWidth, height=canvas.clientHeight;
  if(width<50||height<55)return;
  const pixel=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.round(width*pixel);canvas.height=Math.round(height*pixel);
  const ctx=canvas.getContext('2d');
  ctx.scale(pixel,pixel);
  const left=53,right=width-13,top=16,bottom=height-29;
  const n=Math.max(2,...series.map(line=>line.points.length));
  const values=series.flatMap(line=>line.points.filter(Number.isFinite));
  const low=range?.[0]??Math.min(...values);
  const high=range?.[1]??Math.max(...values,low+.0001);
  const X=i=>left+i/(n-1)*(right-left),Y=v=>bottom-(v-low)/(high-low)*(bottom-top);
  const color=getComputedStyle(canvas);
  function line(points,stroke,w=1){
    ctx.beginPath();ctx.strokeStyle=stroke;ctx.lineWidth=w;
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
  }
  ctx.font='11px ui-monospace,monospace';
  for(const {start,end,color:c} of bands){ctx.fillStyle=c;ctx.fillRect(X(start),top,X(end)-X(start),bottom-top);}
  ctx.fillStyle=color.getPropertyValue('--muted');
  for(let i=0;i<5;i++){
    const v=low+i*(high-low)/4;
    line([[left,Y(v)],[right,Y(v)]],color.getPropertyValue('--line'));
    ctx.fillText(yLabel(v),4,Y(v)+4);
  }
  for(const [i,label] of ticks??[]){
    const size=ctx.measureText(label).width;
    ctx.fillText(label,Math.max(3,Math.min(width-size-3,X(i)-size/2)),height-10);
  }
  ctx.save();ctx.beginPath();ctx.rect(left,top,right-left,bottom-top+1);ctx.clip();
  if(marker!==undefined)line([[X(marker),top],[X(marker),bottom]],color.getPropertyValue('--muted'));
  for(const s of series){
    ctx.setLineDash(s.dash??[]);
    line(s.points.map((v,i)=>[X(i),Y(v)]),s.color,s.width??2);
  }
  ctx.restore();
}
export function legend(selector,series){
  const root=$(selector);
  root.replaceChildren(...series.map(({name,color})=>{
    const node=Object.assign(document.createElement('span'),{textContent:name});
    node.style.setProperty('--swatch',color);return node;
  }));
}
