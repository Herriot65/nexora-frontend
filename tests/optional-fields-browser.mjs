// The trade form holds the core fields only; the optional built-in fields were removed from Nexora
// on 2026-12-26 and Status is never entered.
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
  // The optional built-in fields were removed (2026-12-26): there is nothing hidden to add back.
  assert.equal(await page.getByRole('button',{name:/hidden field/}).count(),0);
  assert.equal(await page.getByRole('textbox',{name:'General trade notes',exact:true}).count(),0);
  // A trade saved from the core form sends no status: its result follows the PnL.
  await page.getByRole('combobox',{name:'Asset',exact:true}).click();await page.getByRole('option',{name:'EURUSD',exact:true}).click();
  await page.getByRole('combobox',{name:'Side',exact:true}).click();await page.getByRole('option',{name:'BUY',exact:true}).click();
  await page.getByRole('spinbutton',{name:'Risk (%)',exact:true}).fill('1');await page.getByRole('spinbutton',{name:'PnL (R)',exact:true}).fill('2');
  await page.getByRole('button',{name:'Save Trade',exact:true}).click();
  await page.locator('[data-slot="sheet-content"]').waitFor({state:'hidden'});
  const saved=JSON.parse(await page.getByTestId('saved-trade').innerText());assert.equal('status' in saved,false);
  for(const removed of ['commission','swap','trade_score','reference_timeframe','session','setup_id','emotion_ids','mistake_ids','notes','notes_document'])assert.equal(removed in saved,false,removed);
  assert.equal(saved.pnl_r,2);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS: the trade form has only the core fields, no Status and nothing hidden to add back, and the saved trade sends no status or removed field at 390/1280px.');
}finally{await browser?.close();await server.close();}
