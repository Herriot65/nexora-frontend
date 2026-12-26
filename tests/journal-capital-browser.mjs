// The journal chooses the capital trades are measured against and the unit of its break-even
// threshold (product decision, 2026-12-25).
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from './support/browser.mjs';
import {emptyGlobalPerformance} from './global-fixtures.mjs';
const server=await createServer({define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('false')},server:{host:'127.0.0.1',port:4265,strictPort:true}});await server.listen();let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const width of [390,1280]){
  const context=await browser.newContext({viewport:{width,height:1000}});
  const base={journal_type:'trading',currency:'USD',break_even_method:'ratio',break_even_value:'0.00',risk_capital:'starting',entry_risk_unit:'PCT',entry_pnl_unit:'R',rating_style:'score',is_archived:false};
  const journals=[{...base,id:1,name:'Funded',starting_capital:'10000.00',current_balance:'10850.00'},{...base,id:2,name:'No capital',starting_capital:'0.00',current_balance:'0.00'}];
  const writes=[],errors=[];
  await context.addInitScript(()=>localStorage.setItem('access','synthetic-test'));
  await context.route(url=>url.pathname.startsWith('/api/'),async route=>{
   const req=route.request(),p=new URL(req.url()).pathname;
   if(p==='/api/dashboard/summary/'||p==='/api/analytics/performance/')return route.fulfill({json:emptyGlobalPerformance()});
   if(p==='/api/auth/me/')return route.fulfill({json:{id:1,email:'test@example.test',theme:'dark'}});
   if(p==='/api/journals/')return route.fulfill({json:journals});
   const match=p.match(/^\/api\/journals\/(\d+)\/$/);
   if(match&&req.method()==='PATCH'){const journal=journals.find(j=>j.id===Number(match[1]));writes.push({id:journal.id,data:req.postDataJSON()});Object.assign(journal,req.postDataJSON());return route.fulfill({json:journal});}
   return route.fulfill({json:[]});
  });
  const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(8000);
  await page.goto('http://127.0.0.1:4265/journals');
  const card=name=>page.locator('article,li,section').filter({has:page.getByText(name,{exact:true})}).filter({has:page.getByRole('button',{name:'Journal settings',exact:true})}).last();
  // A journal with a capital can measure risk against its balance and use a threshold in %.
  await card('Funded').getByRole('button',{name:'Rename',exact:true}).click();// opens the journal settings dialog
  const dialog=page.getByRole('dialog');
  const basis=dialog.getByLabel('Risk % measured against',{exact:true});
  assert.equal(await basis.inputValue(),'starting');
  await dialog.getByText('Every trade uses the starting capital.',{exact:true}).waitFor();
  await basis.selectOption('balance');
  await dialog.getByText(/plus the results of the trades closed before it/).waitFor();
  // The break-even zone is one field: a value and its unit, with a sentence saying what it means.
  const zone=dialog.getByLabel('Break-even zone',{exact:true}),unit=dialog.getByLabel('Break-even unit',{exact:true});
  await dialog.getByText('Only a trade at exactly 0 counts as BE.',{exact:true}).waitFor();
  await zone.fill('0.2');await dialog.getByText('Trades between −0.2R and +0.2R count as BE.',{exact:true}).waitFor();
  await unit.selectOption('profit');await zone.fill('10');await dialog.getByText('Trades between −$10 and +$10 count as BE.',{exact:true}).waitFor();
  await unit.selectOption('percent');await zone.fill('0.1');
  await dialog.getByText("Trades within ±0.1% of the balance at each trade's entry count as BE: ±\u2060$10 on $10,000.",{exact:true}).waitFor();
  assert.equal(await dialog.getByText('Break-Even Method',{exact:true}).count(),0,'No separate method field');
  await dialog.getByRole('button',{name:/^Save/}).click();await dialog.waitFor({state:'hidden'});
  const saved=writes.at(-1);
  assert.equal(saved.id,1);assert.equal(saved.data.risk_capital,'balance');assert.equal(saved.data.break_even_method,'percent');assert.equal(Number(saved.data.break_even_value),0.1);
  // Without a capital, both are unavailable; money risk and money PnL still are.
  await card('No capital').getByRole('button',{name:'Rename',exact:true}).click();await dialog.waitFor();
  assert.equal(await dialog.locator('#journal-settings-risk-capital option[value="balance"]').isDisabled(),true);
  assert.equal(await dialog.locator('#journal-settings-be-method option[value="percent"]').isDisabled(),true);
  assert.equal(await dialog.locator('#journal-settings-risk-unit option[value="USD"]').isDisabled(),false);
  assert.equal(await dialog.locator('#journal-settings-pnl-unit option[value="USD"]').isDisabled(),false);
  assert.equal(await dialog.locator('#journal-settings-pnl-unit option[value="PCT"]').isDisabled(),true);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);await context.close();
 }
 console.log('PASS: journal settings choose the capital for risk (starting or balance) and a break-even threshold in R, money or %; both need a starting capital, money entry does not, at 390/1280px.');
}finally{await browser?.close();await server.close();}
