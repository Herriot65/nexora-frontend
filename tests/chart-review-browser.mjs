// Fixed synthetic visual audit. Real financial integration remains global-journal-browser.mjs.
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {pathToFileURL} from 'node:url';
import {mkdir,writeFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const port=Number(process.env.REVIEW_PORT||4244);
const phase=process.env.CAPTURE_PHASE||'after',root=`artifacts/checkpoint-4/${phase}`;
const server=await createServer({cacheDir:`/tmp/nexora-chart-review-${phase}`,define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('false')},server:{host:'127.0.0.1',port,strictPort:true}});
await server.listen();
const browser=await chromium.launch({headless:true});
import {journal,rows,global} from './chart-review-fixtures.mjs';
const records=[],errors=[];
try {
 await mkdir(root,{recursive:true});
 for(const theme of ['dark','light']) {
 const context=await browser.newContext({colorScheme:theme,hasTouch:true});
 await context.addInitScript(theme=>{localStorage.setItem('access','visual-fixture');localStorage.setItem('nexora_language','en-US');localStorage.setItem('nexora-theme',theme);},theme);
 await context.route(url=>url.pathname.startsWith('/api/'),route=>{const p=new URL(route.request().url()).pathname;let data=[];
 if(p==='/api/auth/me/')data={id:1,email:'visual@example.test',timezone:'UTC',theme};
 else if(p==='/api/journals/')data=[journal];
 else if(p==='/api/journals/1/')data=journal;
 else if(p==='/api/dashboard/summary/'||p==='/api/analytics/performance/')data=global;
 else if(p.endsWith('/trades/'))data={count:rows.length,results:rows,next:null,previous:null};
 return route.fulfill({json:data});});
 const page=await context.newPage();
 await page.clock.install({time:new Date('2026-12-04T12:00:00Z')});page.on('pageerror',e=>errors.push(e.message));
 for(const width of [320,390,768,1440])for(const scope of ['1','all'])for(const route of (process.env.REVIEW_SECTION?[process.env.REVIEW_SECTION]:['dashboard','analytics'])) {
  if(process.env.REVIEW_SECTION && scope==='all')continue;
  if(route==='distribution'){
   await page.setViewportSize({width,height:900});
   await page.goto(`http://127.0.0.1:${port}/analytics?journal=1`);
   await page.getByRole('button',{name:'All',exact:true}).click();
   await page.getByRole('button',{name:'Distribution',exact:true}).click();
   const card=page.locator('section').filter({has:page.getByText('R per trade',{exact:true})});
   await card.screenshot({path:`${root}/individual-distribution-${theme}-${width}.png`});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   records.push({key:`individual-distribution-${theme}-${width}`,overflow:false,values:await card.getByRole('button').allTextContents()});
   continue;
  }
  await page.setViewportSize({width,height:900});
  if(route==='breakdown'){
   await page.goto(`http://127.0.0.1:${port}/analytics?journal=1&view=breakdown`);
   await page.getByRole('img',{name:/Trend:/}).first().waitFor();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   if(!process.env.REVIEW_METRICS_ONLY)await page.screenshot({path:`${root}/individual-breakdown-${theme}-${width}.png`,fullPage:true});
   records.push({key:`individual-breakdown-${theme}-${width}`,overflow:false,values:await page.locator('[data-testid="breakdown"] [role="img"]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('aria-label')))});
   continue;
  }
  await page.goto(`http://127.0.0.1:${port}/${route}?journal=${scope}`);
  await page.getByRole('heading',{name:route==='dashboard'?'Dashboard':'Analytics',level:1,exact:true}).waitFor();
  await page.getByText(scope==='all'?'Normalized R performance':route==='dashboard'?'Equity curve':'Equity and drawdown',{exact:true}).waitFor();
  if(scope==='1' && route==='analytics')await page.getByRole('button',{name:'All',exact:true}).click();
  await page.evaluate(()=>document.fonts.ready);
  await page.clock.runFor(1800);
  await page.waitForTimeout(100);
  const key=`${scope==='all'?'global':'individual'}-${route}-${theme}-${width}`;
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
  assert.equal(overflow,false,`${key} page overflow`);
  if(!process.env.REVIEW_METRICS_ONLY)await page.screenshot({path:`${root}/${key}.png`,fullPage:true});
  const chart=page.locator('section').filter({has:page.getByText(scope==='all'?'Normalized R performance':route==='dashboard'?'Equity curve':'Equity and drawdown',{exact:true})}).first();
  // ChartCard uses a div rather than section in the global view.
  if(!process.env.REVIEW_METRICS_ONLY && await chart.count())await chart.screenshot({path:`${root}/${key}-curve.png`});
  if(!process.env.REVIEW_METRICS_ONLY && scope==='1'&&route==='analytics'){
    await page.locator('section').filter({has:page.getByText('Monthly net R',{exact:true})}).screenshot({path:`${root}/${key}-monthly.png`});
  }
  records.push({key,overflow,metrics:await page.locator('#main-content').innerText(),values:await page.locator('.analytics-kpi-value, #main-content table, #main-content dl').allTextContents()});
 }
 if(phase==='after' && !process.env.REVIEW_SECTION && !process.env.REVIEW_METRICS_ONLY){
  await page.setViewportSize({width:390,height:900});
  await page.goto(`http://127.0.0.1:${port}/analytics?journal=1`);
  await page.getByRole('button',{name:'All',exact:true}).click();
  const svg=page.locator('svg[aria-label^="Equity and drawdown across"]');
  await svg.scrollIntoViewIfNeeded();
  const box=await svg.boundingBox();
  await page.touchscreen.tap(box.x+box.width*.6,box.y+80);
  await page.getByText(/Trade #.*Equity/).waitFor();
  await svg.focus();await page.keyboard.press('ArrowRight');
  assert.match(await svg.locator('..').innerText(),/Trade #.*Equity/);
  if(!process.env.REVIEW_METRICS_ONLY)await page.screenshot({path:`${root}/touch-inspection-${theme}-390.png`});
 }
 await context.close();
 }
 assert.deepEqual(errors,[]);
 await writeFile(`${root}/${process.env.REVIEW_SECTION ? `${process.env.REVIEW_SECTION}-manifest` : "manifest"}.json`,JSON.stringify({fixture:'126 deterministic mixed trades; same fixture in before and after',records},null,2));
 console.log(`PASS ${records.length} comparable captures; no page overflow or runtime errors (${phase})`);
} finally {await browser.close();await server.close();}
