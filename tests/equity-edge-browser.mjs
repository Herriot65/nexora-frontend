import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {computeAnalytics} from '../src/lib/analytics.js';
import {emptyGlobalPerformance} from './global-fixtures.mjs';
import {journal} from './chart-reference-fixtures.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const server=await createServer({cacheDir:'/tmp/equity-edges',define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('false')},server:{host:'127.0.0.1',port:4253,strictPort:true}});await server.listen();
const browser=await chromium.launch({headless:true}),results=[],errors=[];
let trades=[],global;
const parsePoints=d=>[...(d??'').matchAll(/[MLC]([^MLCZ]*)/g)].map(match=>{const values=match[1].match(/[-+]?(?:\d*\.)?\d+(?:e[-+]?\d+)?/gi).map(Number);return{x:values.at(-2),y:values.at(-1)};});
function setup(values){
 trades=values.map((value,i)=>{const date=new Date(Date.UTC(2026,0,2+i*3,10));return{id:i+1,pnl_r:value,pnl_amount:value*100,risk_percent:1,asset:'EURUSD',entry_datetime:date.toISOString(),exit_datetime:new Date(+date+3600000).toISOString()};});
 const a=computeAnalytics(trades),s=a.summary;global=emptyGlobalPerformance();
 Object.assign(global.metrics,{total_trades:trades.length,closed_count:trades.length,open_count:0,r_eligible_count:trades.length,missing_r_count:0,total_r:trades.length?s.totalR:null,average_r:trades.length?s.avgR:null,wins:s.wins,losses:s.losses,break_even:s.breakEven,win_rate:trades.length?s.winRate:null,profit_factor_r:s.profitFactor});
 let sum=0;global.series=trades.map(row=>({date:row.exit_datetime.slice(0,10),cumulative_r:sum+=row.pnl_r}));global.normalized_max_drawdown_r=trades.length?s.maxDrawdown:null;
 return s;
}
try{
 await mkdir('artifacts/equity-edges',{recursive:true});
 for(const theme of ['dark','light']){
 const context=await browser.newContext({viewport:{width:390,height:900},hasTouch:true,colorScheme:theme});
 await context.addInitScript(theme=>{localStorage.setItem('access','edge-test');localStorage.setItem('nexora-theme',theme);localStorage.setItem('nexora_language','en-US');},theme);
 await context.route(url=>url.pathname.startsWith('/api/'),route=>{const p=new URL(route.request().url()).pathname;return route.fulfill({json:p==='/api/auth/me/'?{id:1,email:'edge@example.test',timezone:'UTC'}:p==='/api/journals/'?[journal]:p==='/api/journals/1/'?journal:p==='/api/dashboard/summary/'?global:p.endsWith('/trades/')?{results:trades,count:trades.length,next:null,previous:null}:[]});});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.clock.install({time:new Date('2026-12-31T12:00:00Z')});
 const cases=[['negative',[-1,-2,-.5]],['empty',[]],['single',[-2]],['zero',[0]],['59-points',Array.from({length:59},(_,i)=>i%2?1:-.5)],['60-points',Array.from({length:60},(_,i)=>i%2?1:-.5)],['61-points',Array.from({length:61},(_,i)=>i%2?1:-.5)]];
 for(const [name,values]of cases)for(const scope of ['1','all']){
  const s=setup(values);await page.goto(`http://127.0.0.1:4253/dashboard?journal=${scope}&period=daily`);
  await page.getByRole('heading',{name:'Dashboard',exact:true,level:1}).waitFor();
  if(!values.length){await page.getByText(scope==='all'?'No realized R data':'No data yet',{exact:true}).waitFor();assert.equal(await page.locator('[data-equity-line],.recharts-line-curve').count(),0);}
  else{
   const count=values.length+(scope==='1'?1:0);
   let points;
   if(scope==='all'&&values.length===1){
    const dot=page.locator('.recharts-line-dots circle');await dot.waitFor();
    points=[await dot.evaluate(node=>({x:Number(node.getAttribute('cx')),y:Number(node.getAttribute('cy'))}))];
   }else{
    const line=page.locator(scope==='all'?'.recharts-line-curve':'[data-equity-line]').first();await line.waitFor({state:'attached'});await page.clock.runFor(100);
    assert.equal(await line.evaluate(node=>getComputedStyle(node).strokeWidth),'1.25px');
    // Dense curves are drawn through a subset of recorded points; both endpoints are always kept.
    const d=await line.getAttribute('d'),drawn=parsePoints(d);
    assert.equal((d.match(/C/g)||[]).length,drawn.length-1);assert.ok(drawn.length<=count&&drawn.length>=Math.min(count,24));
    points=Array.from({length:count},(_,i)=>({x:drawn[0].x+(count>1?i/(count-1):0)*(drawn.at(-1).x-drawn[0].x)}));
   }
   assert.equal(points.length,count);
   assert.equal(await page.locator('[data-equity-summary]').count(),0);
   const ticks=await page.locator('[data-equity-tick]').evaluateAll(nodes=>nodes.map(node=>({i:Number(node.dataset.pointIndex),x:Number(node.getAttribute('x')),text:node.textContent})));
   assert.equal(new Set(ticks.map(t=>t.i)).size,ticks.length);
   for(const tick of ticks)assert.ok(Math.abs(tick.x-points[tick.i].x)<.002,`${name}/${scope}: date label shares its point's x`);
   if(scope==='all'&&values.length===1)assert.equal(await page.locator('.recharts-line-dots circle').count(),1);
   if(name==='single'&&scope==='1'){
    assert.equal(ticks.length,2);assert.equal(ticks[0].text,'Start');
    await page.getByRole('group',{name:'Dashboard display unit',exact:true}).getByRole('button',{name:'$',exact:true}).click();
   assert.equal(await page.locator('[data-equity-summary]').count(),0);
   }
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  if(['negative','empty','single'].includes(name))await page.screenshot({path:`artifacts/equity-edges/${name}-${scope}-${theme}-390.png`,fullPage:true});
  results.push({name,scope,theme,records:values.length,totalR:s.totalR,maxDrawdownR:s.maxDrawdown});
 }
 // Inspect true data-point labels/lines on all required widths, with non-monthly dates.
 setup([-1,2,-.5,3]);
 for(const width of [320,768,1440]){
  await page.setViewportSize({width,height:900});await page.goto('http://127.0.0.1:4253/dashboard?journal=1');await page.locator('[data-equity-line]').first().waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.locator('.nx-overview-grid').screenshot({path:`artifacts/equity-edges/mobile-${theme}-${width}.png`});
 }
 await context.close();
 }
 assert.deepEqual(errors,[]);await writeFile('artifacts/equity-edges/results.json',JSON.stringify({results,errors},null,2));console.log('PASS: negative/empty/single/zero, 59/60/61 points, smooth 1.25px edge, no redundant equity summary under money unit, exact point-aligned date labels, single global marker, mobile/tablet/desktop, light/dark.');
}finally{await browser.close();await server.close();}
