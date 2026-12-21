import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {pathToFileURL} from 'node:url';
import {mkdir,writeFile} from 'node:fs/promises';
import {global as base,journal} from './chart-review-fixtures.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const server=await createServer({cacheDir:'/tmp/nexora-chart-scenarios',define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('false')},server:{host:'127.0.0.1',port:4246,strictPort:true}});
await server.listen();const browser=await chromium.launch({headless:true});
let payload;
const errors=[],results=[];
try {
 await mkdir('artifacts/checkpoint-4/scenarios',{recursive:true});
 for(const theme of ['light','dark']){
 const context=await browser.newContext({viewport:{width:390,height:900},hasTouch:true,colorScheme:theme});
 await context.addInitScript(theme=>{localStorage.setItem('access','chart-scenarios');localStorage.setItem('nexora-theme',theme);localStorage.setItem('nexora_language','en-US');},theme);
 await context.route(url=>url.pathname.startsWith('/api/'),route=>{const p=new URL(route.request().url()).pathname;return route.fulfill({json:p==='/api/auth/me/'?{id:1,email:'chart@example.test',timezone:'UTC'}:p==='/api/journals/'?[journal]:p==='/api/dashboard/summary/'||p==='/api/analytics/performance/'?payload:[]});});
 const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
 for(const [name,values]of [['positive',[1,2,3]],['negative',[-1,-2,-3]],['mixed',[-1,2,-3,4]],['missing',[null,0,-1,2]],['empty',[]],['truncated',[1,-2,3]]]){
  payload=structuredClone(base);
  const eligible=values.filter(v=>v!==null),wins=eligible.filter(v=>v>0).length,losses=eligible.filter(v=>v<0).length,total=eligible.reduce((a,b)=>a+b,0);
  payload.metrics={total_trades:values.length,closed_count:values.length,open_count:0,r_eligible_count:eligible.length,missing_r_count:values.length-eligible.length,wins,losses,break_even:eligible.length-wins-losses,total_r:eligible.length?total:null,average_r:eligible.length?total/eligible.length:null,win_rate:eligible.length?wins/eligible.length*100:null,profit_factor_r:losses?eligible.filter(v=>v>0).reduce((a,b)=>a+b,0)/-eligible.filter(v=>v<0).reduce((a,b)=>a+b,0):null};
  let sum=0,peak=0,dd=0;payload.series=eligible.map((v,i)=>{sum+=v;peak=Math.max(peak,sum);dd=Math.min(dd,sum-peak);return{date:`2026-0${i+1}-01`,cumulative_r:sum};});payload.normalized_max_drawdown_r=eligible.length?dd:null;
  payload.currencies=[{currency:'USD',pnl:eligible.length?String(total*100):null,eligible_count:eligible.length,missing_count:values.length-eligible.length},{currency:'EUR',pnl:null,eligible_count:0,missing_count:1}];
  for(const key of ['by_journal','by_asset','monthly','yearly','by_day','by_hour'])payload[key]={rows:[],truncated:false};
  payload.series_truncated=name==='truncated';if(payload.series_truncated)payload.series=payload.series.slice(0,2);
  // All-journal Analytics now shows the full per-trade board; the normalized summary lives on the dashboard.
  await page.goto('http://127.0.0.1:4246/dashboard?journal=all');
  await page.getByText(eligible.length?'Normalized R performance':'No realized R data',{exact:true}).waitFor();
  const metric=label=>page.locator('.analytics-card').filter({has:page.locator('p').filter({hasText:new RegExp(`^${label}$`)})}).locator('.analytics-kpi-value');
  assert.equal((await metric('Total realized R').innerText()).trim(),eligible.length?`${total>0?'+':total<0?'−':''}${Math.abs(total).toFixed(2)}R`:'—');
  if(name==='truncated')await page.getByText('Series truncated; use a narrower date range.',{exact:true}).waitFor();
  if(name==='missing')assert.match(await page.locator('#main-content').innerText(),/1 Closed trades missing R/);
  assert.match(await page.locator('#main-content').innerText(),/EUR: —/);
  if(eligible.length){
   const plot=page.locator('.nx-performance-plot');await plot.scrollIntoViewIfNeeded();
   assert.equal(await plot.locator('.recharts-line-dots circle').count(),0);
   const paint=await plot.locator('.recharts-line-curve').evaluate(node=>({stroke:getComputedStyle(node).stroke,width:getComputedStyle(node).strokeWidth,declared:node.getAttribute('stroke')}));
   assert.equal(paint.width,'1px','Stylesheet must not override the shared edge weight');
   assert.ok(paint.stroke.includes('url('),'Stylesheet must not override the signed gradient');
   const b=await plot.boundingBox();await page.touchscreen.tap(b.x+b.width*.6,b.y+b.height*.5);
   await page.locator('.recharts-tooltip-wrapper').filter({hasText:/R/}).waitFor();
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  const curve=page.locator(".nx-performance-plot");
  if(await curve.count())await curve.screenshot({path:`artifacts/checkpoint-4/scenarios/${name}-${theme}-390-curve.png`});
  await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0);});
  await page.waitForTimeout(100);
  await page.screenshot({path:`artifacts/checkpoint-4/scenarios/${name}-${theme}-390.png`,fullPage:true});
  await page.getByRole('button',{name:'%',exact:true}).click();await page.getByText('Global percentage returns are unavailable: a valid capital and cash-flow methodology is required.',{exact:true}).waitFor();
  assert.equal(await page.locator('.nx-performance-plot').count(),0);
  results.push({name,theme,total:payload.metrics.total_r,eligible:eligible.length,missing:values.length-eligible.length});
 }
 await context.close();
 }
 assert.deepEqual(errors,[]);await writeFile('artifacts/checkpoint-4/scenarios/results.json',JSON.stringify({results,errors},null,2));
 console.log('PASS: positive/negative/mixed/missing/empty/truncated, null versus zero, separate currencies, unavailable global %, touch tooltips, no permanent dots, light/dark mobile.');
}finally{await browser.close();await server.close();}
