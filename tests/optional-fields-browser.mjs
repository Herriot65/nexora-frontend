// Exit reason and Status are optional: each can be removed from the form and brought back,
// and a trade saved without the Status field still gets its result from the PnL.
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from './support/browser.mjs';
import {propertyMenu} from './support/controls.mjs';
const server=await createServer({define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('true')},server:{host:'127.0.0.1',port:4251,strictPort:true}});await server.listen();let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(8000);
  await page.goto('http://127.0.0.1:4251/tests/trade-form.html?custom=1');
  const exitReason=page.getByRole('combobox',{name:'Exit reason',exact:true}),status=page.getByRole('combobox',{name:'Status',exact:true});
  await exitReason.waitFor();await status.waitFor();
  async function remove(label){const menu=await propertyMenu(page,label);const item=menu.getByRole('menuitem',{name:'Delete property',exact:true});assert.equal(await item.getAttribute('data-disabled'),null,`${label} can be removed`);await item.click();await page.getByRole('button',{name:'Remove field',exact:true}).click();}
  await remove('Exit reason');assert.equal(await exitReason.count(),0);
  await remove('Status');assert.equal(await status.count(),0);
  // Core fields stay fixed.
  for(const label of ['Asset','Side','PnL']){const menu=await propertyMenu(page,label);assert.equal(await menu.getByRole('menuitem',{name:'Delete property',exact:true}).getAttribute('data-disabled'),'');await page.keyboard.press('Escape');await menu.waitFor({state:'hidden'});}
  // Saving without the Status field records no manual result: it is worked out from the PnL.
  await page.getByRole('combobox',{name:'Asset',exact:true}).click();await page.getByRole('option',{name:'EURUSD',exact:true}).click();
  await page.getByRole('combobox',{name:'Side',exact:true}).click();await page.getByRole('option',{name:'BUY',exact:true}).click();
  await page.getByRole('spinbutton',{name:'Risk (%)',exact:true}).fill('1');await page.getByRole('spinbutton',{name:'PnL (R)',exact:true}).fill('2');
  await page.getByRole('button',{name:'Save Trade',exact:true}).click();
  const prompt=page.getByRole('dialog',{name:'Unsaved layout changes',exact:true});await prompt.getByRole('button',{name:'Save configuration',exact:true}).click();
  await page.locator('[data-slot="sheet-content"]').waitFor({state:'hidden'});
  const saved=JSON.parse(await page.getByTestId('saved-trade').innerText());assert.equal(saved.status,null);assert.equal(saved.pnl_r,2);
  // Both come back from the hidden fields button.
  await page.getByRole('button',{name:'Edit saved trade',exact:true}).click();await page.getByRole('button',{name:'Property settings for Asset',exact:true}).waitFor();
  assert.equal(await exitReason.count(),0);assert.equal(await status.count(),0);
  await page.getByRole('button',{name:'2 hidden fields',exact:true}).click();await page.getByRole('menuitem',{name:/Exit reason/}).click();await exitReason.waitFor();
  await page.getByRole('menuitem',{name:/Status/}).click();await status.waitFor();
  assert.equal(await page.getByRole('button',{name:/hidden field/}).count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS: Exit reason and Status remove and restore like other optional fields, core fields stay fixed, and a trade saved without Status keeps an automatic result at 390/1280px.');
}finally{await browser?.close();await server.close();}
