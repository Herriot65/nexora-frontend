// Actual app with fixed source trades. Financial integration is tested separately with Django.
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {journal,rows,performance} from './chart-reference-fixtures.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const root='artifacts/equity-soft',port=4251;
const server=await createServer({cacheDir:'/tmp/nexora-equity-detail',define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('false')},server:{host:'127.0.0.1',port,strictPort:true}});await server.listen();
const browser=await chromium.launch({headless:true}),records=[],errors=[];
try{
 await mkdir(root,{recursive:true});
 for(const theme of ['dark','light']){
  const context=await browser.newContext({colorScheme:theme,hasTouch:true});
  await context.addInitScript(theme=>{localStorage.setItem('access','equity-test');if(!localStorage.getItem('nexora_language'))localStorage.setItem('nexora_language','en-US');localStorage.setItem('nexora-theme',theme);},theme);
  await context.route(url=>url.pathname.startsWith('/api/'),route=>{const path=new URL(route.request().url()).pathname;return route.fulfill({json:path==='/api/auth/me/'?{id:1,email:'reference@example.test',timezone:'UTC'}:path==='/api/journals/'?[journal]:path==='/api/journals/1/'?journal:path==='/api/dashboard/summary/'||path==='/api/analytics/performance/'?performance:path.endsWith('/trades/')?{results:rows,count:96,next:null,previous:null}:[]});});
  const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));await page.clock.install({time:new Date('2026-12-31T12:00:00Z')});
  for(const width of [320,390,768,1440])for(const scope of ['1','all'])for(const route of ['dashboard','analytics']){
   await page.setViewportSize({width,height:900});await page.goto(`http://127.0.0.1:${port}/${route}?journal=${scope}`);
   // All-journal Analytics renders the same equity board as one journal; only the dashboard keeps the normalized summary.
   const board=scope==='1'||route==='analytics';
   const title=!board?'Normalized R performance':route==='dashboard'?'Equity curve':'Equity and drawdown';
   await page.getByText(title,{exact:true}).waitFor();await page.clock.runFor(1300);await page.evaluate(()=>document.fonts.ready);
   assert.equal(await page.getByRole('heading',{name:'Monthly performance',exact:true}).count(),0);
   assert.equal(await page.locator('.nx-monthly-performance').count(),0);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   const curve=board?page.locator('section').filter({has:page.getByRole('heading',{name:title,exact:true})}):page.locator('[data-slot="card"]').filter({has:page.getByText(title,{exact:true})});
   const paint=await curve.locator(board?'[data-equity-line]':'.recharts-line-curve').first().evaluate(node=>({width:getComputedStyle(node).strokeWidth,opacity:getComputedStyle(node).strokeOpacity}));
   assert.equal(paint.width,'1px');
   if(!board)assert.equal(await curve.locator('.recharts-area-area').evaluate(node=>getComputedStyle(node).fillOpacity),'1');
   const line=await curve.locator(board?'[data-equity-line]':'.recharts-line-curve').first().getAttribute('d');
   assert.match(line,/C/);assert.doesNotMatch(line,/L/,'Every density uses the smooth monotone connector');
   assert.equal(await page.locator('[data-equity-summary]').count(),0);
   if(board){
    const gradient=curve.locator('linearGradient[id$="-gain"]');
    assert.equal(await gradient.getAttribute('gradientUnits'),'userSpaceOnUse');
    const color=await gradient.locator('stop').first().evaluate(node=>getComputedStyle(node).stopColor);
    assert.equal(color,theme==='dark'?'rgb(42, 88, 61)':'rgb(152, 198, 167)');
    assert.equal(await curve.locator('svg > g > line[stroke-dasharray]').count(),route==='dashboard'?0:3); // drawdown retains its own diagnostic grid
    if(width===1440){
     const container=page.locator(route==='dashboard'?'.nx-overview-grid':'.analytics-featured-insights');
     const left=await curve.boundingBox();
     const right=route==='dashboard'?await container.locator('section').filter({has:page.getByRole('heading',{name:'Trade status',exact:true})}).boundingBox():await container.locator('.analytics-outcomes-grid').boundingBox();
     assert.ok(right.x>=left.x+left.width,'Original neighboring panel is restored beside equity');
     await container.screenshot({path:`${root}/${route}-${theme}-1440-layout.png`});
    }
   }
   const key=`${scope==='all'?'global':'individual'}-${route}-${theme}-${width}`;
   await curve.screenshot({path:`${root}/${key}-equity.png`});await page.evaluate(()=>window.scrollTo(0,0));
   if(scope==='1'&&route==='dashboard'&&[390,1440].includes(width))await page.screenshot({path:`${root}/${key}.png`,fullPage:true});
   records.push({key,values:await page.locator('.analytics-kpi-value,#main-content table,#main-content dl').allTextContents()});
  }
  await page.goto(`http://127.0.0.1:${port}/analytics?journal=1`);
  const svg=page.locator('svg[aria-label^="Equity and drawdown across"]');await svg.scrollIntoViewIfNeeded();const box=await svg.boundingBox();
  await page.touchscreen.tap(box.x+box.width*.6,box.y+70);await page.getByText(/Trade #.*Equity/).waitFor();await svg.focus();await page.keyboard.press('ArrowRight');await page.getByText(/Trade #.*Equity/).waitFor();
  await context.close();
 }
 assert.deepEqual(errors,[]);await writeFile(`${root}/manifest.json`,JSON.stringify({records,errors},null,2));console.log('PASS: 32 equity scope/page/theme/width views; no added monthly chart; original Dashboard/Analytics neighbors restored; smooth endpoint-preserving connectors/user-space reference gradient; touch/keyboard; no overflow/runtime errors.');
}finally{await browser.close();await server.close();}
