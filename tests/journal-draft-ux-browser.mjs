import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {mkdir} from 'node:fs/promises';
import { chromium } from "./support/browser.mjs";
const server=await createServer({server:{host:'127.0.0.1',port:4221,strictPort:true}});await server.listen();let browser;
try {
 browser=await chromium.launch({headless:true,channel:'chrome'});
 const context=await browser.newContext({viewport:{width:390,height:900},hasTouch:true}),page=await context.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));
 const url='http://127.0.0.1:4221/tests/trade-form.html?edit=1&custom&plan=1';
 await page.goto(url);const notes=page.getByRole('textbox',{name:'Trade plan',exact:true});
 await page.getByRole('combobox',{name:'Asset',exact:true}).click();await page.getByRole('option',{name:'GBPUSD',exact:true}).click();await page.getByRole('combobox',{name:'Side',exact:true}).click();await page.getByRole('option',{name:'SELL',exact:true}).click();await page.getByRole('spinbutton',{name:'Risk (%)',exact:true}).fill('2');await page.getByRole('spinbutton',{name:'PnL (R)',exact:true}).fill('1.5');
 await notes.fill('Keep my unsaved analysis');
 await page.locator('[data-slot="sheet-content"]').getByRole('button',{name:'Close',exact:true}).click();await page.getByRole('dialog',{name:'Save this draft?',exact:true}).getByRole('button',{name:'Save draft',exact:true}).click();await page.locator('[data-slot="sheet-content"]').waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>window.__tradeSaves),0);
 await page.getByRole('button',{name:'Edit saved trade',exact:true}).click();await page.getByRole('status').filter({hasText:'Draft saved'}).waitFor();assert.match(await notes.innerText(),/Keep my unsaved analysis/);
 await page.reload();await page.getByRole('status').filter({hasText:'Draft saved'}).waitFor();assert.match(await notes.innerText(),/Keep my unsaved analysis/);assert.match(await page.getByRole('combobox',{name:'Asset',exact:true}).innerText(),/GBPUSD/);assert.equal(await page.getByRole('spinbutton',{name:'Risk (%)',exact:true}).inputValue(),'2');assert.equal(await page.getByRole('spinbutton',{name:'PnL (R)',exact:true}).inputValue(),'1.5');assert.match(await page.getByRole('combobox',{name:'Side',exact:true}).innerText(),/SELL/);
 const other=await context.newPage();await other.goto(url+'&journal=2');assert.doesNotMatch(await other.getByRole('textbox',{name:'Trade plan',exact:true}).innerText(),/Keep my unsaved analysis/);await other.close();
 await mkdir('artifacts/journal-draft-ux',{recursive:true});for(const width of [320,390,1280]){await page.setViewportSize({width,height:900});await notes.scrollIntoViewIfNeeded();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:`artifacts/journal-draft-ux/draft-${width}.png`});}
 await page.getByRole('button',{name:'Save Trade',exact:true}).click();await page.locator('[data-slot="sheet-content"]').waitFor({state:'hidden'});const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('fixture-custom-trade')));assert.match(JSON.stringify(saved.custom_fields['900']),/Keep my unsaved analysis/);
 await page.reload();await notes.waitFor();assert.equal(await page.getByRole('status').filter({hasText:'Draft saved'}).count(),0,'Explicit save clears the recovery draft');
 await notes.fill('Intentionally discard this');await page.getByRole('button',{name:'Cancel',exact:true}).click();const discard=page.getByRole('dialog',{name:'Save this draft?',exact:true});await discard.getByRole('button',{name:'Discard changes',exact:true}).click();await page.locator('[data-slot="sheet-content"]').waitFor({state:'hidden'});await page.getByRole('button',{name:'Edit saved trade',exact:true}).click();assert.doesNotMatch(await notes.innerText(),/Intentionally discard/);
 assert.deepEqual(errors,[]);console.log('PASS: a trader-made long text field and the core fields recover from local drafts, remain journal-scoped, wrap on mobile, save and discard explicitly.');
} finally {await browser?.close();await server.close();}
