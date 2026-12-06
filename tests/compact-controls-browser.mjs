import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const server=await createServer({define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('true')},server:{host:'127.0.0.1',port:4240,strictPort:true}});await server.listen();let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const width of [320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>localStorage.setItem('nexora_timeframe_favorites:browser:trade-reference_timeframe',JSON.stringify(['H4'])));
  await page.goto('http://127.0.0.1:4240/tests/trade-form.html?custom=1');
  const side=page.getByRole('combobox',{name:'Side',exact:true});await side.click();await page.getByRole('option',{name:'BUY',exact:true}).click();await side.click();let panel=page.getByRole('dialog',{name:'Side options',exact:true});
  await panel.getByRole('button',{name:'Actions for BUY',exact:true}).click();const name=panel.getByRole('textbox',{name:'Option name',exact:true});assert.equal(await name.getAttribute('readonly'),null);await name.fill('LONG');
  assert.ok((await panel.getByRole('button',{name:'Save',exact:true}).boundingBox()).height<=32);
  assert.ok((await panel.getByRole('button',{name:'Cancel',exact:true}).boundingBox()).height<=32);
  await panel.getByRole('button',{name:'Save',exact:true}).click();await panel.getByRole('option',{name:'LONG',exact:true}).click();assert.match(await side.innerText(),/LONG/);
  await side.click();await panel.getByRole('button',{name:'Actions for SELL',exact:true}).click();await panel.getByRole('button',{name:'Delete',exact:true}).click();assert.equal(await panel.getByRole('option',{name:'SELL',exact:true}).count(),0);await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Property settings for Side',exact:true}).click();await page.getByRole('menuitem',{name:'Edit property',exact:true}).click();let dialog=page.getByRole('dialog',{name:'Edit property',exact:true});await dialog.getByRole('combobox',{name:'Dropdown options',exact:true}).click();panel=page.getByRole('dialog',{name:'Dropdown options options',exact:true});await panel.getByLabel('Show deleted built-in options').check();await panel.getByRole('button',{name:'Actions for SELL',exact:true}).click();await panel.getByRole('button',{name:'Restore option',exact:true}).click();await page.keyboard.press('Escape');await dialog.getByRole('button',{name:'Cancel',exact:true}).click();
  for(const [label,group] of [['Risk','Risk unit'],['PnL','PnL unit'],['Trade score','Quality rating style']]){
   assert.equal(await page.getByRole('group',{name:group,exact:true}).count(),0,'Selector groups must not occupy the entry row');
   await page.getByRole('button',{name:`Property settings for ${label}`,exact:true}).click();await page.getByRole('menuitem',{name:'Edit property',exact:true}).click();dialog=page.getByRole('dialog',{name:'Edit property',exact:true});
   await dialog.getByRole('group',{name:group,exact:true}).waitFor();
   if(label==='Risk')await dialog.getByRole('button',{name:'$',exact:true}).click();
   await dialog.getByRole('button',{name:'Cancel',exact:true}).click();
  }
  assert.equal(await page.getByRole('spinbutton',{name:'Risk ($)',exact:true}).count(),1);
  assert.equal(await page.getByRole('group',{name:'Reference TF favorites',exact:true}).count(),0);await page.getByRole('button',{name:'Property settings for Reference TF',exact:true}).click();await page.getByRole('menuitem',{name:'Edit property',exact:true}).click();dialog=page.getByRole('dialog',{name:'Edit property',exact:true});await dialog.getByRole('group',{name:'Favorite options',exact:true}).getByRole('button',{name:'H4',exact:true}).click();await dialog.getByRole('button',{name:'Cancel',exact:true}).click();assert.match(await page.getByRole('button',{name:'Reference TF',exact:true}).innerText(),/H4/);
  for(const [field,option,key] of [['Emotion','Calm','emotions'],['Mistake','Overtraded','mistakes']]){
   await page.getByRole('combobox',{name:field,exact:true}).click();await page.getByRole('option',{name:option,exact:true}).click();await page.keyboard.press('Escape');
   if(width<640){const slot=page.locator(`[data-trade-field="${key}"]`);await slot.scrollIntoViewIfNeeded();const label=await slot.locator('.trade-property-trigger').boundingBox(),tag=await slot.locator('[data-selected-tags] > span').first().boundingBox();assert.ok(tag.x>=label.x+label.width,'Selected tags must be in the value column');assert.ok(Math.abs(tag.y-label.y)<20,'Selected tags must share the label row');}
  }
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.getByRole('combobox',{name:'Asset',exact:true}).click();await page.getByRole('option',{name:'EURUSD',exact:true}).click();await page.getByRole('button',{name:'Entry date/time',exact:true}).click();await page.getByRole('button',{name:'Now',exact:true}).click();await page.getByRole('button',{name:'Done',exact:true}).click();await page.getByRole('button',{name:'Save Trade',exact:true}).click();await page.locator('[data-slot="sheet-content"]').waitFor({state:'hidden'});const saved=JSON.parse(await page.getByTestId('saved-trade').innerText());assert.equal(saved.side,'BUY','Display-label edits must preserve calculation values');assert.equal(saved.status,null);
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS: editable fixed-option labels, compact Save/Cancel, delete/restore choices, unit/rating groups in property settings and inline emotion/mistake tags at 320/390/1280px.');
}finally{await browser?.close();await server.close();}
