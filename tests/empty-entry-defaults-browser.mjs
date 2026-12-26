import assert from 'node:assert/strict';
import {createServer} from 'vite';
import { chromium } from "./support/browser.mjs";
const server=await createServer({define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('true')},server:{host:'127.0.0.1',port:4244,strictPort:true}});await server.listen();let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const width of [320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',error=>errors.push(error.message));await page.goto('http://127.0.0.1:4244/tests/trade-form.html?custom=1');
  await page.getByRole('combobox',{name:'Side',exact:true}).waitFor();
  assert.equal(await page.getByRole('combobox',{name:'Status',exact:true}).count(),0,'Status is worked out, not entered');
  for(const name of ['Asset','Side','Exit reason','Trend','Session','Setup','Emotion','Mistake'])assert.equal((await page.getByRole('combobox',{name,exact:true}).innerText()).trim(),'EMPTY',name);
  assert.notEqual((await page.getByRole('button',{name:'Entry date/time',exact:true}).innerText()).trim(),'EMPTY','A new trade starts with the current entry date');
  for(const name of ['Exit date/time','Reference TF','Opportunity TF','Entry TF'])assert.equal((await page.getByRole('button',{name,exact:true}).innerText()).trim(),'EMPTY',name);
  for(const name of ['Risk (%)','PnL (R)']){const input=page.getByRole('spinbutton',{name,exact:true});assert.equal(await input.inputValue(),'');assert.equal(await input.getAttribute('placeholder'),'EMPTY');}
  assert.equal(await page.getByRole('button',{name:'Set trade rating',exact:true}).innerText(),'EMPTY');await page.getByRole('button',{name:'Set trade rating',exact:true}).click();await page.getByRole('slider').fill('0');assert.match(await page.locator('output').innerText(),/0 \/ 10/);await page.getByRole('button',{name:'Clear trade rating',exact:true}).click();assert.equal(await page.getByRole('button',{name:'Set trade rating',exact:true}).innerText(),'EMPTY');
  await page.getByRole('combobox',{name:'Side',exact:true}).click();await page.getByRole('option',{name:'SELL',exact:true}).click();assert.equal((await page.getByRole('combobox',{name:'Side',exact:true}).innerText()).trim(),'SELL');
  await page.getByRole('spinbutton',{name:'PnL (R)',exact:true}).fill('0');assert.equal(await page.getByRole('spinbutton',{name:'PnL (R)',exact:true}).inputValue(),'0');
  assert.equal(await page.evaluate(()=>window.__tradeSaves),0);assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS: blank defaults and consistent EMPTY placeholders, explicit Side selection, unrated score activation/clear, and zero PnL preservation at 320/390/1280px.');
}finally{await browser?.close();await server.close();}
