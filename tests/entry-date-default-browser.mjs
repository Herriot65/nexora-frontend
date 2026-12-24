import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from './support/browser.mjs';
// A new trade starts with the current entry date; the exit stays empty until the trader sets it.
const server=await createServer({define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('true')},server:{host:'127.0.0.1',port:4297,strictPort:true}});await server.listen();let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const width of [390,1280])for(const close of [true,false]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.setDefaultTimeout(8000);page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:4297/tests/trade-form.html');
  const entry=page.getByRole('button',{name:'Entry date/time',exact:true}),exit=page.getByRole('button',{name:'Exit date/time',exact:true});
  await entry.waitFor();assert.match(await entry.innerText(),/\d{4}/);assert.match(await exit.innerText(),/EMPTY/);
  await page.getByRole('combobox',{name:'Asset',exact:true}).click();await page.getByRole('option',{name:'EURUSD',exact:true}).click();
  await page.getByRole('combobox',{name:'Side',exact:true}).click();await page.getByRole('option',{name:'BUY',exact:true}).click();
  await page.getByRole('spinbutton',{name:'Risk (%)',exact:true}).fill('1');
  await page.getByRole('spinbutton',{name:/^PnL/}).fill('2');
  if(close){// Only the day is taken from the pick: no clock is filled in, and the form asks for a later exit until the trader sets one.
   await exit.click();await page.locator('.trade-date-popover .rdp-today button').click();await page.keyboard.press('Escape');
   assert.match(await exit.innerText(),/\d{4}\s*(00:00|12:00\sAM)/);
   await page.getByRole('button',{name:'Save Trade',exact:true}).click();await page.getByText('Exit date/time must be after entry date/time').first().waitFor();}
  if(close){assert.deepEqual(errors,[]);await page.close();continue;}
  await page.getByRole('button',{name:'Save Trade',exact:true}).click();await page.locator('[data-slot="sheet-content"]').waitFor({state:'hidden'});
  const saved=JSON.parse(await page.getByTestId('saved-trade').innerText());
  assert.ok(Math.abs(Date.now()-Date.parse(saved.entry_datetime))<120000);
  assert.equal(saved.exit_datetime,null);
  assert.deepEqual(errors,[]);await page.close();
 }
 // Dates only: a trade entered and exited on the same day saves, whichever way the exit is picked.
 for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:844}});page.setDefaultTimeout(8000);
  await page.goto('http://127.0.0.1:4297/tests/trade-form.html');
  const entry=page.getByRole('button',{name:'Entry date/time',exact:true}),exit=page.getByRole('button',{name:'Exit date/time',exact:true});
  await entry.click();
  await page.getByText('Include time',{exact:true}).click();await page.keyboard.press('Escape');
  await page.waitForFunction(()=>!/\d:\d/.test(document.querySelector('#trade-entry_datetime').textContent));
  await page.getByRole('combobox',{name:'Asset',exact:true}).click();await page.getByRole('option',{name:'EURUSD',exact:true}).click();
  await page.getByRole('combobox',{name:'Side',exact:true}).click();await page.getByRole('option',{name:'BUY',exact:true}).click();
  await exit.click();await page.locator('.trade-date-popover .rdp-today button').click();await page.keyboard.press('Escape');
  assert.equal(await exit.innerText(),await entry.innerText());
  await page.getByRole('button',{name:'Save Trade',exact:true}).click();await page.locator('[data-slot="sheet-content"]').waitFor({state:'hidden'});
  const saved=JSON.parse(await page.getByTestId('saved-trade').innerText());
  assert.ok(Date.parse(saved.exit_datetime)>Date.parse(saved.entry_datetime));assert.equal(saved.exit_datetime.slice(0,10),saved.entry_datetime.slice(0,10));
  await page.close();
 }
 // One shared date field: the End date switch adds the exit beside the entry without filling it in,
 // and a same-day trade saves there too when only dates are kept.
 for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:844}});page.setDefaultTimeout(8000);
  await page.goto('http://127.0.0.1:4297/tests/trade-form.html');
  const field=page.locator('#trade-entry_datetime');
  await field.click();await page.getByText('End date',{exact:true}).click();
  await page.getByText('Include time',{exact:true}).click();await page.keyboard.press('Escape');
  assert.equal(await page.locator('#trade-exit_datetime').count(),0,'One field holds both dates');
  assert.match(await field.innerText(),/Add end/);
  await page.getByRole('combobox',{name:'Asset',exact:true}).click();await page.getByRole('option',{name:'EURUSD',exact:true}).click();
  await page.getByRole('combobox',{name:'Side',exact:true}).click();await page.getByRole('option',{name:'BUY',exact:true}).click();
  await field.click();await page.getByRole('button',{name:'Exit date/time: choose day',exact:true}).click();
  await page.locator('.trade-date-popover .rdp-today button').click();await page.keyboard.press('Escape');
  assert.doesNotMatch(await field.innerText(),/Add end/);
  await page.getByRole('button',{name:'Save Trade',exact:true}).click();await page.locator('[data-slot="sheet-content"]').waitFor({state:'hidden'});
  const saved=JSON.parse(await page.getByTestId('saved-trade').innerText());
  assert.ok(Date.parse(saved.exit_datetime)>Date.parse(saved.entry_datetime));assert.equal(saved.exit_datetime.slice(0,10),saved.entry_datetime.slice(0,10));
  await page.evaluate(()=>localStorage.clear());await page.close();
 }
 console.log('PASS: new trades start with the current entry date, the exit is never filled in, trades without one save as open, and same-day trades save when only dates are kept, in separate fields or one shared field, at 390/1280px.');
}finally{await browser?.close();await server.close();}
