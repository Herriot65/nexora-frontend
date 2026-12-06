import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {pathToFileURL} from 'node:url';
import {mkdir} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const server=await createServer({define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('true')},server:{host:'127.0.0.1',port:4235,strictPort:true}});await server.listen();let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const width of [320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:900},hasTouch:true}),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:4235/tests/trade-form.html?custom=1');
  const status=page.getByRole('combobox',{name:'Status',exact:true});await status.waitFor();
  await page.getByRole('button',{name:'Add custom field',exact:true}).click();await page.getByRole('textbox',{name:'Field name',exact:true}).fill('Review tag');await page.getByRole('button',{name:'Add field',exact:true}).click();await page.getByRole('textbox',{name:'Review tag',exact:true}).fill('Patient');
  const fields=await page.locator('[data-trade-field]').evaluateAll(fields=>fields.map(field=>field.dataset.tradeField));
  assert.equal(new Set(fields).size,fields.length);assert.ok(fields.length>=20);
  const casing=await page.locator('.trade-property-heading > label').evaluateAll(labels=>labels.map(label=>getComputedStyle(label).textTransform));
  assert.ok(casing.every(value=>value==='uppercase'));
  assert.equal(await page.getByText('Outcome calculated from PnL and the journal’s break-even threshold. Open until an exit date and PnL are recorded.',{exact:true}).count(),0);
  assert.equal(await page.getByText('Set Risk % and journal starting capital to enter $ or %.',{exact:true}).count(),0);
  await page.getByRole('button',{name:'Status info',exact:true}).click();
  const help=page.getByRole('dialog',{name:'Status info',exact:true});await help.waitFor();assert.match(await help.innerText(),/break-even threshold/);await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'PnL info',exact:true}).click();await page.getByRole('dialog',{name:'PnL info',exact:true}).waitFor();await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Property settings for Status',exact:true}).click();await page.getByRole('menuitem',{name:'Edit property',exact:true}).click();
  let propertyDialog=page.getByRole('dialog',{name:'Edit property',exact:true});await propertyDialog.getByRole('combobox',{name:'Dropdown options',exact:true}).click();const panel=page.getByRole('dialog',{name:'Dropdown options options',exact:true});
  await panel.getByRole('button',{name:'Actions for BE',exact:true}).click();
  await panel.getByRole('radio',{name:'Purple',exact:true}).click();
  const paletteBounds=await panel.boundingBox();assert.ok(paletteBounds.y+paletteBounds.height<=900,'Expanded palette must fit the viewport');
  await panel.getByRole('button',{name:'Edit option description',exact:true}).click();
  await panel.getByRole('textbox',{name:'Option description',exact:true}).fill('Closed near entry, within the journal threshold.');
  await panel.getByRole('button',{name:'Save',exact:true}).click();
  await panel.getByRole('button',{name:'Description for BE',exact:true}).click();assert.match(await panel.innerText(),/Closed near entry/);
  await page.keyboard.press('Escape');await propertyDialog.getByRole('button',{name:'Cancel',exact:true}).click();await status.click();await page.getByRole('option',{name:'BE',exact:true}).click();
  assert.equal(await status.locator('[data-selected-option]').evaluate(element=>getComputedStyle(element).backgroundColor),'rgb(103, 80, 128)');
  await page.getByRole('button',{name:'Customize fields',exact:true}).click();
  await page.setViewportSize({width:1280,height:900});
  const side=page.getByRole('button',{name:'Reorder field Side',exact:true});await side.focus();await page.keyboard.press('ArrowUp');
  assert.equal(await page.locator('[data-trade-field]').first().getAttribute('data-trade-field'),'side');
  const from=await page.getByRole('button',{name:'Reorder field Asset',exact:true}).boundingBox();const to=await side.boundingBox();
  await page.mouse.move(from.x+from.width/2,from.y+from.height/2);await page.mouse.down();await page.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:8});await page.mouse.up();
  assert.equal(await page.locator('[data-trade-field]').first().getAttribute('data-trade-field'),'asset');
  if(width===390){
   const source=await side.boundingBox(),destination=await page.getByRole('button',{name:'Reorder field Asset',exact:true}).boundingBox();
   const cdp=await page.context().newCDPSession(page),x=source.x+source.width/2,y=source.y+source.height/2,end=destination.y+destination.height/2;
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   for(let step=1;step<=8;step++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+(end-y)*step/8}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
   await page.waitForFunction(()=>document.querySelector('[data-trade-field]')?.dataset.tradeField==='side',undefined,{timeout:3000});
  }else{await side.focus();await page.keyboard.press('ArrowUp');}
  assert.equal(await page.locator('[data-trade-field]').first().getAttribute('data-trade-field'),'side');
  const custom=page.getByRole('button',{name:'Reorder field Review tag',exact:true});await custom.focus();await page.keyboard.press('ArrowUp');
  assert.equal(await page.getByRole('textbox',{name:'Review tag',exact:true}).inputValue(),'Patient');
  await page.getByRole('button',{name:'Done',exact:true}).click();
  assert.ok(await page.getByRole('button',{name:/Reorder field/}).count()>0,'Field drag handles must remain available outside Customize fields');
  await page.setViewportSize({width,height:900});
  await page.reload();await status.waitFor();assert.equal(await page.locator('[data-trade-field]').first().getAttribute('data-trade-field'),'side');
  await page.getByRole('button',{name:'Property settings for Status',exact:true}).click();await page.getByRole('menuitem',{name:'Edit property',exact:true}).click();propertyDialog=page.getByRole('dialog',{name:'Edit property',exact:true});await propertyDialog.getByRole('combobox',{name:'Dropdown options',exact:true}).click();await panel.getByRole('button',{name:'Actions for BE',exact:true}).click();assert.equal(await panel.getByRole('radio',{name:'Purple',exact:true}).getAttribute('aria-checked'),'true');
  await panel.getByRole('button',{name:'Edit option description',exact:true}).click();assert.match(await panel.getByRole('textbox',{name:'Option description',exact:true}).inputValue(),/Closed near entry/);
  await panel.getByRole('button',{name:'Cancel',exact:true}).click();await page.keyboard.press('Escape');await propertyDialog.getByRole('button',{name:'Cancel',exact:true}).click();
  await mkdir('/workspace/scratch/mobile-entry-preview',{recursive:true});await page.locator('.trade-panel-body').evaluate(element=>{element.scrollTop=0;});await page.screenshot({path:`/workspace/scratch/mobile-entry-preview/appearance-${width}.png`});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.equal(await page.evaluate(()=>window.__tradeSaves),0);assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS: uppercase field labels, compact info controls, colors/descriptions for fixed options, mouse/keyboard field reorder, reload persistence, no form submission and no overflow at 320/390/1280px.');
}finally{await browser?.close();await server.close();}
