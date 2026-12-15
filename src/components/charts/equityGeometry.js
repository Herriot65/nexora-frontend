// Preserve every observed value. Sparse paths flow through points with monotone
// tangents; dense paths retain the requested linear segments above 60 points.
export function equityInterpolation(pointCount) {
  return pointCount>60?'linear':'monotoneX';
}

export function equityTickIndices(pointCount, limit) {
  const count=Math.min(Math.max(0,pointCount),Math.max(1,limit));
  if(!count)return [];
  if(count===1)return [0];
  return [...new Set(Array.from({length:count},(_,i)=>Math.round(i*(pointCount-1)/(count-1))))];
}

// Steffen monotone tangents: smooth through observations without flattening every
// intermediate point or introducing extrema. Equivalent to Recharts monotoneX.
function monotoneLine(points) {
  const slope=(a,b)=>(b.y-a.y)/(b.x-a.x);
  const tangents=points.map((point,i)=>{
    if(i===0||i===points.length-1)return 0;
    const previous=points[i-1],next=points[i+1];
    const h0=point.x-previous.x,h1=next.x-point.x;
    const a=slope(previous,point),b=slope(point,next),p=(a*h1+b*h0)/(h0+h1);
    return (Math.sign(a)+Math.sign(b))*Math.min(Math.abs(a),Math.abs(b),.5*Math.abs(p))||0;
  });
  if(points.length===2){
    tangents[0]=tangents[1]=slope(points[0],points[1]);
  }else if(points.length>2){
    tangents[0]=(3*slope(points[0],points[1])-tangents[1])/2;
    tangents[points.length-1]=(3*slope(points.at(-2),points.at(-1))-tangents.at(-2))/2;
  }
  return points.slice(1).reduce((path,point,i)=>{
    const previous=points[i],dx=(point.x-previous.x)/3;
    return `${path}C${previous.x+dx} ${previous.y+dx*tangents[i]} ${point.x-dx} ${point.y-dx*tangents[i+1]} ${point.x} ${point.y}`;
  },`M${points[0].x} ${points[0].y}`);
}

export function equityPaths(points, baseline, interpolation=equityInterpolation(points.filter(point=>point&&Number.isFinite(point.x)&&Number.isFinite(point.y)).length)) {
  const segments=[];
  let segment=[];
  for(const point of points){
    if(point && Number.isFinite(point.x) && Number.isFinite(point.y))segment.push(point);
    else if(segment.length){segments.push(segment);segment=[];}
  }
  if(segment.length)segments.push(segment);
  const paths=segments.map(segment=>{
    const first=segment[0],last=segment.at(-1);
    const line=interpolation==='monotoneX'?monotoneLine(segment):segment.slice(1).reduce((path,point,index)=>{
      const previous=segment[index],mid=(previous.x+point.x)/2;
      return interpolation==='linear'?`${path}L${point.x} ${point.y}`:`${path}C${mid} ${previous.y} ${mid} ${point.y} ${point.x} ${point.y}`;
    },`M${first.x} ${first.y}`);
    return {line,area:`${line}L${last.x} ${baseline}L${first.x} ${baseline}Z`};
  });
  return {line:paths.map(path=>path.line).join(''),area:paths.map(path=>path.area).join('')};
}

// User-space paint starts at the same relative height as y=139 in the 57..389 reference plot.
export function equityGradientStart(top, baseline) {
  return top+(baseline-top)*82/332;
}

export function roundedEquityPaths(points, baseline) {
  return equityPaths(points,baseline,'bumpX');
}
