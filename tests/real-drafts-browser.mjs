// Real frontend + Django + disposable PostgreSQL; no intercepted API responses.
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {preview} from 'vite';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const backend=resolve('../tradetrack-backend'),python=process.env.BACKEND_PYTHON||'python';
const origin='http://127.0.0.1:4234',apiOrigin='http://127.0.0.1:18894';
const env={...process.env,DATABASE_URL:'postgresql://nexora_test:isolated-checkpoint-test@127.0.0.1:55433/nexora_checkpoint',NEXORA_GLOBAL_BROWSER_TEST:'isolated',DEBUG:'True',AUTH_COOKIE_SECURE:'False',ALLOWED_HOSTS:'127.0.0.1,localhost',CSRF_TRUSTED_ORIGINS:origin};
const manage=(...args)=>execFileSync(python,['manage.py',...args],{cwd:backend,env,encoding:'utf8'});
let server,processBackend,browser,page;
let serverLogs='';
await mkdir('artifacts/checkpoint-5/drafts',{recursive:true});
try {
 manage('migrate','--noinput');
 const output=manage('shell','-c',"exec(open('tests/seed_global_browser.py').read())");
 const ids=JSON.parse(output.trim().split('\n').at(-1));
 processBackend=spawn(python,['manage.py','runserver','127.0.0.1:18894','--noreload'],{cwd:backend,env,stdio:['ignore','pipe','pipe']});
 for(const stream of [processBackend.stdout,processBackend.stderr])stream.on('data',chunk=>{serverLogs=(serverLogs+chunk).slice(-20000);});
 for(let i=0;;i++){try{if((await fetch(`${apiOrigin}/api/auth/csrf/`)).ok)break;}catch{}if(i>100)throw new Error('Django did not start');await new Promise(r=>setTimeout(r,100));}
 server=await preview({preview:{host:'127.0.0.1',port:4234,strictPort:true,proxy:{'/api':apiOrigin}}});
 browser=await chromium.launch({headless:true});

 const contexts=[],errors=[];
 async function device(email='global-browser@example.test'){
  const context=await browser.newContext({viewport:{width:390,height:900},colorScheme:'dark'});contexts.push(context);
  const page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/login');await page.getByLabel('Email',{exact:true}).fill(email);await page.getByLabel('Password',{exact:true}).fill('Synthetic-global-123!');await page.getByRole('button',{name:'Sign in',exact:true}).click();await page.getByRole('heading',{name:'Dashboard',exact:true,level:1}).waitFor();return page;
 }
 const notes=p=>p.getByRole('textbox',{name:'General trade notes',exact:true});
 async function openNew(p,journal=ids.b,all=false){
  await p.goto(origin+`/trades?journal=${all?'all':journal}`);await p.getByRole('button',{name:'New Trade',exact:true}).click();
  if(all){await p.getByRole('dialog',{name:'Choose destination journal',exact:true}).waitFor();await p.getByRole('button',{name:/^Live EUR/}).click();}
  await notes(p).waitFor();
 }
 const cloud=journal=>manage('shell','-c',`import json;from core.models import TradeDraft;d=TradeDraft.objects.filter(journal_id=${journal},scope='new').first();print(json.dumps({'revision':d.revision,'data':d.data or None} if d else {}))`).trim().split('\n').at(-1);
 async function waitCloud(journal,text){for(let i=0;i<60;i++){const data=JSON.parse(cloud(journal));if(JSON.stringify(data).includes(text))return data;await new Promise(r=>setTimeout(r,200));}throw Error('Real cloud did not receive '+text);}
 const a=await device();await openNew(a,ids.b,true);
 await a.getByRole('textbox',{name:'EUR methodology',exact:true}).fill('Patient setup');await notes(a).fill('Real new draft A');
 await a.getByRole('combobox',{name:'Asset',exact:true}).click();await a.getByRole('option',{name:'EURUSD',exact:true}).click();
 await a.getByRole('button',{name:'Entry date/time',exact:true}).click();await a.getByRole('button',{name:'Now',exact:true}).click();await a.getByRole('button',{name:'Done',exact:true}).click();
 // Paste a real synthetic image; private draft bytes go through Django/PostgreSQL.
 await a.getByRole('textbox',{name:'Notes for Before / Market Entry',exact:true}).evaluate(async element=>{const canvas=document.createElement('canvas');canvas.width=120;canvas.height=60;canvas.getContext('2d').fillRect(0,0,120,60);const blob=await new Promise(r=>canvas.toBlob(r));const data=new DataTransfer();data.items.add(new File([blob],'draft-proof.png',{type:'image/png'}));element.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,clipboardData:data}));});
 await a.locator('[data-trade-image]').waitFor();await waitCloud(ids.b,'cloudFile');
 const b=await device();await openNew(b);
 await b.waitForFunction(()=>document.querySelector('[aria-label="General trade notes"]')?.textContent.includes('Real new draft A'));
 assert.equal(await b.getByRole('textbox',{name:'EUR methodology',exact:true}).inputValue(),'Patient setup');await b.locator('[data-trade-image]').waitFor();
 await b.getByRole('textbox',{name:'Notes for Before / Market Entry',exact:true}).fill('Screenshot context on B');
 await notes(b).fill('Real draft B update');await waitCloud(ids.b,'Real draft B update');
 await notes(a).fill('Conflicting unsaved A');await a.getByRole('button',{name:'Load cloud draft',exact:true}).waitFor();await a.getByRole('button',{name:'Load cloud draft',exact:true}).click();await a.waitForFunction(()=>document.querySelector('[aria-label="General trade notes"]')?.textContent.includes('Real draft B update'));
 await a.reload();await a.getByRole('button',{name:'New Trade',exact:true}).click();await a.getByRole('button',{name:/^Live EUR/}).click();await a.waitForFunction(()=>document.querySelector('[aria-label="General trade notes"]')?.textContent.includes('Real draft B update'));
 // Unrelated journal must not hydrate the EUR draft.
 const c=await device();await openNew(c,ids.a);assert.equal((await notes(c).innerText()).trim(),'');
 // A foreign account cannot fetch another user's draft or its private image.
 const foreign=await device('global-other@example.test');
 const remote=JSON.parse(cloud(ids.b));const digest=remote.data.sections.flatMap(s=>s.images).find(i=>i.cloudFile).cloudFile.digest;
 const denied=await foreign.evaluate(async({id,digest})=>{
  const csrf=await(await fetch('/api/auth/csrf/')).json();
  const login=await(await fetch('/api/auth/login/',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json','X-CSRFToken':csrf.csrfToken},body:JSON.stringify({email:'global-other@example.test',password:'Synthetic-global-123!'})})).json();
  if(!login.access)throw Error('Foreign test account did not authenticate');
  const headers={Authorization:`Bearer ${login.access}`};
  return {draft:(await fetch(`/api/journals/${id}/drafts/new/`,{headers})).status,image:(await fetch(`/api/journals/${id}/drafts/new/images/${digest}/`,{headers})).status};
 },{id:ids.b,digest});
 assert.deepEqual(denied,{draft:404,image:404});assert.ok(!(await foreign.locator('body').innerText()).includes('Real draft B update'));
 await a.screenshot({path:'artifacts/checkpoint-5/drafts/recovered-mobile.png',fullPage:true});
 await a.getByRole('textbox',{name:'Notes for Before / Market Entry',exact:true}).scrollIntoViewIfNeeded();
 await a.locator('[data-slot="sheet-content"]').screenshot({path:'artifacts/checkpoint-5/drafts/recovered-notes-mobile.png'});
 // Remove the attachment explicitly before submission: external object storage is not configured in this test.
 await a.getByRole('button',{name:'Remove draft-proof.png',exact:true}).click();await a.locator('[data-trade-image]').waitFor({state:'hidden'});
 // Side has no default, so a missing one is named and blocks saving.
 await a.getByRole('button',{name:'Save Trade',exact:true}).click();await a.getByText('Check the highlighted fields before saving. Side',{exact:true}).waitFor();
 await a.getByRole('combobox',{name:'Side',exact:true}).click();await a.getByRole('option',{name:'BUY',exact:true}).click();
 const created=a.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname===`/api/journals/${ids.b}/trades/`);
 await a.getByRole('button',{name:'Save Trade',exact:true}).click();const response=await created;assert.equal(response.status(),201);const trade=await response.json();assert.ok(trade.id);await a.locator('[data-slot="sheet-content"]').waitFor({state:'hidden'});
 for(let i=0;i<50&&JSON.parse(cloud(ids.b)).data;i++)await new Promise(r=>setTimeout(r,200));assert.equal(JSON.parse(cloud(ids.b)).data,null);
 await notes(b).fill('Stale B must not resurrect');await b.getByRole('button',{name:'Load cloud draft',exact:true}).waitFor();assert.equal(JSON.parse(cloud(ids.b)).data,null);
 // Reuse a browser profile under a different account; local recovery must stay namespaced.
 await notes(c).fill('Private local recovery for original user');await waitCloud(ids.a,'Private local recovery for original user');
 await c.getByRole('button',{name:'Cancel',exact:true}).click();await c.getByRole('dialog',{name:'Save this draft?',exact:true}).getByRole('button',{name:'Save draft',exact:true}).click();await c.locator('[data-slot="sheet-content"]').waitFor({state:'hidden'});
 // On phones the account menu sits in the navigation drawer.
 await c.getByRole('button',{name:'Open navigation',exact:true}).click();await c.getByRole('button',{name:'Account menu',exact:true}).click();await c.getByRole('menuitem',{name:'Sign out',exact:true}).click();
 await c.goto(origin+'/login');await c.getByLabel('Email',{exact:true}).fill('global-other@example.test');await c.getByLabel('Password',{exact:true}).fill('Synthetic-global-123!');await c.getByRole('button',{name:'Sign in',exact:true}).click();await c.getByRole('heading',{name:'Dashboard',exact:true,level:1}).waitFor();
 const privateId=Number(manage('shell','-c',"from core.models import Journal;print(Journal.objects.get(name='Private other journal').pk)").trim().split('\n').at(-1));
 await openNew(c,privateId);assert.equal((await notes(c).innerText()).trim(),'');assert.ok(!(await c.locator('body').innerText()).includes('Private local recovery for original user'));
 assert.deepEqual(errors,[]);await writeFile('artifacts/checkpoint-5/drafts/results.json',JSON.stringify({result:'pass',independentAuthenticatedContexts:4,trade:trade.id,journal:ids.b,checks:['all-scope explicit destination','cross-device new draft','custom fields','rich notes','private image hydration','revision conflict','refresh recovery','journal isolation','foreign denial','same-browser user switch isolation','trade submission','correct tombstone','stale resurrection denied'],externalStorage:'not called; image explicitly removed before trade submission'},null,2));
 console.log('PASS: real Django/PostgreSQL multi-device new draft, notes/custom fields/private image hydration, conflict, refresh, journal/user isolation, All-scope origin submission and tombstone; no API mocks.');
 for(const c of contexts)await c.close();
}catch(error){if(browser){for(const c of browser.contexts()){const p=c.pages()[0];if(p){console.error(p.url(),(await p.locator('body').innerText()).slice(-2500));await p.screenshot({path:'artifacts/checkpoint-5/drafts/failure.png',fullPage:true});break;}}}throw error;}finally{await browser?.close();await server?.httpServer.close();processBackend?.kill();}
