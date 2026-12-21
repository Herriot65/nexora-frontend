import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getPath} from 'recharts/lib/shape/Curve.js';
import {roundedEquityPaths,equityGradientStart} from '../src/components/charts/equityGeometry.js';

const numbers=path=>path.match(/[-+]?(?:\d*\.)?\d+(?:e[-+]?\d+)?/gi).map(Number);
const cubic=(a,b,c,d,t)=>(1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d;

test('matches the supplied midpoint construction and preserves every endpoint',()=>{
 const input=[{x:10,y:20},{x:30,y:5},{x:55,y:40}],copy=structuredClone(input);
 const paths=roundedEquityPaths(input,50);
 assert.equal(paths.line,'M10 20C20 20 20 5 30 5C42.5 5 42.5 40 55 40');
 assert.equal(paths.area,paths.line+'L55 50L10 50Z');assert.deepEqual(input,copy);
});

test('Recharts bumpX is the same connector used by individual-journal SVG charts',()=>{
 const input=[{x:1.25,y:30.25},{x:22.5,y:-19.75},{x:49.25,y:15.5},{x:66,y:15.5}];
 const ours=numbers(roundedEquityPaths(input,0).line),recharts=numbers(getPath({type:'bumpX',points:input}));
 assert.equal(ours.length,recharts.length);ours.forEach((n,i)=>assert.ok(Math.abs(n-recharts[i])<=.001));
});

test('rising, falling, flat and sign-crossing segments never overshoot or reverse',()=>{
 for(const [a,b]of [[0,40],[40,0],[-10,35],[35,-10],[0,0],[10,10],[-20,-5]]){
  let previous=a;
  for(let i=0;i<=1000;i++){
   const value=cubic(a,a,b,b,i/1000);
   assert.ok(value>=Math.min(a,b)-1e-10&&value<=Math.max(a,b)+1e-10);
   assert.ok((b>=a?value-previous:previous-value)>=-1e-10);previous=value;
  }
  assert.equal(cubic(a,a,b,b,0),a);assert.equal(cubic(a,a,b,b,1),b);
 }
});

test('missing observations split the fill, while real zero is preserved',()=>{
 const paths=roundedEquityPaths([{x:0,y:2},{x:1,y:0},null,{x:3,y:-1},{x:4,y:5}],10);
 assert.equal((paths.line.match(/M/g)||[]).length,2);assert.equal((paths.area.match(/Z/g)||[]).length,2);
 assert.match(paths.line,/C0.5 2 0.5 0 1 0M3 -1/);
 assert.deepEqual(roundedEquityPaths([],10),{line:'',area:''});
 assert.equal(roundedEquityPaths([null,{x:1,y:NaN}],0).line,'');
});

test('user-space gradient reproduces reference y=139 within the 57..389 frame',()=>{
 assert.equal(equityGradientStart(57,389),139);
 for(const baseline of [57,100,389])assert.ok(equityGradientStart(10,baseline)>=10&&equityGradientStart(10,baseline)<=baseline);
});

test('every density uses the monotone connector through each plotted point',async()=>{
 const {equityPaths,equityInterpolation}=await import('../src/components/charts/equityGeometry.js');
 for(const size of [2,59,60,61,96,240]){
  const data=Array.from({length:size},(_,i)=>({x:i,y:i%3-1}));
  assert.equal(equityInterpolation(size),'monotoneX');
  assert.equal((equityPaths(data,10).line.match(/C/g)||[]).length,size-1);
 }
});

test('display thinning keeps only recorded points, endpoints and extremes, and leaves sparse data alone',async()=>{
 const {equityDisplayPoints,equityPointBudget}=await import('../src/components/charts/equityGeometry.js');
 assert.equal(equityPointBudget(0),24);assert.equal(equityPointBudget(277),35);assert.equal(equityPointBudget(836),105);
 const sparse=Array.from({length:30},(_,i)=>({x:i,y:Math.sin(i)}));
 assert.deepEqual(equityDisplayPoints(sparse,35),sparse);
 let value=0;const dense=Array.from({length:240},(_,i)=>({x:i*1.2,y:(value+=i%7===3?-9:i%2?2:-1)}));
 const copy=structuredClone(dense),shown=equityDisplayPoints(dense,35);
 assert.deepEqual(dense,copy,'input is not mutated');
 assert.ok(shown.length<=40&&shown.length>=30);
 assert.equal(shown[0],dense[0]);assert.equal(shown.at(-1),dense.at(-1));
 assert.ok(shown.every(point=>dense.includes(point)),'no averaged or invented points');
 assert.ok(shown.every((point,i)=>!i||point.x>shown[i-1].x),'order is preserved');
 const ys=dense.map(p=>p.y);
 assert.ok(shown.some(p=>p.y===Math.min(...ys)));assert.ok(shown.some(p=>p.y===Math.max(...ys)));
});

test('display thinning keeps missing values as gaps',async()=>{
 const {equityDisplayPoints,equityPaths}=await import('../src/components/charts/equityGeometry.js');
 const points=[...Array.from({length:100},(_,i)=>({x:i,y:i%5})),null,...Array.from({length:100},(_,i)=>({x:101+i,y:-(i%4)}))];
 const shown=equityDisplayPoints(points,30);
 assert.equal(shown.filter(p=>p===null).length,1);
 assert.equal((equityPaths(shown,0).area.match(/Z/g)||[]).length,2);
 assert.deepEqual(equityDisplayPoints([],30),[]);assert.deepEqual(equityDisplayPoints([null,{x:1,y:NaN}],30),[]);
});

test('date tick indices are unique observed positions, including empty and single-point data',async()=>{
 const {equityTickIndices}=await import('../src/components/charts/equityGeometry.js');
 assert.deepEqual(equityTickIndices(0,6),[]);assert.deepEqual(equityTickIndices(1,6),[0]);assert.deepEqual(equityTickIndices(2,6),[0,1]);
 for(const n of [3,60,61,100]){
  const indices=equityTickIndices(n,6);
  assert.equal(indices[0],0);assert.equal(indices.at(-1),n-1);assert.equal(new Set(indices).size,indices.length);
  assert.ok(indices.every(i=>Number.isInteger(i)&&i>=0&&i<n));
 }
});


test('monotone connectors match Recharts and keep each segment bounded without repeated flat tangents',async()=>{
 const {equityPaths}=await import('../src/components/charts/equityGeometry.js');
 for(const values of [[0,1,2,3],[3,2,1,0],[0,4,3,-2,-2,1],[0,0,0,0],[-4,-1,2,5]]){
  const points=values.map((y,i)=>({x:i*13.5,y}));
  const path=equityPaths(points,0).line;
  const ours=numbers(path),reference=numbers(getPath({type:'monotoneX',points}));
  assert.equal(ours.length,reference.length);ours.forEach((value,i)=>assert.ok(Math.abs(value-reference[i])<=.001));
  for(const [i,match]of [...path.matchAll(/C([^C]*)/g)].entries()){
   const coordinates=numbers(match[1]);
   for(let step=0;step<=100;step++){
    const y=cubic(points[i].y,coordinates[1],coordinates[3],coordinates[5],step/100);
    assert.ok(y>=Math.min(values[i],values[i+1])-1e-9&&y<=Math.max(values[i],values[i+1])+1e-9);
   }
  }
 }
 const gaps=equityPaths([{x:0,y:0},{x:1,y:1},null,{x:3,y:-1},{x:4,y:0}],0);
 assert.equal((gaps.line.match(/M/g)||[]).length,2);assert.equal((gaps.area.match(/Z/g)||[]).length,2);
 assert.equal(equityPaths([null],0).line,'');assert.equal(equityPaths([{x:0,y:0}],0).line,'M0 0');
 const straight=equityPaths([{x:0,y:0},{x:1,y:1},{x:2,y:2}],0).line;
 assert.match(straight,/C0.3333333333333333 0.3333333333333333/,'Constant slope stays straight rather than easing flat at every observation');
});
