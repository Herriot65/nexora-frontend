// The trade form starts with the core fields only (product decision, 2026-12-25). Every other field is
// added by the trader from the hidden fields button and can be removed again; Status is never entered.
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from './support/browser.mjs';
import {propertyMenu} from './support/controls.mjs';
const server=await createServer({define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('true')},server:{host:'127.0.0.1',port:4251,strictPort:true}});await server.listen();let browser;
const CORE=['asset','side','entry_datetime','exit_datetime','risk_percent','pnl_r'];
try{
 browser=await chromium.launch({headless:true});
 for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(8000);
  // "core" keeps the first-run form: the test helpers add no optional fields.
  await page.goto('http://127.0.0.1:4251/tests/trade-form.html?core=1');
  await page.getByRole('combobox',{name:'Asset',exact:true}).waitFor();
  const slots=()=>page.locator('[data-trade-field]').evaluateAll(nodes=>nodes.map(node=>node.dataset.tradeField));
  assert.deepEqual((await slots()).sort(),[...CORE].sort(),'Only the core fields are on a new form');
  assert.equal(await page.getByRole('combobox',{name:'Status',exact:true}).count(),0,'Status is worked out, never entered');
  for(const label of ['Asset','Side','Risk','PnL']){const menu=await propertyMenu(page,label);assert.equal(await menu.getByRole('menuitem',{name:'Delete property',exact:true}).getAttribute('data-disabled'),'',`${label} stays fixed`);await page.keyboard.press('Escape');await menu.waitFor({state:'hidden'});}
  // The trader adds the fields they want from the hidden fields button.
  const hidden=page.getByRole('button',{name:'14 hidden fields',exact:true});await hidden.click();
  for(const label of ['Exit reason','Setup','Emotion','General trade notes','Commission'])await page.getByRole('menuitem',{name:new RegExp(label)}).waitFor();
  assert.equal(await page.getByRole('menuitem',{name:/^Status/}).count(),0);
  await page.getByRole('menuitem',{name:/Exit reason/}).click();await page.keyboard.press('Escape');
  const exitReason=page.getByRole('combobox',{name:'Exit reason',exact:true});await exitReason.waitFor();
  assert.deepEqual((await slots()).sort(),[...CORE,'trade-exit-reason'].sort());
  // And can take it off again.
  const menu=await propertyMenu(page,'Exit reason');await menu.getByRole('menuitem',{name:'Delete property',exact:true}).click();await page.getByRole('button',{name:'Remove field',exact:true}).click();
  assert.equal(await exitReason.count(),0);await page.getByRole('button',{name:'14 hidden fields',exact:true}).waitFor();
  // A trade saved from the core form sends no status: its result follows the PnL.
  await page.getByRole('combobox',{name:'Asset',exact:true}).click();await page.getByRole('option',{name:'EURUSD',exact:true}).click();
  await page.getByRole('combobox',{name:'Side',exact:true}).click();await page.getByRole('option',{name:'BUY',exact:true}).click();
  await page.getByRole('spinbutton',{name:'Risk (%)',exact:true}).fill('1');await page.getByRole('spinbutton',{name:'PnL (R)',exact:true}).fill('2');
  // Removing a field is a layout change, offered for saving with the trade.
  await page.getByRole('button',{name:'Save Trade',exact:true}).click();await page.getByRole('dialog',{name:'Unsaved layout changes',exact:true}).getByRole('button',{name:'Save configuration',exact:true}).click();
  await page.locator('[data-slot="sheet-content"]').waitFor({state:'hidden'});
  const saved=JSON.parse(await page.getByTestId('saved-trade').innerText());assert.equal('status' in saved,false);assert.equal(saved.pnl_r,2);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS: a new trade form has only the core fields and no Status, optional fields are added and removed from the hidden fields button, and the saved trade sends no status at 390/1280px.');
}finally{await browser?.close();await server.close();}
