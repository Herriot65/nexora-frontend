import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {mkdir} from 'node:fs/promises';
import {chromium} from './support/browser.mjs';
const server=await createServer({server:{host:'127.0.0.1',port:4262,strictPort:true}});await server.listen();let browser;
try {
 browser=await chromium.launch({headless:true});await mkdir('artifacts/trade-columns',{recursive:true});
 for(const width of [1280,390]) {
  const page=await browser.newPage({viewport:{width,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('nexora_entry_fields:browser:journal:1',JSON.stringify({asset:{label:'Pairs'},opportunity_timeframe:{label:'Opportunity frame',visible:true,shown:true},...Object.fromEntries(['reference_timeframe','trade_score','entry_timeframe','trend_direction','session','setup','emotions','mistakes','notes','screenshots','trade-exit-reason','commission','swap'].map(id=>[id,{visible:true,shown:true}]))})));
  await page.goto('http://127.0.0.1:4262/tests/trades-list.html?columns=1');await page.getByText('65 trades',{exact:true}).waitFor();
  assert.equal(await page.locator('.trade-table-actions').getByText('65 trades',{exact:true}).count(),0);
  assert.equal(await page.locator('.nx-table').getByText('65 trades',{exact:true}).count(),1);
  await page.getByRole('button',{name:'Columns',exact:true}).click();const picker=page.getByRole('dialog',{name:'Visible columns',exact:true});
  for(const label of ['Pairs','Entry date/time','Exit date/time','Exit reason','Mindset'])await picker.getByRole('checkbox',{name:label,exact:true}).waitFor();
  // Removed built-in fields never come back as columns, whatever an old saved layout says.
  for(const label of ['Opportunity frame','Reference TF','Session','Setup','Trade score','Emotion','Mistake','Commission','General trade notes','Trade Screenshots'])assert.equal(await picker.getByRole('checkbox',{name:label,exact:true}).count(),0,label);
  assert.equal(await picker.getByText('BUY side labels',{exact:true}).count(),0);assert.equal(await picker.locator('input[type=checkbox],select').count(),0,'Columns uses custom selectable rows');
  for(const label of ['Exit reason','Mindset','Plan followed','Count'])await picker.getByRole('checkbox',{name:label,exact:true}).check();
  const box=await picker.boundingBox();assert.ok(box.x>=0&&box.x+box.width<=width+1);await picker.screenshot({path:`artifacts/trade-columns/columns-${width}.png`});
  await page.keyboard.press('Escape');
  for(const label of ['Exit reason','Mindset','Plan followed','Count'])await page.getByRole('columnheader',{name:label,exact:true}).waitFor();
  const row=page.locator('tbody tr').first();for(const text of ['TP','Patient','No','0.00'])assert.ok(await row.getByText(text,{exact:true}).count()>0,text);
  await page.reload();await page.getByRole('columnheader',{name:'Mindset',exact:true}).waitFor();
  await page.evaluate(()=>{window.__columnFields=window.__columnFields.filter(f=>f.id!==104).map(f=>f.id===103?{...f,label:'Mindset now'}:f);});
  await page.getByRole('button',{name:'Columns',exact:true}).click();await picker.getByRole('checkbox',{name:'Mindset now',exact:true}).waitFor();assert.equal(await picker.getByRole('checkbox',{name:'Plan followed',exact:true}).count(),0);
  await page.keyboard.press('Escape');
  await page.evaluate(()=>{
   const propertiesKey='nexora_option_appearance:browser:1:__properties__';const propertyValue=JSON.stringify({'trade-exit-reason':{label:'Exit plan'},'custom-103':{label:'Focus'},'custom-105':{hidden:true},setup:{hidden:true}});localStorage.setItem(propertiesKey,propertyValue);window.dispatchEvent(new StorageEvent('storage',{key:propertiesKey,newValue:propertyValue}));
   const preferencesKey='nexora_entry_fields:browser:journal:1';localStorage.setItem(preferencesKey,JSON.stringify({asset:{label:'Instruments'},session:{visible:false},notes:{visible:true,shown:true},screenshots:{visible:true,shown:true},'trade-exit-reason':{visible:true,shown:true}}));
   const orderKey='nexora_dropdown_order:browser:1:__trade_fields__';const orderValue=JSON.stringify(['custom-103','trade-exit-reason','asset']);localStorage.setItem(orderKey,orderValue);window.dispatchEvent(new StorageEvent('storage',{key:orderKey,newValue:orderValue}));
  });
  await page.getByRole('button',{name:'Columns',exact:true}).click();await picker.getByRole('checkbox',{name:'Focus',exact:true}).waitFor();await picker.getByRole('checkbox',{name:'Instruments',exact:true}).waitFor();
  for(const label of ['Session','Setup','Count','Mindset now'])assert.equal(await picker.getByRole('checkbox',{name:label,exact:true}).count(),0,`${label} must not remain stale`);
  for(const label of ['General trade notes','Trade Screenshots'])assert.equal(await picker.getByRole('checkbox',{name:label,exact:true}).count(),0,label);
  assert.deepEqual((await picker.getByRole('checkbox').allTextContents()).slice(0,2),['Focus','Instruments']);
  await page.keyboard.press('Escape');assert.equal(await page.getByRole('columnheader',{name:'Count',exact:true}).count(),0,'Hiding a dialog field also removes its selected table column');
  assert.deepEqual((await page.getByRole('columnheader').allTextContents()).slice(0,2).map(text=>text.replace(/[↑↓↕]/g,'').trim()),['Focus','Instruments']);
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS: current/renamed/custom columns, custom Side and Exit reason values, false/zero values, saved visibility, metadata refresh, mobile bounds and ledger trade count.');
} finally {await browser?.close();await server.close();}
