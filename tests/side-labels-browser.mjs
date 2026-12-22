import assert from 'node:assert/strict';
import {createServer} from 'vite';
import { chromium } from "./support/browser.mjs";
const server=await createServer({define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('true')},server:{host:'127.0.0.1',port:4243,strictPort:true}});await server.listen();let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const width of [320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:4243/tests/trade-form.html');
  const side=page.getByRole('combobox',{name:'Side',exact:true,includeHidden:true});await side.click();const panel=page.getByRole('dialog',{name:'Side options',exact:true});
  async function create(value){await panel.getByRole('combobox',{name:'Search Side',exact:true}).fill(value);await panel.getByRole('button',{name:`Create “${value}”`,exact:true}).click();await panel.waitFor({state:'hidden'});assert.equal(await page.getByRole('dialog',{name:`Create ${value}`,exact:true}).count(),0,'A clear name asks nothing');}
  await create('BUY LIMIT');assert.match(await side.innerText(),/BUY LIMIT/);
  await side.click();await panel.getByRole('combobox',{name:'Search Side',exact:true}).fill('CANCELLED');await panel.getByRole('button',{name:'Create “CANCELLED”',exact:true}).click();let dialog=page.getByRole('dialog',{name:'Create CANCELLED',exact:true});await dialog.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal(await panel.getByRole('option',{name:'CANCELLED',exact:true}).count(),0);
  await panel.getByRole('combobox',{name:'Search Side',exact:true}).fill('BREAKOUT');await panel.getByRole('button',{name:'Create “BREAKOUT”',exact:true}).click();dialog=page.getByRole('dialog',{name:'Create BREAKOUT',exact:true});assert.equal(await dialog.getByRole('button',{name:'Buy',exact:true}).getAttribute('aria-pressed'),'true');await dialog.getByRole('button',{name:'Create label',exact:true}).click();await panel.waitFor({state:'hidden'});assert.match(await side.innerText(),/BREAKOUT/);
  await side.click();await panel.getByRole('button',{name:'Actions for BREAKOUT',exact:true}).click();const directions=panel.getByRole('group',{name:'Side direction',exact:true});assert.equal(await directions.getByRole('button',{name:'Buy',exact:true}).getAttribute('aria-pressed'),'true','Guessed Buy');await directions.getByRole('button',{name:'Sell',exact:true}).click();await directions.getByRole('button',{name:'Sell',pressed:true,exact:true}).waitFor();
  await panel.getByRole('textbox',{name:'Option name',exact:true}).fill('SELL LIMIT');await panel.getByRole('radio',{name:'Purple',exact:true}).click();await panel.getByRole('button',{name:'Save',exact:true}).click();await panel.getByRole('option',{name:'SELL LIMIT',exact:true}).click();
  await page.getByRole('combobox',{name:'Asset',exact:true}).click();await page.getByRole('option',{name:'EURUSD',exact:true}).click();await page.getByRole('button',{name:'Entry date/time',exact:true}).click();const calendar=page.locator('.trade-date-popover');await calendar.getByRole('button',{name:'Now',exact:true}).click();
  assert.equal(await calendar.getByText('Africa/Tunis',{exact:true}).count(),0);assert.equal(await calendar.getByText(/Times are shown/).count(),0);
  if(width<640){assert.equal(await calendar.getByText('Entry date/time',{exact:true}).count(),1);const done=await calendar.getByRole('button',{name:'Done',exact:true}).boundingBox();assert.ok(done.y+done.height<=844);assert.equal(await side.locator('svg').evaluateAll(nodes=>nodes.every(node=>getComputedStyle(node).display==='none')),true);}
  if(width===390)await page.screenshot({path:'/workspace/scratch/mobile-entry-preview/simple-calendar.png'});
  await calendar.getByRole('button',{name:'Done',exact:true}).click();await page.getByRole('button',{name:'Save Trade',exact:true}).click();await page.locator('[data-slot="sheet-content"]').waitFor({state:'hidden'});
  const saved=JSON.parse(await page.getByTestId('saved-trade').innerText());assert.equal(saved.side,'SELL');const definitions=await page.evaluate(()=>JSON.parse(localStorage.getItem('journal_custom_fields_1')));const buy=definitions.find(field=>field.label==='BUY side labels'),sell=definitions.find(field=>field.label==='SELL side labels');assert.ok(buy.options.includes('BUY LIMIT'));assert.equal(saved.custom_fields[String(sell.id)],'SELL LIMIT');assert.equal(saved.custom_fields[String(buy.id)],'');
  await page.getByRole('button',{name:'Edit saved trade',exact:true}).click();await side.waitFor();assert.match(await side.innerText(),/SELL LIMIT/);assert.equal(await page.getByRole('button',{name:'Property settings for BUY side labels',exact:true}).count(),0);
  await side.click();await panel.getByRole('option',{name:'BUY LIMIT',exact:true}).click();await page.getByRole('button',{name:'Save Trade',exact:true}).click();await page.locator('[data-slot="sheet-content"]').waitFor({state:'hidden'});const changed=JSON.parse(await page.getByTestId('saved-trade').innerText());assert.equal(changed.side,'BUY');assert.equal(changed.custom_fields[String(buy.id)],'BUY LIMIT');assert.equal(changed.custom_fields[String(sell.id)],'');
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS: create/cancel side labels, BUY/SELL mapping, rename/color, save/reopen, independent per-trade labels, compact calendar and hidden mobile arrows at 320/390/1280px.');
}finally{await browser?.close();await server.close();}
