import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from './support/browser.mjs';
import {editProperty,propertyMenu} from './support/controls.mjs';
import {mkdir} from 'node:fs/promises';
// Edit property changes a field's type, asks before clearing values, and never opens the keyboard by itself.
const server=await createServer({define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('false')},server:{host:'127.0.0.1',port:4272,strictPort:true}});await server.listen();let browser;
try{
 browser=await chromium.launch({headless:true});await mkdir('artifacts/trade-form',{recursive:true});
 for(const width of [320,390,1280]){
  const touch=width<1280,context=await browser.newContext({viewport:{width,height:844},hasTouch:touch,isMobile:touch}),page=await context.newPage();page.setDefaultTimeout(8000);
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:4272/tests/trade-form.html?edit=1&custom=1');
  await page.evaluate(()=>localStorage.setItem('fixture-custom-definitions',JSON.stringify([{id:1,section:'setup',label:'Grade',field_type:'text',options:[]}])));await page.reload();
  await page.getByRole('textbox',{name:'Grade',exact:true}).fill('5');
  const typing=()=>page.evaluate(()=>document.activeElement.matches('input,textarea,[contenteditable=true]'));
  let dialog=await editProperty(page,'Grade');await dialog.waitFor();await page.waitForTimeout(250);
  assert.equal(await typing(),false,`${width}px: Edit property must not jump into the name box`);
  assert.equal(await dialog.getByLabel('Field name',{exact:true}).inputValue(),'Grade');
  if(touch)assert.ok(await dialog.locator('input,textarea').evaluateAll(items=>items.every(item=>parseFloat(getComputedStyle(item).fontSize)>=16)),'Inputs under 16px make iOS zoom in');
  const type=dialog.getByRole('combobox',{name:'Field type',exact:true});
  const pick=async name=>{await type.click();await page.getByRole('option',{name,exact:true}).click();};
  assert.match(await type.innerText(),/Text/);await type.click();assert.equal(await page.getByRole('option',{name:'Dropdown',exact:true}).count(),0,'Dropdown is only offered on a field that already is one');await page.keyboard.press('Escape');await pick('Multi-select');await dialog.getByLabel('Options',{exact:true}).waitFor();await pick('Number');
  await dialog.getByRole('combobox',{name:'Decimals',exact:true}).waitFor();await page.screenshot({path:`artifacts/trade-form/field-type-${width}.png`});
  // Values that don't fit: nothing changes until the trader says so.
  await page.evaluate(()=>{window.__typeChangeLost=2;window.__convertedValue=5;});
  await dialog.getByRole('button',{name:'Save',exact:true}).click();await dialog.getByRole('alert').filter({hasText:'2 trades have a value'}).waitFor();await page.waitForTimeout(300);await page.screenshot({path:`artifacts/trade-form/field-type-lost-${width}.png`});
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('fixture-custom-definitions'))[0].field_type),'text');
  await dialog.getByLabel('Field name',{exact:true}).fill('Score');
  await dialog.getByRole('button',{name:'Change type and clear',exact:true}).click();await dialog.waitFor({state:'hidden'});
  const number=page.getByRole('spinbutton',{name:'Score',exact:true});await number.waitFor();assert.equal(await number.inputValue(),'5');
  const last=await page.evaluate(()=>window.__fieldPatches.at(-1));
  assert.deepEqual({label:last.label,field_type:last.field_type,clear:last.clear_values,value:last.value},{label:'Score',field_type:'number',clear:true,value:'5'});
  // Settings of the current type can be edited too, without touching the type.
  dialog=await editProperty(page,'Score');await dialog.getByRole('combobox',{name:'Number format',exact:true}).click();await page.getByRole('option',{name:'Percent (%)',exact:true}).click();
  await dialog.getByRole('button',{name:'Save',exact:true}).click();await dialog.waitFor({state:'hidden'});
  assert.deepEqual(await page.evaluate(()=>window.__fieldPatches.at(-1)),{config:{format:'percent',decimals:2}});
  // A built-in property explains why it has no type picker.
  dialog=await editProperty(page,'Commission');await dialog.getByText("so its type can't be changed").waitFor();assert.equal(await dialog.getByRole('combobox',{name:'Field type',exact:true}).count(),0);await dialog.getByRole('button',{name:'Cancel',exact:true}).click();await dialog.waitFor({state:'hidden'});
  await (await propertyMenu(page,'Score')).getByRole('menuitem',{name:'Rename',exact:true}).click();await page.getByRole('dialog',{name:'Rename property',exact:true}).waitFor();await page.waitForTimeout(250);
  assert.equal(await typing(),!touch,'Rename focuses its box with a mouse and keyboard, not on touch');
  await page.keyboard.press('Escape');await page.getByRole('dialog',{name:'Rename property',exact:true}).waitFor({state:'hidden'});
  await page.getByRole('button',{name:'Add custom field',exact:true}).click();await page.getByRole('dialog',{name:'Add custom field',exact:true}).waitFor();await page.waitForTimeout(250);assert.equal(await typing(),!touch);
  await page.keyboard.press('Escape');
  // A dropdown made earlier keeps its type and value until the trader switches it to a multi-select.
  await page.evaluate(()=>localStorage.setItem('fixture-custom-definitions',JSON.stringify([{id:1,section:'setup',label:'Market',field_type:'select',options:['Trending','Ranging']}])));await page.reload();
  const market=page.getByRole('combobox',{name:'Market',exact:true});await market.click();await page.getByRole('option',{name:'Ranging',exact:true}).click();
  await page.evaluate(()=>{window.__typeChangeLost=0;window.__convertedValue=['Ranging'];});
  dialog=await editProperty(page,'Market');assert.match(await dialog.getByRole('combobox',{name:'Field type',exact:true}).innerText(),/Dropdown/);
  await dialog.getByRole('combobox',{name:'Field type',exact:true}).click();await page.getByRole('option',{name:'Dropdown',exact:true}).waitFor();await page.getByRole('option',{name:'Multi-select',exact:true}).click();
  await dialog.getByRole('button',{name:'Save',exact:true}).click();await dialog.waitFor({state:'hidden'});const tags=page.locator('[data-option-picker="Market"] [data-selected-tags]');await tags.getByText('Ranging',{exact:true}).waitFor();
  await market.click();await page.getByRole('option',{name:'Trending',exact:true}).click();await page.keyboard.press('Escape');await tags.getByText('Trending',{exact:true}).waitFor();await tags.getByText('Ranging',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>window.__tradeSaves),0);assert.deepEqual(errors,[]);await context.close();
 }
 console.log('PASS: Edit property changes type, settings and name, confirms before clearing values, converts the open value, and touch dialogs open without focusing a text box at 320/390/1280px.');
}finally{await browser?.close();await server.close();}
