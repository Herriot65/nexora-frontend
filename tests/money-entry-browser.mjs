// Risk and PnL are kept in the unit they are typed in (product decision, 2026-12-25): money typed
// for risk or PnL is sent as risk_amount / pnl_amount, and the server works out the other value.
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from './support/browser.mjs';
const server=await createServer({define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('true')},server:{host:'127.0.0.1',port:4261,strictPort:true}});await server.listen();let browser;
const unit=async(page,label,group,value)=>{await page.getByRole('button',{name:`Property settings for ${label}`,exact:true}).click();const menu=page.getByRole('menu');await menu.getByRole('group',{name:group,exact:true}).getByRole('button',{name:value,exact:true}).click();await page.keyboard.press('Escape');await menu.waitFor({state:'hidden'});};
try{
 browser=await chromium.launch({headless:true});
 for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(8000);
  await page.goto('http://127.0.0.1:4261/tests/trade-form.html?core=1');
  await page.getByRole('combobox',{name:'Asset',exact:true}).click();await page.getByRole('option',{name:'EURUSD',exact:true}).click();
  await page.getByRole('combobox',{name:'Side',exact:true}).click();await page.getByRole('option',{name:'BUY',exact:true}).click();
  // Risk in money (the fixture journal starts with 10,000).
  await unit(page,'Risk','Risk unit','$');await page.getByRole('spinbutton',{name:'Risk ($)',exact:true}).fill('100');
  await unit(page,'Risk','Risk unit','%');assert.equal(await page.getByRole('spinbutton',{name:'Risk (%)',exact:true}).inputValue(),'1','The % is worked out from the capital');
  await unit(page,'Risk','Risk unit','$');
  // PnL in money, shown in R once the risk is known.
  await unit(page,'PnL','PnL unit','$');await page.getByRole('spinbutton',{name:'PnL (USD)',exact:true}).fill('250');
  await unit(page,'PnL','PnL unit','R');assert.equal(await page.getByRole('spinbutton',{name:'PnL (R)',exact:true}).inputValue(),'2.5');
  // Without a risk, the R cannot be shown, and the money typed is kept.
  await page.getByRole('spinbutton',{name:'Risk ($)',exact:true}).fill('');
  const r=page.getByRole('spinbutton',{name:'PnL (R)',exact:true});assert.equal(await r.inputValue(),'');assert.equal(await r.getAttribute('placeholder'),'Add risk to see R');
  await page.getByRole('spinbutton',{name:'Risk ($)',exact:true}).fill('100');
  await page.getByRole('button',{name:'Save Trade',exact:true}).click();
  await page.locator('[data-slot="sheet-content"]').waitFor({state:'hidden'});
  const saved=JSON.parse(await page.getByTestId('saved-trade').innerText());
  assert.equal(saved.risk_amount,100);assert.equal(saved.pnl_amount,250);
  assert.equal('risk_percent' in saved,false,'Only the value typed is sent');assert.equal('pnl_r' in saved,false);
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS: risk and PnL typed in money are sent as typed, are shown in % and R when the capital and risk are known, and the money is kept when the risk is cleared at 390/1280px.');
}finally{await browser?.close();await server.close();}
