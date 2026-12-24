import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from './support/browser.mjs';
import {mkdir} from 'node:fs/promises';
// A new trade starts with the current entry date; a result without an exit date offers "Closed now" and never blocks saving.
const server=await createServer({define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('true')},server:{host:'127.0.0.1',port:4297,strictPort:true}});await server.listen();let browser;
try{
 browser=await chromium.launch({headless:true});await mkdir('artifacts/trade-form',{recursive:true});
 for(const width of [390,1280])for(const close of [true,false]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.setDefaultTimeout(8000);page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:4297/tests/trade-form.html');
  const entry=page.getByRole('button',{name:'Entry date/time',exact:true}),exit=page.getByRole('button',{name:'Exit date/time',exact:true}),prompt=page.getByText('Add an exit date to count this trade in your analytics.');
  await entry.waitFor();assert.match(await entry.innerText(),/\d{4}/);assert.match(await exit.innerText(),/EMPTY/);assert.equal(await prompt.count(),0);
  await page.getByRole('combobox',{name:'Asset',exact:true}).click();await page.getByRole('option',{name:'EURUSD',exact:true}).click();
  await page.getByRole('combobox',{name:'Side',exact:true}).click();await page.getByRole('option',{name:'BUY',exact:true}).click();
  await page.getByRole('spinbutton',{name:'Risk (%)',exact:true}).fill('1');
  await page.getByRole('spinbutton',{name:/^PnL/}).fill('0');await prompt.waitFor();
  await page.getByRole('spinbutton',{name:/^PnL/}).fill('2');await page.screenshot({path:`artifacts/trade-form/exit-prompt-${width}.png`});
  if(close){await page.getByRole('button',{name:'Closed now',exact:true}).click();await prompt.waitFor({state:'detached'});assert.match(await exit.innerText(),/\d{4}/);}
  await page.getByRole('button',{name:'Save Trade',exact:true}).click();await page.locator('[data-slot="sheet-content"]').waitFor({state:'hidden'});
  const saved=JSON.parse(await page.getByTestId('saved-trade').innerText());
  assert.ok(Math.abs(Date.now()-Date.parse(saved.entry_datetime))<120000);
  if(close)assert.ok(Date.parse(saved.exit_datetime)>Date.parse(saved.entry_datetime));else assert.equal(saved.exit_datetime,null);
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS: new trades start with the current entry date, and Closed now fills the exit date without blocking open trades at 390/1280px.');
}finally{await browser?.close();await server.close();}
