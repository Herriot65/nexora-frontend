import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {createServer} from 'vite';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const server=await createServer({define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('false'),'import.meta.env.VITE_API_BASE_URL':JSON.stringify('/api')},server:{host:'127.0.0.1',port:4245,strictPort:true}});await server.listen();let browser;
const journals=[{id:1,name:'Live account',journalType:'trading',currency:'USD',starting_capital:'10000',break_even_method:'ratio',break_even_value:'0'},{id:2,name:'Strategy backtest',journalType:'backtest',currency:'EUR',starting_capital:'5000',break_even_method:'ratio',break_even_value:'0.5'}];
const now=new Date().toISOString();
const row=(id,pnl,date=now)=>({id,asset:'EURUSD',side:'BUY',entry_datetime:date,exit_datetime:pnl===null?null:date,pnl_r:pnl,status:null});
const rows={1:[row(1,2),row(2,-1),row(3,1,'2020-06-10T12:00:00Z')],2:[row(1,.2),row(2,-2),row(3,null)]};
try{
 browser=await chromium.launch({headless:true});
 for(const width of [390,1280]){
  const context=await browser.newContext({viewport:{width,height:900}}),errors=[],requests=[],writes=[];let failing=false,empty=false;
  await context.addInitScript(()=>{localStorage.setItem('access','all-journals-test');localStorage.setItem('last_journal_id','2');localStorage.setItem('nexora_language','en-US');localStorage.setItem('nexora-design','classic');});
  await context.route(url=>url.pathname.startsWith('/api/'),route=>{
   const req=route.request(),url=new URL(req.url()),path=url.pathname;requests.push(path+'?'+url.searchParams.toString());if(req.method()!=='GET')writes.push(path);
   if(path==='/api/auth/me/')return route.fulfill({json:{id:82,email:'aggregate@example.test',timezone:'UTC'}});
   if(path==='/api/journals/')return route.fulfill({json:empty?[]:journals});
   const match=path.match(/^\/api\/journals\/(\d+)\/trades\/$/);if(match){if(failing&&match[1]==='2')return route.fulfill({status:503,json:{detail:'Journal unavailable'}});const all=rows[match[1]],page=Number(url.searchParams.get('page')||1);return route.fulfill({json:{count:all.length,results:all.slice((page-1)*2,page*2)}});}
   return route.fulfill({json:[]});
  });
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:4245/dashboard');
  const overview=page.locator('[data-all-journals-overview]');await overview.waitFor({timeout:10000}).catch(async error=>{console.log(JSON.stringify({url:page.url(),errors,requests,body:(await page.locator('body').innerText()).slice(0,1500)}));throw error;});
  assert.equal(await page.getByRole('button',{name:'Live account',exact:true}).count(),0,'The default view must not be a journal list');
  const kpi=label=>overview.locator('[data-testid="analytics-kpis"] > div').first().locator(':scope > div').filter({has:page.getByText(label,{exact:true})});
  assert.match(await kpi('Net result').innerText(),/\+0\.20R/);assert.match(await kpi('Win rate').innerText(),/40\.0%/);assert.match(await kpi('Closed trades').innerText(),/5/);
  for(const [label,value] of [['Total trades','6'],['Open positions','1'],['Winning trades','2'],['Losing trades','2'],['Break-even trades','1']])assert.equal(await overview.locator(`[data-stat="${label}"]`).innerText(),value);
  assert.ok(requests.some(path=>path.includes('/journals/1/trades/')&&path.includes('page=2')));assert.ok(requests.some(path=>path.includes('/journals/2/trades/')&&path.includes('page=2')));
  assert.equal(await page.evaluate(()=>localStorage.getItem('last_journal_id')),'2','Aggregate loading must not change the selected journal');
  assert.equal(await overview.getByRole('table').locator('tbody tr').count(),5);assert.equal(await overview.getByRole('link',{name:'Strategy backtest',exact:true}).first().getAttribute('href'),'/journal/2?tab=trades');
  await page.getByRole('combobox',{name:'Overview date range',exact:true}).click();await page.getByRole('option',{name:'Year to date',exact:true}).click();assert.match(await kpi('Net result').innerText(),/0\.80R/);assert.equal(await overview.locator('[data-stat="Total trades"]').innerText(),'5');
  await page.getByRole('button',{name:'Manage journals',exact:true}).click();const manage=page.getByRole('dialog',{name:'Manage journals',exact:true});await manage.getByRole('button',{name:'Live account',exact:true}).waitFor();await manage.getByRole('button',{name:'Strategy backtest',exact:true}).waitFor();await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await mkdir('artifacts/all-journals',{recursive:true});await page.screenshot({path:`artifacts/all-journals/overview-${width}.png`,fullPage:true});
  failing=true;await page.reload();await page.getByRole('alert').filter({hasText:'Unable to load combined performance.'}).waitFor();assert.equal(await overview.count(),0,'A failed journal must not produce misleading partial totals');failing=false;await page.getByRole('button',{name:'Retry',exact:true}).click();await overview.waitFor();
  empty=true;await page.reload();await page.getByRole('button',{name:'Create your first journal',exact:true}).waitFor();assert.equal(await overview.count(),0);
  assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);await context.close();
 }
 console.log('PASS: aggregate trade totals, weighted win rate, per-journal break-even, pagination, active journal independence, date filters, journal management, error/retry, empty state and mobile layout.');
}finally{await browser?.close();await server.close();}
