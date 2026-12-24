import assert from 'node:assert/strict';
import {createServer} from 'vite';
import { chromium } from "./support/browser.mjs";
// The Field type list must follow the wheel or finger exactly: no row jumps, no snap back to the top.
const server=await createServer({define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('false')},server:{host:'127.0.0.1',port:4271,strictPort:true}});await server.listen();let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const width of [320,390,1280]){
  const touch=width<1280,context=await browser.newContext({viewport:{width,height:844},hasTouch:touch,isMobile:touch});
  const page=await context.newPage();page.setDefaultTimeout(10000);
  await page.goto('http://127.0.0.1:4271/tests/trade-form.html?custom=1&edit=1');
  await page.getByRole('button',{name:'Add custom field',exact:true}).click();
  const trigger=page.getByRole('combobox',{name:'Field type',exact:true});
  if(touch)await trigger.tap();else await trigger.click();
  const list=page.locator('[data-radix-select-viewport]');await list.waitFor();
  const read=()=>list.evaluate(async element=>{await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));return {scroll:element.scrollTop,height:element.clientHeight,max:element.scrollHeight-element.clientHeight,row:element.querySelector('[role=option]').getBoundingClientRect().top};});
  const start=await read();assert.ok(start.max>50,'The list must be long enough to scroll');
  const box=await list.boundingBox(),x=box.x+box.width/2,y=box.y+box.height-20;
  const cdp=touch?await context.newCDPSession(page):null;
  if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});else await page.mouse.move(x,y);
  let last=0;
  for(let step=1;step<=10;step++){
   if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-step*20}]});else await page.mouse.wheel(0,20);
   const now=await read();
   assert.ok(now.scroll>=last-1,`${width}px: list snapped back from ${last} to ${now.scroll}`);
   assert.equal(now.height,start.height,`${width}px: list changed height while scrolling`);
   assert.ok(Math.abs(start.row-now.row-now.scroll)<=1,`${width}px: rows jumped while scrolling`);
   last=now.scroll;
  }
  if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.waitForFunction(()=>{const element=document.querySelector('[data-radix-select-viewport]');return element.scrollTop>=element.scrollHeight-element.clientHeight-1;});
  const option=page.getByRole('option',{name:'Files and images',exact:true});
  if(touch)await option.tap();else await option.click();
  assert.match(await trigger.innerText(),/Files and images/);
  await context.close();
 }
 console.log('PASS: the Field type list scrolls smoothly by wheel and touch at 320/390/1280px, and its last option can be picked.');
}finally{await browser?.close();await server.close();}
