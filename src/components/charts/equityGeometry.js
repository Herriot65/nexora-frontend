// Every drawn connector is a monotone curve: it passes through each plotted
// observation without overshooting it or inventing a new peak or trough.
export function equityInterpolation() {
  return 'monotoneX';
}

// How many observations a plot of this width can show as a calm, readable curve.
// Roughly one observation per 8 CSS pixels, never fewer than 24.
export function equityPointBudget(plotWidth) {
  return Math.max(24, Math.round((Number(plotWidth) || 0) / 8));
}

// Largest-Triangle-Three-Buckets on one gap-free run of points, by index.
function largestTriangles(segment, budget) {
  if (budget >= segment.length || budget < 3) return segment.map((_, i) => i);
  const picked = [0], every = (segment.length - 2) / (budget - 2);
  let anchor = 0;
  for (let bucket = 0; bucket < budget - 2; bucket++) {
    const nextStart = Math.floor((bucket + 1) * every) + 1, nextEnd = Math.min(segment.length, Math.floor((bucket + 2) * every) + 1);
    let avgX = 0, avgY = 0;
    for (let i = nextStart; i < nextEnd; i++) { avgX += segment[i].x; avgY += segment[i].y; }
    const count = Math.max(1, nextEnd - nextStart);
    avgX /= count; avgY /= count;
    const start = Math.floor(bucket * every) + 1, end = Math.floor((bucket + 1) * every) + 1, a = segment[anchor];
    let best = start, bestArea = -1;
    for (let i = start; i < end; i++) {
      const area = Math.abs((a.x - avgX) * (segment[i].y - a.y) - (a.x - segment[i].x) * (avgY - a.y));
      if (area > bestArea) { bestArea = area; best = i; }
    }
    picked.push(best); anchor = best;
  }
  picked.push(segment.length - 1);
  return picked;
}

// Display-only thinning for dense curves. Every point returned is a recorded
// observation (never an average), the first and last observations and each
// run's highest and lowest observations are always kept, and missing values
// still split the curve. Tooltips and inspection keep reading every trade.
export function equityDisplayPoints(points, budget) {
  const runs = [];
  let run = [];
  for (const point of points) {
    if (point && Number.isFinite(point.x) && Number.isFinite(point.y)) run.push(point);
    else if (run.length) { runs.push(run); run = []; }
  }
  if (run.length) runs.push(run);
  const total = runs.reduce((sum, r) => sum + r.length, 0);
  if (!total || total <= budget) return runs.flatMap((r, i) => i ? [null, ...r] : r);
  return runs.flatMap((r, runIndex) => {
    const share = Math.max(3, Math.round(budget * r.length / total));
    const keep = new Set(largestTriangles(r, share));
    let high = 0, low = 0;
    r.forEach((p, i) => { if (p.y < r[high].y) high = i; if (p.y > r[low].y) low = i; });
    keep.add(high); keep.add(low);
    const chosen = [...keep].sort((a, b) => a - b).map(i => r[i]);
    return runIndex ? [null, ...chosen] : chosen;
  });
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

export function equityPaths(points, baseline, interpolation=equityInterpolation()) {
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
