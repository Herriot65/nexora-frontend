import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const server=await createServer({define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('true')},server:{host:'127.0.0.1',port:4237,strictPort:true}});await server.listen();let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const width of [320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:740},hasTouch:true});
  await page.goto('http://127.0.0.1:4237/tests/trade-form.html');
  await page.getByRole('button',{name:'Property settings for Status',exact:true}).click();await page.getByRole('menuitem',{name:'Edit property',exact:true}).click();const propertyDialog=page.getByRole('dialog',{name:'Edit property',exact:true});await propertyDialog.getByRole('combobox',{name:'Dropdown options',exact:true}).click();
  const panel=page.getByRole('dialog',{name:'Dropdown options options',exact:true});await panel.getByRole('button',{name:'Actions for BE',exact:true}).click();
  const scroll=panel.locator('[data-option-scroll="settings"]');
  await scroll.evaluate(element=>{element.scrollTop=0;});
  const bounds=await scroll.boundingBox();await page.mouse.move(bounds.x+bounds.width/2,bounds.y+bounds.height/2);await page.mouse.wheel(0,250);
  await page.waitForFunction(()=>document.querySelector('[data-option-scroll="settings"]')?.scrollTop>20,undefined,{timeout:3000});
  await panel.getByRole('radio',{name:'Red',exact:true}).click();assert.equal(await panel.getByRole('radio',{name:'Red',exact:true}).getAttribute('aria-checked'),'true');
  if(width===390){
   await scroll.evaluate(element=>{element.scrollTop=0;});
   const before=await page.locator('.trade-panel-body').evaluate(element=>element.scrollTop),b=await scroll.boundingBox(),cdp=await page.context().newCDPSession(page),x=b.x+b.width/2,y=b.y+b.height-20;
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   for(let step=1;step<=8;step++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-step*15}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
   await page.waitForFunction(()=>document.querySelector('[data-option-scroll="settings"]')?.scrollTop>20,undefined,{timeout:3000});
   assert.equal(await page.locator('.trade-panel-body').evaluate(element=>element.scrollTop),before,'Swipe must scroll the menu, not the form');
  }
  await page.keyboard.press('Escape');await propertyDialog.getByRole('button',{name:'Cancel',exact:true}).click();
  await page.getByRole('button',{name:'Reference TF',exact:true}).click();
  const list=page.getByRole('dialog',{name:'Reference TF options',exact:true}).locator('[data-option-scroll="options"]');
  const box=await list.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.wheel(0,400);
  await page.waitForFunction(()=>document.querySelector('[data-option-scroll="options"]')?.scrollTop>20,undefined,{timeout:3000});
  await page.close();
 }
 console.log('PASS: option list and color settings scroll with wheel at 320/390/1280px; phone swipes scroll the settings menu without moving the trade form.');
}finally{await browser?.close();await server.close();}
