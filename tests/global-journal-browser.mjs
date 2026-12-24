import {selectOption} from './support/controls.mjs';
// Real frontend + Django + disposable PostgreSQL; no intercepted API responses.
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {preview} from 'vite';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const backend=resolve('../tradetrack-backend'),python=process.env.BACKEND_PYTHON||'python';
const origin='http://127.0.0.1:4230',apiOrigin='http://127.0.0.1:18889';
const env={...process.env,DATABASE_URL:'postgresql://nexora_test:isolated-checkpoint-test@127.0.0.1:55433/nexora_checkpoint',NEXORA_GLOBAL_BROWSER_TEST:'isolated',DEBUG:'True',AUTH_COOKIE_SECURE:'False',ALLOWED_HOSTS:'127.0.0.1,localhost',CSRF_TRUSTED_ORIGINS:origin};
const manage=(...args)=>execFileSync(python,['manage.py',...args],{cwd:backend,env,encoding:'utf8'});
let server,processBackend,browser,page;
let serverLogs='';
await mkdir('artifacts/checkpoint-3',{recursive:true});
try {
 manage('migrate','--noinput');
 const output=manage('shell','-c',"exec(open('tests/seed_global_browser.py').read())");
 const ids=JSON.parse(output.trim().split('\n').at(-1));
 processBackend=spawn(python,['manage.py','runserver','127.0.0.1:18889','--noreload'],{cwd:backend,env,stdio:['ignore','pipe','pipe']});
 for(const stream of [processBackend.stdout,processBackend.stderr])stream.on('data',chunk=>{serverLogs=(serverLogs+chunk).slice(-20000);});
 for(let i=0;;i++){try{if((await fetch(`${apiOrigin}/api/auth/csrf/`)).ok)break;}catch{}if(i>100)throw new Error('Django did not start');await new Promise(r=>setTimeout(r,100));}
 server=await preview({preview:{host:'127.0.0.1',port:4230,strictPort:true,proxy:{'/api':apiOrigin}}});
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:1050},colorScheme:'dark',reducedMotion:'reduce'});
 page=await context.newPage();page.setDefaultTimeout(15000);
 const errors=[],writes=[];page.on('pageerror',error=>errors.push(error.message));
 page.on('request',req=>{if(['POST','PATCH','DELETE'].includes(req.method())&&new URL(req.url()).pathname.includes('/journals/'))writes.push([req.method(),new URL(req.url()).pathname]);});
 const main=page.locator('#main-content');
 const metric=name=>main.locator('div.analytics-card').filter({has:page.locator('p').filter({hasText:new RegExp(`^${name}$`)})}).locator('.analytics-kpi-value');
 const waitMetric=async(name,value)=>{await metric(name).filter({hasText:value}).waitFor();};
 const capture=async name=>{await page.evaluate(()=>document.fonts.ready);await page.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth+1);await page.screenshot({path:`artifacts/checkpoint-3/${name}.png`,fullPage:true});};
 await page.goto(`${origin}/login`);await page.getByLabel('Email',{exact:true}).fill('global-browser@example.test');await page.getByLabel('Password',{exact:true}).fill('Synthetic-global-123!');await page.getByRole('button',{name:'Sign in',exact:true}).click();
 await waitMetric('Net result','+6.00R');await waitMetric('Win rate','53');
 await main.locator('[data-combined-note]').filter({hasText:'USD +600.00'}).filter({hasText:'EUR +0.00'}).waitFor();
 async function setTimezone(zone) {
  await page.getByRole('button',{name:'Account menu',exact:true}).click();await page.getByRole('menuitem',{name:'Personal settings',exact:true}).click();
  await main.getByLabel('Timezone',{exact:true}).click();await page.getByRole('option',{name:zone,exact:true}).click();
  await main.getByRole('button',{name:'Save preferences',exact:true}).click();await waitMetric('Net result','+6.00R');
 }
 await setTimezone('Pacific/Kiritimati');
 // 10:00 UTC on November 1 is already midnight on November 2 at +14:00.
 await main.getByText('Nov 2, 2026',{exact:true}).first().waitFor();assert.equal(await main.getByText('Nov 1, 2026',{exact:true}).count(),0);
 await setTimezone('UTC');await main.getByText('Nov 1, 2026',{exact:true}).first().waitFor();
 await capture('dashboard-desktop');
 // Mixed currencies: results only in R, money listed per currency and per journal, sample trades left out.
 assert.deepEqual(await main.getByRole('group',{name:'Dashboard display unit',exact:true}).getByRole('button').allInnerTexts(),['R']);
 const journalRow=name=>main.getByRole('row').filter({has:page.getByRole('rowheader').filter({hasText:name})});
 assert.match(await journalRow('Live USD').innerText(),/10\s+80\.0%\s+\+0\.60R\s+\+600\.00 USD\s+\+6\.00R/);
 assert.match(await journalRow('Live EUR').innerText(),/90\s+50\.0%\s+0\.00R\s+0\.00 EUR\s+0\.00R/);
 assert.equal(await journalRow('Archived').count(),0);assert.equal(await journalRow('Backtesting').count(),0);
 const type=label=>main.getByRole('group',{name:'Journal type',exact:true}).getByRole('button',{name:label,exact:true});
 await type('Backtesting').click();await waitMetric('Net result','+1.00R');
 // All-journal Analytics is the full board combined in R; its date range defaults to YTD, so pick All first.
 await page.getByRole('navigation',{name:'Main sections',exact:true}).getByRole('link',{name:'Analytics',exact:true}).click();
 const range=label=>main.getByRole('group',{name:'Date range',exact:true}).getByRole('button',{name:label,exact:true});
 await range('All').click();await waitMetric('Net result','+1.00R');assert.ok(page.url().includes('journal_type=backtest'));
 await main.locator('[data-combined-note]').waitFor();
 await page.reload();await range('All').click();await waitMetric('Net result','+1.00R');
 await main.getByRole('group',{name:'Journal type',exact:true}).getByRole('button',{name:'Trading',exact:true}).click();await waitMetric('Net result','+6.00R');
 await page.goBack();await waitMetric('Net result','+1.00R');await page.goForward();await waitMetric('Net result','+6.00R');
 await capture('analytics-desktop');
 await page.goto(`${origin}/dashboard?journal=${ids.backtest}&journal_type=trading`);await main.getByText('Your journal at a glance.',{exact:true}).waitFor();assert.equal(await main.getByLabel('Journal type',{exact:true}).count(),0);
 await page.goto(`${origin}/trades?journal=all&journal_type=all`);await main.getByText('101 trades',{exact:false}).waitFor();
 await type('Trading').click();await main.getByText('100 trades',{exact:false}).waitFor();
 await main.getByRole('button',{name:'Next',exact:true}).click();await page.waitForURL(url=>url.searchParams.get('page')==='2');
 await main.getByLabel('Search trades',{exact:true}).fill('Live EUR note');await main.getByText('90 trades',{exact:false}).waitFor();
 assert.equal(await main.getByRole('row').filter({hasText:'Live USD'}).count(),0);
 await main.getByLabel('Search trades',{exact:true}).fill('');await main.getByText('100 trades',{exact:false}).waitFor();
 await main.getByRole('button',{name:'New Trade',exact:true}).click();await page.getByRole('dialog',{name:'Choose destination journal',exact:true}).waitFor();
 assert.equal(await page.locator('[data-slot="sheet-content"]').count(),0);
 await page.getByRole('button',{name:/^Live EUR/}).click();
 let sheet=page.locator('[data-slot="sheet-content"]');await sheet.waitFor();
 await sheet.getByRole('textbox',{name:'EUR methodology',exact:true}).waitFor();
 await page.getByRole('combobox',{name:'Asset',exact:true}).click();await page.getByRole('option',{name:'EURUSD',exact:true}).click();await page.getByRole('combobox',{name:'Side',exact:true}).click();await page.getByRole('option',{name:'BUY',exact:true}).click();
 await page.getByRole('button',{name:'Entry date/time',exact:true}).click();await page.getByRole('button',{name:'Now',exact:true}).click();await page.getByRole('button',{name:'Done',exact:true}).click();
 await page.locator('[aria-label="General trade notes"][contenteditable="true"]').fill('Created from All journals in EUR');
 const createdResponse=page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname===`/api/journals/${ids.b}/trades/`);
 await page.getByRole('button',{name:'Save Trade',exact:true}).click();const created=await (await createdResponse).json();await sheet.waitFor({state:'hidden'});await main.getByText('101 trades',{exact:false}).waitFor();
 await main.getByRole('row',{name:`Open trade ${created.id}`,exact:true}).click();sheet=page.locator('[data-slot="sheet-content"]');await sheet.getByRole('textbox',{name:'EUR methodology',exact:true}).waitFor();
 await page.locator('[aria-label="General trade notes"][contenteditable="true"]').fill('Edited through originating EUR journal');
 const patched=page.waitForResponse(r=>r.request().method()==='PATCH'&&new URL(r.url()).pathname===`/api/journals/${ids.b}/trades/${created.id}/`);
 await page.getByRole('button',{name:'Save Trade',exact:true}).click();assert.equal((await patched).status(),200);await sheet.waitFor({state:'hidden'});
 await main.getByRole('row',{name:`Open trade ${created.id}`,exact:true}).click();await sheet.waitFor();await sheet.getByRole('button',{name:'Delete',exact:true}).click();
 const deletion=page.waitForResponse(r=>r.request().method()==='DELETE'&&new URL(r.url()).pathname===`/api/journals/${ids.b}/trades/${created.id}/`);
 await page.getByRole('dialog',{name:'Delete trade?',exact:true}).getByRole('button',{name:'Delete',exact:true}).click();assert.equal((await deletion).status(),204);await sheet.waitFor({state:'hidden'});
 assert.equal(await main.getByRole('button',{name:'Import MT5 Report',exact:true}).count(),0);
 await page.goto(`${origin}/journals/${ids.b}/settings?journal=${ids.b}`);
 await main.getByRole('button',{name:'Import MT5 Report',exact:true}).click();let dialog=page.getByRole('dialog',{name:'Import MT5 Report',exact:true});await dialog.waitFor();
 await dialog.locator('input[type=file]').setInputFiles({name:'isolated-mt5.html',mimeType:'text/html',buffer:Buffer.from(ids.mt5_html)});
 const imported=page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname===`/api/journals/${ids.b}/imports/mt5/`);
 await dialog.getByRole('button',{name:'Import',exact:true}).click();assert.equal((await imported).status(),200);
 await dialog.getByText('Import complete',{exact:true}).waitFor();await dialog.getByRole('button',{name:'Close',exact:true}).last().click();
 assert.ok(writes.some(([method,path])=>method==='POST'&&path===`/api/journals/${ids.b}/imports/mt5/`));
 await page.goto(`${origin}/trades?journal=all&journal_type=trading`);await main.getByText('102 trades',{exact:false}).waitFor();
 await capture('trades-desktop');
 for(const [route,name] of [['dashboard','dashboard'],['analytics','analytics'],['trades','trades']]) {
  await page.setViewportSize({width:390,height:1000});await page.goto(`${origin}/${route}?journal=all&journal_type=trading`);await main.getByText('Loading…',{exact:true}).waitFor({state:'hidden'});await (route==='trades'?main.getByText(/^Page 1 of/):main.locator('[class*=analytics-card]').first()).waitFor();await capture(`${name}-mobile`);
 }
 await page.goto(`${origin}/coach?journal=all`);await main.getByText('Select an individual journal to work with your coach.',{exact:true}).waitFor();
 await page.goto(`${origin}/analytics?journal=all&journal_type=trading`);
 await selectOption(page.locator('header').getByLabel('Select language',{exact:true}),'fr-FR');
 await main.getByText('Résultat net',{exact:true}).first().waitFor();await page.reload();await main.getByText('Résultat net',{exact:true}).first().waitFor();
 await selectOption(page.locator('header').getByLabel('Choisir la langue',{exact:true}),'en-US');
 await page.getByRole('button',{name:'Open navigation',exact:true}).click();await page.getByRole('button',{name:'Account menu',exact:true}).click();await page.getByRole('menuitem',{name:'Sign out',exact:true}).click();await page.getByRole('button',{name:'Sign in',exact:true}).waitFor();
 await page.goto(`${origin}/login`);await page.getByLabel('Email',{exact:true}).fill('global-other@example.test');await page.getByLabel('Password',{exact:true}).fill('Synthetic-global-123!');await page.getByRole('button',{name:'Sign in',exact:true}).click();
 await waitMetric('Net result','+777.00R');assert.equal(await main.getByText('Live EUR',{exact:true}).count(),0);
 assert.deepEqual(errors,[]);
 await writeFile('artifacts/checkpoint-3/real-api-result.json',JSON.stringify({expectedWinRate:53,writes,errors,postgres:true},null,2));
 console.log('PASS: real PostgreSQL/Django global metrics, type/source/date scope, history, origin-aware create/edit/delete/custom fields and MT5 import, mobile captures; no API mocks.');
} catch(error) {
 if(page){console.error('URL',page.url());console.error((await page.locator('body').innerText()).slice(-2000));await page.screenshot({path:'artifacts/checkpoint-3/failure.png',fullPage:true});}
 await writeFile('/tmp/cp3-browser-server.log',serverLogs);throw error;
} finally {await browser?.close();await server?.close();processBackend?.kill();}
