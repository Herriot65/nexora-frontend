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

test('density switches only above 60 plotted observations, without dropping endpoints',async()=>{
 const {equityPaths,equityInterpolation}=await import('../src/components/charts/equityGeometry.js');
 for(const size of [1,2,59,60,61,96]){
  const data=Array.from({length:size},(_,i)=>({x:i,y:i%3-1}));
  const path=equityPaths(data,10).line;
  assert.equal(equityInterpolation(size),size>60?'linear':'monotoneX');
  assert.equal((path.match(size>60?/L/g:/C/g)||[]).length,size-1);
 }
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
