import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium} from './support/browser.mjs';
// A Date field can hold an end date, on its own or with times, and saves both as "start/end".
const origin='http://127.0.0.1:4298';
const server=await createServer({define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('false')},server:{host:'127.0.0.1',port:4298,strictPort:true}});await server.listen();let browser;
try{
 browser=await chromium.launch({headless:true});await mkdir('artifacts/trade-form',{recursive:true});
 for(const width of [390,1280]){
  const touch=width<640,context=await browser.newContext({viewport:{width,height:844},hasTouch:touch,isMobile:touch}),page=await context.newPage();page.setDefaultTimeout(8000);
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin+'/tests/trade-form.html?edit=1&custom=1');
  // Adding a field offers both settings.
  await page.getByRole('button',{name:'Add custom field',exact:true}).click();const add=page.getByRole('dialog',{name:'Add custom field',exact:true});
  await add.getByLabel('Field name',{exact:true}).fill('Trip');await add.getByRole('combobox',{name:'Field type',exact:true}).click();await page.getByRole('option',{name:'Date',exact:true}).click();
  await add.getByRole('switch',{name:'Include time',exact:true}).waitFor();await add.getByRole('switch',{name:'End date',exact:true}).waitFor();
  await add.getByRole('button',{name:'Add field',exact:true}).click();await add.waitFor({state:'hidden'});
  const trigger=page.locator('#custom-1'),picker=page.getByRole('dialog',{name:'Trip calendar',exact:true});
  const day=async date=>picker.locator(`[data-day="${date}"] button`).click();
  await trigger.click();await picker.waitFor();
  const month=await picker.locator('[data-day]').nth(15).getAttribute('data-day').then(value=>value.slice(0,7));
  await day(`${month}-10`);
  // Short windows scroll the calendar; the settings keep their height and Done stays in view.
  const setting=picker.locator('label').filter({hasText:'End date'});assert.ok((await setting.boundingBox()).height>30);
  const box=await picker.boundingBox(),done=await picker.getByRole('button',{name:'Done',exact:true}).boundingBox();assert.ok(done.y+done.height<=box.y+box.height+1,'Done must stay inside the picker');
  await setting.click();
  await picker.getByRole('button',{name:'Trip – End: choose day',exact:true}).waitFor();
  assert.deepEqual(await page.evaluate(()=>window.__fieldPatches.at(-1)),{config:{end:true}});
  await day(`${month}-14`);await page.waitForTimeout(250);await page.screenshot({path:`artifacts/trade-form/date-end-${width}.png`});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await picker.getByRole('button',{name:'Done',exact:true}).click();await picker.waitFor({state:'hidden'});
  assert.match(await trigger.innerText(),/10[\s\S]*14/);
  // An end picked before the start keeps the two in order.
  await trigger.click();await picker.getByRole('button',{name:'Trip – End: choose day',exact:true}).click();await day(`${month}-06`);
  await picker.getByRole('button',{name:'Done',exact:true}).click();await picker.waitFor({state:'hidden'});assert.match(await trigger.innerText(),/6[\s\S]*10/);
  // Times apply to both ends.
  await trigger.click();await picker.locator('label').filter({hasText:'Include time'}).click();
  await picker.locator('input[role=switch]:checked').nth(1).waitFor({state:'attached'});
  const clock=picker.getByLabel('Trip – End – Time',{exact:true});await clock.fill('1530');await clock.press('Enter');
  // A refused setting says why and changes nothing.
  await page.evaluate(()=>window.__failFieldConfig="Trades already have an end date here, so it can't be turned off.");
  await setting.click();await page.waitForTimeout(250);
  await picker.getByRole('button',{name:'Done',exact:true}).click();await picker.waitFor({state:'hidden'});await page.getByRole('alert').filter({hasText:"can't be turned off"}).waitFor();
  assert.match(await trigger.innerText(),/6[\s\S]*00:00[\s\S]*10[\s\S]*15:30/);
  await page.getByRole('button',{name:'Save Trade',exact:true}).click();await page.waitForFunction(()=>window.__tradeSaves===1);
  assert.equal(await page.evaluate(()=>window.__tradePayload.custom_fields['1']),`${month}-06T00:00/${month}-10T15:30`);
  // Reopening shows both; clearing the end leaves a plain date, clearing the start empties the field.
  await page.reload();assert.match(await trigger.innerText(),/6[\s\S]*10/);
  await trigger.click();await picker.getByRole('button',{name:'Trip – End: choose day',exact:true}).click();await picker.getByRole('button',{name:'Clear',exact:true}).click();
  await picker.getByRole('button',{name:'Done',exact:true}).click();await picker.waitFor({state:'hidden'});assert.match(await trigger.innerText(),/Add end/);
  await page.getByRole('button',{name:'Save Trade',exact:true}).click();await page.waitForFunction(()=>window.__tradeSaves===1);
  assert.equal(await page.evaluate(()=>window.__tradePayload.custom_fields['1']),`${month}-06T00:00`);
  assert.deepEqual(errors,[]);await context.close();
 }
 console.log('PASS: Date fields take an optional end date, keep both ends in order, apply times to both, explain a refused setting and save at 390/1280px.');
}finally{await browser?.close();await server.close();}
