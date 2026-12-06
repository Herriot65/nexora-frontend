import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const server=await createServer({server:{host:'127.0.0.1',port:4232,strictPort:true}});await server.listen();let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const width of [320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:844},hasTouch:true}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:4232/tests/option-picker.html');
  const trigger=page.getByRole('combobox',{name:'Side',exact:true,includeHidden:true});await trigger.click();
  const panel=page.getByRole('dialog',{name:'Side options',exact:true});await panel.waitFor();
  const a=await trigger.boundingBox(),b=await panel.boundingBox();
  if(width>=640)assert.ok(b.y>=a.y+a.height-1,'Desktop dropdown must open below the trigger');
  else assert.ok(Math.abs(b.y+b.height-844)<2,'Mobile picker must sit at the bottom');
  assert.ok(b.x>=0&&b.x+b.width<=width+1,'Dropdown must fit screen width');
  assert.ok(b.y+b.height<=844,'Dropdown must fit viewport height');
  const search=panel.getByRole('combobox',{name:'Search Side',exact:true});
  assert.equal(await search.evaluate(element=>element===document.activeElement),width>=640);
  await search.fill('sell');assert.equal(await panel.getByRole('option').count(),2);
  await panel.getByRole('option',{name:'SELL LIMIT',exact:true}).click();
  assert.equal(await page.getByLabel('Selected value').innerText(),'SELL LIMIT');
  await trigger.click();
  await panel.getByRole('combobox',{name:'Search Side',exact:true}).fill('New side');
  await page.keyboard.press('Enter');assert.equal(await page.getByLabel('Selected value').innerText(),'New side');
  assert.equal(await trigger.getAttribute('aria-expanded'),'true','Creating an option must keep the dropdown open');
  await panel.getByRole('button',{name:'Actions for New side',exact:true}).click();
  await panel.getByRole('radio',{name:'Blue',exact:true}).click();
  await panel.getByRole('textbox',{name:'Option name',exact:true}).fill('Renamed side');
  await panel.getByRole('button',{name:'Edit option description',exact:true}).click();
  await panel.getByRole('textbox',{name:'Option description',exact:true}).fill('A custom execution label.');
  await panel.getByRole('button',{name:'Save',exact:true}).click();
  await panel.getByRole('option',{name:'Renamed side',exact:true}).click();
  assert.equal(await trigger.locator('[data-selected-option]').evaluate(element=>getComputedStyle(element).backgroundColor),'rgb(52, 95, 135)');
  await trigger.click();await panel.getByRole('button',{name:'Description for Renamed side',exact:true}).click();assert.match(await panel.innerText(),/custom execution label/);
  await panel.getByRole('button',{name:'Actions for Renamed side',exact:true}).click();await panel.getByRole('button',{name:'Delete',exact:true}).click();
  assert.equal(await panel.getByRole('option',{name:'Renamed side',exact:true}).count(),0);
  const handle=panel.getByRole('button',{name:'Reorder BUY',exact:true});
  await handle.focus();await page.keyboard.press('ArrowDown');
  await page.waitForFunction(()=>document.querySelector('[role="option"]')?.textContent.includes('SELL'));
  const from=await panel.getByRole('button',{name:'Reorder ANY',exact:true}).boundingBox();
  const to=await panel.getByRole('button',{name:'Reorder SELL',exact:true}).boundingBox();
  await page.mouse.move(from.x+from.width/2,from.y+from.height/2);await page.mouse.down();
  await page.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:8});await page.mouse.up();
  await page.waitForFunction(()=>document.querySelector('[role="option"]')?.textContent.includes('ANY'));
  if(width===390){
   const source=await panel.getByRole('button',{name:'Reorder BUY',exact:true}).boundingBox(),destination=await panel.getByRole('button',{name:'Reorder ANY',exact:true}).boundingBox();
   const cdp=await page.context().newCDPSession(page),x=source.x+source.width/2,y=source.y+source.height/2,end=destination.y+destination.height/2;
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   for(let step=1;step<=8;step++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+(end-y)*step/8}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
   await page.waitForFunction(()=>document.querySelector('[role="option"]')?.textContent.trim()==='BUY',undefined,{timeout:3000});
  }

  await page.keyboard.press('Escape');await panel.waitFor({state:'hidden'});
  await page.reload();await trigger.click();
  assert.match(await panel.getByRole('option').first().innerText(),width===390?/BUY/:/ANY/);
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>!!window.__submitted),false);assert.deepEqual(errors,[]);
  await page.close();
 }
 console.log('PASS: downward placement, viewport bounds, focus/search/create, pointer and keyboard reorder, persistent order, Escape and no parent form submission at 320/390/1280px.');
}finally{await browser?.close();await server.close();}
