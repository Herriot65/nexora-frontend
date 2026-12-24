import assert from 'node:assert/strict';
import {createServer} from 'vite';
import { chromium } from "./support/browser.mjs";
const server=await createServer({define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('true')},server:{host:'127.0.0.1',port:4233,strictPort:true}});await server.listen();let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:4233/tests/trade-form.html');
  await page.getByRole('combobox',{name:'Asset',exact:true}).click();await page.getByRole('option',{name:'EURUSD',exact:true}).click();
  await page.getByRole('button',{name:'Entry date/time',exact:true}).click();await page.getByRole('button',{name:'Now',exact:true}).click();await page.getByRole('button',{name:'Done',exact:true}).click();
  const status=page.getByRole('combobox',{name:'Status',exact:true}),reason=page.getByRole('combobox',{name:'Exit reason',exact:true});
  assert.match(await status.innerText(),/EMPTY/);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('journal_custom_fields_1')||'[]').length),0,'Opening a new trade must not create a field');
  await status.click();await page.getByRole('option',{name:'WIN',exact:true}).click();
  await reason.click();await page.getByRole('option',{name:'Manual Exit',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('#trade-exit-reason')?.textContent.includes('Manual Exit'));
  assert.match(await status.innerText(),/WIN/,'Choosing Manual Exit must not overwrite the explicit outcome');
  await page.getByRole('spinbutton',{name:'Risk (%)',exact:true}).fill('1');await page.getByRole('combobox',{name:'Side',exact:true}).click();await page.getByRole('option',{name:'BUY',exact:true}).click();await page.getByRole('spinbutton',{name:'PnL (R)',exact:true}).fill('-0.1');
  await page.getByRole('button',{name:'Save Trade',exact:true}).click();await page.locator('[data-slot="sheet-content"]').waitFor({state:'hidden'});
  let saved=JSON.parse(await page.getByTestId('saved-trade').innerText());
  assert.equal(saved.status,'WIN');assert.equal(Number(saved.pnl_r),-0.1);
  const definitions=await page.evaluate(()=>JSON.parse(localStorage.getItem('journal_custom_fields_1')));
  assert.equal(definitions.length,1);const id=String(definitions[0].id);
  assert.equal(saved.custom_fields[id],'Manual Exit','Exit reason must be saved separately from outcome');
  await page.getByRole('button',{name:'Edit saved trade',exact:true}).click();await reason.waitFor();assert.match(await reason.innerText(),/Manual Exit/);
  assert.equal(await page.getByRole('combobox',{name:'Exit reason',exact:true}).count(),1,'Dedicated exit reason must not duplicate the custom field');
  await status.click();await page.getByRole('option',{name:'Auto',exact:true}).click();
  await reason.click();await page.getByRole('combobox',{name:'Search Exit reason',exact:true}).fill('Trailing stop');await page.keyboard.press('Enter');
  await page.waitForFunction(()=>document.querySelector('#trade-exit-reason')?.textContent.includes('Trailing stop'));
  assert.equal(await page.locator('#trade-exit-reason').getAttribute('aria-expanded'),'false','Creating an exit reason picks it and closes the dropdown');await reason.click();await page.getByRole('dialog',{name:'Exit reason options',exact:true}).getByRole('button',{name:'Actions for Trailing stop',exact:true}).waitFor();await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Save Trade',exact:true}).click();await page.locator('[data-slot="sheet-content"]').waitFor({state:'hidden'});
  saved=JSON.parse(await page.getByTestId('saved-trade').innerText());assert.equal(saved.status,null);assert.equal(saved.custom_fields[id],'Trailing stop');
  await page.getByRole('button',{name:'Edit saved trade',exact:true}).click();await reason.waitFor();assert.match(await reason.innerText(),/Trailing stop/);assert.match(await status.innerText(),/EMPTY/);
  await reason.click();const panel=page.getByRole('dialog',{name:'Exit reason options',exact:true});
  await panel.getByRole('button',{name:'Reorder Manual Exit',exact:true}).focus();await page.keyboard.press('ArrowUp');
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('journal_custom_fields_1'))[0].options[1]==='Manual Exit');
  await page.keyboard.press('Escape');
  await reason.click();await panel.getByRole('button',{name:'Not set',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('#trade-exit-reason')?.textContent.includes('EMPTY'));
  assert.match(await status.innerText(),/EMPTY/,'Clearing the reason must not change status');
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS: independent exit reason and outcome, lazy journal definition, saved/reopened per-trade values, custom option creation, persisted option order, no duplicate field, and clear without changing outcome on mobile/desktop.');
}finally{await browser?.close();await server.close();}
