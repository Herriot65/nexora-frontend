import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {mkdir} from 'node:fs/promises';
import {chromium} from './support/browser.mjs';
const server=await createServer({server:{host:'127.0.0.1',port:4260,strictPort:true}});await server.listen();let browser;
try{
 browser=await chromium.launch({headless:true});await mkdir('artifacts/mobile-filters',{recursive:true});
 for(const language of ['en-US','fr-FR'])for(const width of [320,390]){
  const page=await browser.newPage({viewport:{width,height:900},hasTouch:true});page.setDefaultTimeout(10000);
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(language=>localStorage.setItem('nexora_language',language),language);
  await page.goto('http://127.0.0.1:4260/tests/trades-list.html');
  const trigger=page.getByRole('combobox',{name:language==='fr-FR'?'Statut du trade':'Trade status',exact:true});await trigger.waitFor();
  assert.equal((await trigger.innerText()).trim(),language==='fr-FR'?'Tous les statuts':'All statuses');
  await trigger.click();const list=page.getByRole('listbox');assert.equal(await list.getByRole('option').count(),5);
  const box=await list.boundingBox();assert.ok(box.x>=0&&box.x+box.width<=width+1);
  await page.getByRole('option',{name:language==='fr-FR'?'Seuil de rentabilité':'Break Even',exact:true}).click();
  await page.waitForFunction(()=>window.__tradeRequests.at(-1)?.status==='BE');
  assert.ok(await trigger.locator('span').first().evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Long status names fit without ellipses');
  await trigger.click();await page.getByRole('option',{name:language==='fr-FR'?'Gains':'Wins',exact:true}).click();
  await page.waitForFunction(()=>window.__tradeRequests.at(-1)?.status==='WIN'&&document.querySelectorAll('tbody tr').length===20);
  await page.locator('tbody').getByText(language==='fr-FR'?'GAIN':'WIN',{exact:true}).first().waitFor();
  await trigger.click();await page.getByRole('option',{name:language==='fr-FR'?'Tous les statuts':'All statuses',exact:true}).click();
  await page.waitForFunction(()=>!window.__tradeRequests.at(-1)?.status);
  const toolbar=page.locator('.trades-toolbar');assert.ok(await toolbar.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  const newTrade=toolbar.getByRole('button',{name:language==='fr-FR'?'Nouveau trade':'New Trade',exact:true});const nb=await newTrade.boundingBox();assert.ok(nb.x>=0&&nb.x+nb.width<=width+1);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await toolbar.screenshot({path:`artifacts/mobile-filters/${language}-${width}.png`});
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS: mobile status dropdowns retain all options, apply server-side filters and fit French/English labels alongside units, counts and New Trade at 320/390px.');
}finally{await browser?.close();await server.close();}
