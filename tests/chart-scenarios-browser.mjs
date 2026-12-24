import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {pathToFileURL} from 'node:url';
import {mkdir,writeFile} from 'node:fs/promises';
import {journal} from './chart-review-fixtures.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const server=await createServer({cacheDir:'/tmp/nexora-chart-scenarios',define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('false')},server:{host:'127.0.0.1',port:4246,strictPort:true}});
await server.listen();const browser=await chromium.launch({headless:true});
let trades=[],pageSize=1000;const requests=[];
const errors=[],results=[];
const tradePage=route=>{const at=Number(new URL(route.request().url()).searchParams.get('page')||1);requests.push(String(at));return{results:trades.slice((at-1)*pageSize,at*pageSize),count:trades.length,next:null,previous:null};};
try {
 await mkdir('artifacts/checkpoint-4/scenarios',{recursive:true});
 for(const theme of ['light','dark']){
 const context=await browser.newContext({viewport:{width:390,height:900},hasTouch:true,colorScheme:theme});
 await context.addInitScript(theme=>{localStorage.setItem('access','chart-scenarios');localStorage.setItem('nexora-theme',theme);localStorage.setItem('nexora_language','en-US');},theme);
 await context.route(url=>url.pathname.startsWith('/api/'),route=>{const p=new URL(route.request().url()).pathname;return route.fulfill({json:p==='/api/auth/me/'?{id:1,email:'chart@example.test',timezone:'UTC'}:p==='/api/journals/'?[journal,{...journal,id:2,name:'Euro journal',currency:'EUR'}]:p==='/api/trades/'?tradePage(route):[]});});
 const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
 for(const [name,values]of [['positive',[1,2,3]],['negative',[-1,-2,-3]],['mixed',[-1,2,-3,4]],['missing',[null,0,-1,2]],['empty',[]],['paginated',[1,-2,3]]]){
  // Two journals in different currencies; the server sends each trade's status in its own journal.
  trades=values.map((value,i)=>{const entry=new Date(Date.UTC(2026,i,1,10)),eur=i===1;return{id:i+1,pnl_r:value,pnl_amount:value===null?null:String(value*100),risk_percent:1,effective_status:value===null?'OPEN':value>0?'WIN':value<0?'LOSS':'BE',entry_datetime:entry.toISOString(),exit_datetime:new Date(+entry+3600000).toISOString(),asset:'EURUSD',side:'BUY',journal:eur?{id:2,name:'Euro journal',currency:'EUR'}:{id:1,name:journal.name,currency:'USD'}};});
  pageSize=name==='paginated'?2:1000;requests.length=0;
  const eligible=values.filter(v=>v!==null),wins=eligible.filter(v=>v>0).length,losses=eligible.filter(v=>v<0).length,total=eligible.reduce((a,b)=>a+b,0);
  await page.goto('http://127.0.0.1:4246/dashboard?journal=all');
  const main=page.locator('#main-content');
  if(!eligible.length)await main.getByText('No data yet',{exact:true}).waitFor();
  else{
   const metric=label=>main.locator('.analytics-card').filter({has:page.locator('p').filter({hasText:new RegExp(`^${label}$`)})}).locator('.analytics-kpi-value').first();
   await metric('Net result').waitFor();
   const signed=value=>`${value>0?'+':value<0?'−':''}${Math.abs(value).toFixed(2)}`;
   await page.waitForFunction(text=>document.querySelector('#main-content').innerText.includes(text),`${signed(total)}R`);
   assert.equal((await metric('Net result').innerText()).trim(),`${signed(total)}R`);
   const status=label=>main.locator('dl > div').filter({has:page.locator('dt').filter({hasText:new RegExp(`^${label}$`)})}).locator('dd').innerText();
   assert.deepEqual([await status('Open positions'),await status('Winning trades'),await status('Losing trades'),await status('Break-even trades')].map(Number),[values.length-eligible.length,wins,losses,eligible.length-wins-losses],'A missing R is open, never a zero result');
   // Money is listed per currency and never added together.
   const sum=eur=>trades.filter(row=>row.pnl_r!==null&&(row.journal.currency==='EUR')===eur).reduce((n,row)=>n+row.pnl_r*100,0);
   const note=await main.locator('[data-combined-note]').innerText();
   for(const [currency,value]of [['USD',sum(false)],['EUR',sum(true)]])assert.ok(note.includes(`${currency} ${value>=0?'+':'−'}${Math.abs(value).toFixed(2)}`),`${currency} total in: ${note}`);
   assert.deepEqual(await main.getByRole('group',{name:'Dashboard display unit',exact:true}).getByRole('button').allInnerTexts(),['R'],'Mixed currencies offer neither money nor percentages');
   if(name==='paginated')assert.deepEqual([...new Set(requests)].sort(),['1','2'],'Every page of trades is loaded');
   const line=main.locator('[data-equity-line]').first();await line.scrollIntoViewIfNeeded();
   const paint=await line.evaluate(node=>({width:getComputedStyle(node).strokeWidth}));
   assert.equal(paint.width,'1px','Stylesheet must not override the shared edge weight');
   // The outline is deliberately transparent; the fills carry the sign.
   const fills=await main.locator('[data-equity-area]').evaluateAll(nodes=>nodes.map(node=>getComputedStyle(node).fill));
   assert.match(fills[0],/-gain/);assert.match(fills[1],/-loss/,'Stylesheet must not override the gain and loss fills');
   const chart=main.getByRole('img',{name:/^Equity curve across/});const b=await chart.boundingBox();await page.touchscreen.tap(b.x+b.width*.6,b.y+b.height*.5);
   await page.getByText(/Trade #.*Equity/).waitFor();
   await chart.screenshot({path:`artifacts/checkpoint-4/scenarios/${name}-${theme}-390-curve.png`});
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0);});
  await page.waitForTimeout(100);
  await page.screenshot({path:`artifacts/checkpoint-4/scenarios/${name}-${theme}-390.png`,fullPage:true});
  results.push({name,theme,total:eligible.length?total:null,eligible:eligible.length,missing:values.length-eligible.length});
 }
 await context.close();
 }
 assert.deepEqual(errors,[]);await writeFile('artifacts/checkpoint-4/scenarios/results.json',JSON.stringify({results,errors},null,2));
 console.log('PASS: positive/negative/mixed/missing/empty/paginated, open versus zero, separate currencies, no combined money or %, touch inspection, light/dark mobile.');
}finally{await browser.close();await server.close();}
