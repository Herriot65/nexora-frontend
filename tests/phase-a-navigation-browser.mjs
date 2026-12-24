import {selectOption} from './support/controls.mjs';
// Actual app/router/providers; isolated API fixtures, no production data.
import assert from 'node:assert/strict';
import {emptyGlobalPerformance} from './global-fixtures.mjs';
import {createServer} from 'vite';
import {pathToFileURL} from 'node:url';
import {mkdir} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const server=await createServer({define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('false')},server:{host:'127.0.0.1',port:4219,strictPort:true}});
await server.listen();
let browser;
try {
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:1050},colorScheme:'dark'});
 const errors=[],requests=[],writes=[];
 let journals=[{id:1,name:'Live Journal',journal_type:'trading',currency:'EUR',starting_capital:'10000.00',break_even_method:'ratio',break_even_value:'0',is_archived:false},{id:2,name:'Research',journal_type:'backtest',currency:'USD',starting_capital:'0.00',break_even_method:'ratio',break_even_value:'0',is_archived:false}];
 const user={id:1,email:'checkpoint@example.test',first_name:'Alex',timezone:'UTC',theme:'dark'};
 await context.addInitScript(()=>{localStorage.setItem('access','checkpoint-isolated-token');if(!localStorage.getItem('nexora_language'))localStorage.setItem('nexora_language','en-US');});
 await context.route(url=>url.pathname.startsWith('/api/'),async route=>{
  const req=route.request(),p=new URL(req.url()).pathname,method=req.method();
  requests.push(p);
  const reply=(data,status=200)=>route.fulfill({json:data,status});
  if(p==='/api/dashboard/summary/'||p==='/api/analytics/performance/')return reply(emptyGlobalPerformance());
  if(p==='/api/auth/me/') {if(method==='PATCH')Object.assign(user,req.postDataJSON());return reply(user);}
  if(p==='/api/auth/coach-settings/')return reply({provider:'server',providers:[],server_configured:false,server_model:'test'});
  if(p==='/api/journals/'){
   if(method==='POST') {const created={journal_type:'trading',currency:'USD',starting_capital:'0.00',break_even_method:'ratio',break_even_value:'0',...req.postDataJSON(),id:3,is_archived:false};journals.push(created);writes.push({method,p,data:req.postDataJSON()});return reply(created,201);}
   return reply(journals);
  }
  const match=p.match(/^\/api\/journals\/(\d+)\/$/);
  if(match){
   const journal=journals.find(item=>item.id===Number(match[1]));
   if(!journal)return reply({detail:'Not found'},404);
   if(method==='PATCH'){writes.push({method,p,data:req.postDataJSON()});Object.assign(journal,req.postDataJSON());}
   if(method==='DELETE'){writes.push({method,p});journals=journals.filter(item=>item!==journal);return route.fulfill({status:204});}
   return reply(journal);
  }
  if(p.endsWith('/trades/'))return reply({count:0,results:[],next:null,previous:null});
  if(p.endsWith('/coach/chat/'))return reply({configured:false});
  if(p.endsWith('/drafts/new/'))return reply({detail:'Not found'},404);
  return reply([]);
 });
 const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
 async function capture(options) {
  await page.evaluate(()=>document.fonts.ready);
  await page.evaluate(()=>Promise.allSettled(document.getAnimations().filter(a=>Number.isFinite(a.effect?.getComputedTiming().endTime)).map(a=>a.finished)));
  await page.screenshot(options);
 }
 const main=page.locator('#main-content');
 const heading=title=>main.getByRole('heading',{name:title,exact:true,level:1}).waitFor();
 const selector=()=>page.locator('header').getByRole('button',{name:'Switch journal',exact:true});
 async function choose(name){await selector().click();await page.getByRole('menuitem',{name,exact:true}).click();}
 async function nav(name){await page.getByRole('navigation',{name:'Main sections',exact:true}).getByRole('link',{name,exact:true}).click();await heading(name);}
 await mkdir('artifacts/checkpoint-2',{recursive:true});
 await page.goto('http://127.0.0.1:4219/dashboard?journal=all');await heading('Dashboard');
 await main.getByText('No data yet',{exact:true}).waitFor();
 assert.equal(requests.filter(p=>/\/journals\/\d+\/trades\//.test(p)).length,0,'All does not load a hidden journal');
 await selector().click();
 assert.deepEqual(await page.getByRole('menuitem').allTextContents(),['All journals','Live Journal','Research','New journal','Manage journals']);
 await page.getByRole('menuitem',{name:'Live Journal',exact:true}).click();await page.waitForURL(/\/dashboard\?journal=1/);await main.getByText('No data yet',{exact:true}).waitFor();
 assert.ok(page.url().includes('/dashboard?journal=1'));assert.equal(await main.locator('.nx-page-header .nx-subtitle').count(),0);
 await nav('Analytics');assert.equal(await main.locator('.nx-page-header .nx-subtitle').count(),0);
 await nav('Trades');assert.ok(page.url().includes('journal=1'));assert.equal(await main.getByRole('button',{name:'Import MT5 Report',exact:true}).count(),0);
 await choose('Research');assert.ok(page.url().includes('/trades?journal=2'));
 await page.reload();await heading('Trades');assert.ok((await selector().innerText()).includes('Research'));
 await page.goBack();await heading('Trades');assert.equal(await main.locator('.nx-page-header .nx-subtitle').count(),0);assert.ok(page.url().includes('journal=1'));
 await page.goForward();await heading('Trades');assert.ok(page.url().includes('journal=2'));
 await choose('All journals');await page.waitForURL(/journal=all/);await main.getByText('No trades yet',{exact:true}).waitFor();assert.equal(await main.getByRole('button',{name:'Import MT5 Report',exact:true}).count(),0);
 await nav('Analytics');await main.getByText('No data yet',{exact:true}).waitFor();
 await nav('AI Coach');await main.getByText('Select an individual journal to work with your coach.',{exact:true}).waitFor();
 const beforeCoach=requests.filter(p=>p.includes('/coach/chat/')).length;
 assert.equal(beforeCoach,0,'Coach never loads a hidden journal while showing All');
 await choose('Manage journals');await heading('Manage journals');
 assert.ok(page.url().includes('/journals?journal=all'));
 const card=name=>main.locator('article').filter({hasText:name});
 await card('Live Journal').getByRole('button',{name:'Rename',exact:true}).click();
 let dialog=page.getByRole('dialog',{name:'Journal Settings',exact:true});
 await dialog.getByLabel('Name',{exact:true}).fill('Renamed journal');
 await dialog.getByRole('button',{name:'Save',exact:true}).click();await dialog.waitFor({state:'detached'});
 await card('Renamed journal').getByRole('button',{name:'Journal settings',exact:true}).click();await heading('Journal settings');
 assert.ok(page.url().includes('/journals/1/settings'));
 assert.equal(await main.getByText('Timezone',{exact:true}).count(),0);
 assert.equal(await main.getByText('AI provider',{exact:true}).count(),0);
 await main.getByRole('button',{name:'Journal fields',exact:true}).click();await main.getByText('No custom fields yet',{exact:true}).waitFor();
 await main.getByRole('button',{name:'General and financial',exact:true}).click();await main.getByRole('button',{name:'Import MT5 Report',exact:true}).waitFor();assert.equal(await main.getByRole('button',{name:'Import MT5 Report',exact:true}).count(),1);
 await main.getByRole('button',{name:'Edit journal settings',exact:true}).click();
 dialog=page.getByRole('dialog',{name:'Journal Settings',exact:true});
 await dialog.getByLabel('Currency',{exact:true}).fill('GBP');await dialog.getByRole('button',{name:'Save',exact:true}).click();await dialog.waitFor({state:'detached'});
 assert.equal(journals[0].currency,'GBP');
 await choose('Manage journals');await heading('Manage journals');
 await card('Renamed journal').getByRole('button',{name:'Archive',exact:true}).click();await card('Renamed journal').waitFor({state:'detached'});
 await selector().click();assert.equal(await page.getByRole('menuitem',{name:'Renamed journal',exact:true}).count(),0);await page.keyboard.press('Escape');
 await main.getByRole('button',{name:'Archived journals',exact:true}).click();
 await card('Renamed journal').getByRole('button',{name:'Restore',exact:true}).click();await card('Renamed journal').waitFor({state:'detached'});
 await main.getByRole('button',{name:'Active journals',exact:true}).click();await card('Renamed journal').waitFor();
 await choose('New journal');dialog=page.getByRole('dialog',{name:'New Journal',exact:true});
 await dialog.getByLabel('Journal Name',{exact:true}).fill('New research');await dialog.getByLabel('Journal Type',{exact:true}).selectOption('backtest');await dialog.getByLabel('Currency',{exact:true}).selectOption('CHF');
 await dialog.getByRole('button',{name:'Create Journal',exact:true}).click();await heading('Trades');
 assert.ok(page.url().includes('journal=3'));assert.equal(journals.at(-1).journal_type,'backtest');assert.equal(journals.at(-1).currency,'CHF');assert.equal(Object.hasOwn(writes.at(-1).data,'starting_capital'),false,'Unknown capital is omitted');
 await choose('Manage journals');await heading('Manage journals');
 await card('New research').getByRole('button',{name:'Delete journal New research',exact:true}).click();
 dialog=page.getByRole('dialog');await dialog.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal(journals.length,3);
 await card('New research').getByRole('button',{name:'Delete journal New research',exact:true}).click();dialog=page.getByRole('dialog');await dialog.getByRole('button',{name:'Delete',exact:true}).click();await dialog.waitFor({state:'detached'});assert.equal(journals.length,2);
 await page.goto('http://127.0.0.1:4219/journals/not-an-id/settings?journal=1');await heading('Journal settings');
 await main.getByRole('heading',{name:'Journal unavailable',exact:true}).waitFor();
 assert.equal(await main.getByRole('button',{name:'Edit journal settings',exact:true}).count(),0);
 // Legacy links keep their actual journal and subview rather than selecting the first journal.
 for(const [url,path] of [['/journal/2?tab=overview','/dashboard'],['/journal/2?tab=trades','/trades'],['/journal/2?tab=breakdown','/analytics'],['/journal/2?tab=custom-fields','/journals/2/settings'],['/workspace/2/hub','/analytics']]) {
  await page.goto(`http://127.0.0.1:4219${url}`);await page.waitForURL(current=>current.pathname===path && current.searchParams.get('journal')==='2');
 }
 await page.goto('http://127.0.0.1:4219/journals?journal=all');await heading('Manage journals');
 const sidebar=page.locator('#app-navigation');
 assert.equal(await page.locator('header').getByRole('button',{name:'Account menu',exact:true}).count(),0);
 const profile=sidebar.getByRole('button',{name:'Account menu',exact:true});
 const profileBox=await profile.boundingBox();assert.ok(profileBox.y>900,'Profile stays in the sidebar footer');
 assert.match(await profile.innerText(),/Alex/);
 await sidebar.getByRole('button',{name:'Collapse sidebar',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('.nx-shell').dataset.collapsed==='true');
 await profile.click();await page.getByRole('menuitem',{name:'Personal settings',exact:true}).click();await heading('Personal settings');
 await capture({path:'artifacts/checkpoint-2/profile-collapsed-desktop.png',fullPage:true});
 const expand=sidebar.getByRole('button',{name:'Expand sidebar',exact:true});
 await page.mouse.move(800,500);await expand.hover();await page.waitForFunction(()=>getComputedStyle(document.querySelector('button[aria-label="Expand sidebar"] svg')).opacity==='1');
 await expand.click();
 await page.waitForFunction(()=>document.querySelector('.nx-shell').dataset.collapsed==='false');
 await capture({path:'artifacts/checkpoint-2/profile-expanded-desktop.png',fullPage:true});
 await main.getByLabel('Timezone',{exact:true}).waitFor();await main.getByLabel('AI provider',{exact:true}).waitFor();
 await main.getByRole('button',{name:'Sign out all devices',exact:true}).waitFor();
 assert.equal(await main.getByText('Journal settings',{exact:true}).count(),0);
 assert.equal(await page.locator('header').getByLabel('Select language',{exact:true}).count(),1);
 await page.locator('header').getByRole('button',{name:'Theme',exact:true}).click();await page.getByRole('menuitemradio',{name:'Dark',exact:true}).click();
 await selectOption(page.locator('header').getByLabel('Select language',{exact:true}),'fr-FR');await heading('Paramètres personnels');
 await page.reload();await heading('Paramètres personnels');
 await selectOption(page.locator('header').getByLabel('Choisir la langue',{exact:true}),'en-US');await heading('Personal settings');
 await page.goto('http://127.0.0.1:4219/journals?journal=all');await heading('Manage journals');
 for(const width of [1440,768,390]) {
  await page.setViewportSize({width,height:1050});await page.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth+1);
  await page.evaluate(()=>Promise.allSettled(document.getAnimations().filter(a=>Number.isFinite(a.effect?.getComputedTiming().endTime)).map(a=>a.finished)));
  await capture({path:`artifacts/checkpoint-2/journals-${width}.png`,fullPage:true});
 }
 await page.getByRole('button',{name:'Open navigation',exact:true}).click();
 await sidebar.getByRole('button',{name:'Account menu',exact:true}).click();
 await page.getByRole('menuitem',{name:'Personal settings',exact:true}).waitFor();
 assert.equal(await page.getByRole('menuitem',{name:'Collapse sidebar',exact:true}).count(),0);
 await capture({path:'artifacts/checkpoint-2/profile-mobile-menu.png',fullPage:true});
 await page.keyboard.press('Escape');
 await capture({path:'artifacts/checkpoint-2/profile-mobile.png',fullPage:true});
 assert.equal(await page.getByRole('navigation',{name:'Main sections',exact:true}).getByRole('link').count(),4);
 await page.getByRole('link',{name:'Trades',exact:true}).click();await heading('Trades');
 assert.equal(await page.getByRole('button',{name:'Open navigation',exact:true}).getAttribute('aria-expanded'),'false');
 await main.getByText('No trades yet',{exact:true}).waitFor();
 await capture({path:'artifacts/checkpoint-2/trades-all-mobile.png',fullPage:true});
 await page.goto('http://127.0.0.1:4219/settings?journal=all');await heading('Personal settings');
 await capture({path:'artifacts/checkpoint-2/personal-settings-mobile.png',fullPage:true});
 await page.setViewportSize({width:1440,height:1050});
 await capture({path:'artifacts/checkpoint-2/personal-settings-desktop.png',fullPage:true});
 await page.goto('http://127.0.0.1:4219/journals/1/settings?journal=1');await heading('Journal settings');
 await capture({path:'artifacts/checkpoint-2/journal-settings-desktop.png',fullPage:true});
 await page.setViewportSize({width:390,height:1050});
 await page.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth+1);
 await capture({path:'artifacts/checkpoint-2/journal-settings-mobile.png',fullPage:true});
 assert.deepEqual(errors,[]);
 assert.ok(writes.some(w=>w.data?.is_archived===true));assert.ok(writes.some(w=>w.data?.is_archived===false));
 console.log('PASS: scope/navigation/history/legacy links, management CRUD/archive/restore, settings separation, language/theme, mobile drawer.');
} catch(error) {
 const page=browser?.contexts()[0]?.pages()[0];
 if(page){console.error('Failure URL:',page.url());console.error((await page.locator('body').innerText()).slice(-1800));await page.screenshot({path:'artifacts/checkpoint-2/failure.png',fullPage:true});}
 throw error;
} finally {await browser?.close();await server.close();}
