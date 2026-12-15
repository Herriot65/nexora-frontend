import assert from 'node:assert/strict';
import {emptyGlobalPerformance} from './global-fixtures.mjs';
import {createServer} from 'vite';
import {pathToFileURL} from 'node:url';
import {mkdir} from 'node:fs/promises';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/workspace/.tradetrack/playwright.mjs').href);
const server=await createServer({server:{host:'127.0.0.1',port:4218,strictPort:true}});
await server.listen();
let browser;
try {
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext();
 let journal={id:1,name:'Research',journal_type:'trading',currency:'USD',starting_capital:'0.00',break_even_method:'ratio',break_even_value:'0.00'};
 const writes=[];
 await context.addInitScript(()=>{
  localStorage.setItem('access','synthetic-test');
  if (!localStorage.getItem('journal_meta_1')) localStorage.setItem('journal_meta_1',JSON.stringify({journalType:'backtest',currency:'EUR',startingCapital:12000}));
 });
 await context.route(url=>url.pathname.startsWith('/api/'),async route=>{
  const p=new URL(route.request().url()).pathname;
  if(p==='/api/dashboard/summary/'||p==='/api/analytics/performance/')return route.fulfill({json:emptyGlobalPerformance()});
  if(p==='/api/auth/me/')return route.fulfill({json:{id:1,email:'test@example.test',theme:'dark'}});
  if(p==='/api/journals/')return route.fulfill({json:[journal]});
  if(p==='/api/journals/1/' && route.request().method()==='PATCH'){
   writes.push(route.request().postDataJSON());journal={...journal,...writes.at(-1)};
   return route.fulfill({json:journal});
  }
  return route.fulfill({json:[]});
 });
 const page=await context.newPage();
 page.on("pageerror",error=>console.error("Page error:",error.message));
 await page.goto('http://127.0.0.1:4218/dashboard');
 await page.getByText('Review saved journal configuration',{exact:false}).waitFor();
 assert.equal(writes.length,0,'Loading never changes server capital');
 assert.deepEqual(await page.getByRole('navigation',{name:'Main sections',exact:true}).getByRole('link').allTextContents(),['Dashboard','Trades','Analytics','AI Coach']);
 assert.equal(await page.locator('#app-navigation').getByRole('link',{name:'Settings',exact:true}).count(),0);
 await mkdir('artifacts/phase-a',{recursive:true});

 await page.locator('summary').click();
 for(const width of [1440,768,390]) {
  await page.setViewportSize({width,height:1000});
  await page.waitForFunction(()=>document.documentElement.scrollWidth <= innerWidth+1,null,{timeout:3000});
  await page.screenshot({path:`artifacts/phase-a/configuration-review-${width}.png`});
 }
 await page.getByRole('button',{name:'Open navigation',exact:true}).click();
 await page.locator('#app-navigation').getByRole('link',{name:'Trades',exact:true}).waitFor({state:'visible'});
 await page.getByRole('button',{name:'Close navigation',exact:true}).last().click();
 await page.getByRole('button',{name:'Apply browser settings',exact:true}).click();
 await page.getByText('Review saved journal configuration',{exact:false}).waitFor({state:'detached'});
 assert.deepEqual(writes,[{journal_type:'backtest',currency:'EUR',starting_capital:12000}]);
 await page.reload();await page.getByRole('heading',{name:'Research',exact:true}).count();
 await page.waitForLoadState('networkidle');
 assert.equal(await page.locator('summary').count(),0,'Resolution is idempotent after reload');
 assert.equal(writes.length,1);
 assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('journal_meta_1'))).startingCapital,12000,'Recovery copy is retained');
 await page.evaluate(()=>{localStorage.setItem('journal_meta_1',JSON.stringify({currency:'GBP'}));});
 await page.reload();await page.locator('summary').click();
 await page.getByRole('button',{name:'Keep server settings',exact:true}).click();
 await page.locator('summary').waitFor({state:'detached'});
 assert.equal(writes.length,1,'Keeping server settings does not patch the journal');
 assert.equal(journal.currency,'EUR');
 console.log('PASS: no automatic write; explicit migration; retained backup; idempotence; keep server configuration.');
} catch(error) {
 const page=browser?.contexts()[0]?.pages()[0];
 if(page) {console.error('Failure URL:',page.url());console.error((await page.locator('body').innerText()).slice(-1600));}
 throw error;
} finally {await browser?.close();await server.close();}
