import assert from 'node:assert/strict';
import {createServer} from 'vite';
import { chromium } from "./support/browser.mjs";
const server=await createServer({define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('true')},server:{host:'127.0.0.1',port:4240,strictPort:true}});await server.listen();let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const width of [320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:4240/tests/trade-form.html?custom=1');
  const side=page.getByRole('combobox',{name:'Side',exact:true});await side.click();await page.getByRole('option',{name:'BUY',exact:true}).click();await side.click();let panel=page.getByRole('dialog',{name:'Side options',exact:true});
  await panel.getByRole('button',{name:'Actions for BUY',exact:true}).click();const name=panel.getByRole('textbox',{name:'Option name',exact:true});assert.equal(await name.getAttribute('readonly'),null);await name.fill('LONG');
  assert.ok((await panel.getByRole('button',{name:'Save',exact:true}).boundingBox()).height<=32);
  assert.ok((await panel.getByRole('button',{name:'Cancel',exact:true}).boundingBox()).height<=32);
  await panel.getByRole('button',{name:'Save',exact:true}).click();await panel.getByRole('option',{name:'LONG',exact:true}).click();assert.match(await side.innerText(),/LONG/);
  await side.click();await panel.getByRole('button',{name:'Actions for SELL',exact:true}).click();await panel.getByRole('button',{name:'Delete',exact:true}).click();assert.equal(await panel.getByRole('option',{name:'SELL',exact:true}).count(),0);await page.keyboard.press('Escape');
  // Deleted built-in choices come back from the picker itself.
  await side.click();await panel.getByLabel('Show deleted built-in options').check();await panel.getByRole('button',{name:'Actions for SELL',exact:true}).click();await panel.getByRole('button',{name:'Restore option',exact:true}).click();await page.keyboard.press('Escape');
  await side.click();await panel.getByRole('option',{name:'SELL',exact:true}).waitFor();assert.equal(await panel.getByLabel('Show deleted built-in options').count(),0);await page.keyboard.press('Escape');
  for(const [label,group] of [['Risk','Risk unit'],['PnL','PnL unit']]){
   assert.equal(await page.getByRole('group',{name:group,exact:true}).count(),0,'Selector groups must not occupy the entry row');
   // Unit and rating switches live in the field's own menu.
   await page.getByRole('button',{name:`Property settings for ${label}`,exact:true}).click();const menu=page.getByRole('menu');
   await menu.getByRole('group',{name:group,exact:true}).waitFor();
   if(label==='Risk')await menu.getByRole('button',{name:'$',exact:true}).click();
   await page.keyboard.press('Escape');await menu.waitFor({state:'hidden'});
  }
  assert.equal(await page.getByRole('spinbutton',{name:'Risk ($)',exact:true}).count(),1);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.getByRole('combobox',{name:'Asset',exact:true}).click();await page.getByRole('option',{name:'EURUSD',exact:true}).click();await page.getByRole('button',{name:'Save Trade',exact:true}).click();await page.locator('[data-slot="sheet-content"]').waitFor({state:'hidden'});const saved=JSON.parse(await page.getByTestId('saved-trade').innerText());assert.equal(saved.side,'BUY','Display-label edits must preserve calculation values');assert.equal('status' in saved,false,'The form sends no status');
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS: editable fixed-option labels, compact Save/Cancel, delete/restore choices from the picker, unit groups in the field menu at 320/390/1280px.');
}finally{await browser?.close();await server.close();}
