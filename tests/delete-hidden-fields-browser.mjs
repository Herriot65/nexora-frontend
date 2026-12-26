// Hidden fields can be deleted for good with the values saved in them (user decision, 2026-12-26):
// the hidden fields menu opens a confirmation listing them, all picked, with the trades affected.
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from './support/browser.mjs';
const server=await createServer({define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('true')},server:{host:'127.0.0.1',port:4267,strictPort:true}});await server.listen();let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(8000);
  await page.goto('http://127.0.0.1:4267/tests/trade-form.html?core=1');
  await page.getByRole('button',{name:'14 hidden fields',exact:true}).click();
  await page.getByRole('menuitem',{name:'Delete hidden fields…',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'Delete hidden fields?'});await dialog.waitFor();
  const boxes=dialog.getByRole('checkbox');assert.equal(await boxes.count(),14,'Every hidden built-in field is listed');
  for(let i=0;i<14;i++)assert.equal(await boxes.nth(i).isChecked(),true,'All are picked to start with');
  await dialog.getByText('No trade holds a value in these fields.',{exact:true}).waitFor();
  // Keep Notes: uncheck it, and the button counts the rest.
  await dialog.getByRole('checkbox',{name:'General trade notes',exact:true}).uncheck();
  await dialog.getByRole('button',{name:'Delete 13 fields',exact:true}).click();
  await dialog.waitFor({state:'hidden'});
  await page.getByRole('button',{name:'1 hidden field',exact:true}).click();
  const items=page.getByRole('menuitem');
  assert.deepEqual((await items.allInnerTexts()).map(text=>text.replace(/\s+/g,' ').trim()),['General trade notes Show','Delete hidden fields…']);
  await page.keyboard.press('Escape');
  assert.deepEqual(errors,[]);
  await page.close();
 }
 console.log('delete hidden fields browser checks passed');
}finally{await browser?.close();await server.close();}
