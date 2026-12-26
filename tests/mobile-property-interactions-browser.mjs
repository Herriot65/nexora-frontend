import assert from 'node:assert/strict';
import {createServer} from 'vite';
import { chromium } from "./support/browser.mjs";
const server=await createServer({define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('true')},server:{host:'127.0.0.1',port:4241,strictPort:true}});
await server.listen();let browser;
try{
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(()=>{const own=JSON.stringify(Array.from({length:14},(_,i)=>({id:i+1,section:'setup',label:`Own field ${i+1}`,field_type:['text','number','select'][i%3],options:i%3===2?['One','Two']:[]})));for(const key of ['fixture-custom-definitions','journal_custom_fields_1'])if(!localStorage.getItem(key))localStorage.setItem(key,own);});// The trader's own fields give the core form enough rows to check.
 await page.goto('http://127.0.0.1:4241/tests/trade-form.html?custom=1');
 const side=page.getByRole('combobox',{name:'Side',exact:true});await side.waitFor();
 assert.equal(await page.getByRole('button',{name:'Reorder field Side',exact:true}).isVisible(),false);
 const sideLabel=page.getByRole('button',{name:'Property settings for Side',exact:true});
 await sideLabel.tap();await page.getByRole('menuitem',{name:'Rename',exact:true}).waitFor();
 await page.keyboard.press('Escape');
 const before=await page.locator('[data-trade-field]').evaluateAll(rows=>rows.map(row=>row.dataset.tradeField));
 const from=await sideLabel.boundingBox(),to=await page.getByRole('button',{name:'Property settings for Asset',exact:true}).boundingBox();
 const cdp=await page.context().newCDPSession(page),x=from.x+from.width/2,y=from.y+from.height/2,end=to.y+to.height/2;
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await page.waitForTimeout(550);
 assert.equal(await page.locator('[data-trade-field="side"]').evaluate(el=>el.classList.contains('opacity-50')),true);
 for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+(end-y)*i/8}]});
 await page.waitForTimeout(80);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 const after=await page.locator('[data-trade-field]').evaluateAll(rows=>rows.map(row=>row.dataset.tradeField));
 assert.notDeepEqual(after,before);assert.equal(after[0],'side');assert.equal(await page.getByRole('menu').count(),0);
 // A normal swipe cancels the pending hold and scrolls instead of rearranging.
 const scrollBefore=await page.locator('.trade-panel-body').evaluate(el=>el.scrollTop);
 const label=await sideLabel.boundingBox();
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:label.x+20,y:label.y+15}]});
 for(let i=1;i<=8;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:label.x+20,y:label.y+15-i*12}]});await page.waitForTimeout(20);}
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await page.waitForTimeout(550);
 assert.deepEqual(await page.locator('[data-trade-field]').evaluateAll(rows=>rows.map(row=>row.dataset.tradeField)),after);
 assert.ok(await page.locator('.trade-panel-body').evaluate(el=>el.scrollTop)>scrollBefore);
 await page.locator('.trade-panel-body').evaluate(el=>el.scrollTop=0);
 await side.tap();const panel=page.getByRole('dialog',{name:'Side options',exact:true});await panel.waitFor();
 assert.equal(await panel.getByRole('combobox',{name:'Search Side'}).evaluate(el=>el===document.activeElement),false);
 assert.equal(await panel.getByRole('option',{name:'BUY',exact:true}).isVisible(),true);
 await page.screenshot({path:'/workspace/scratch/mobile-entry-preview/mobile-sheet.png'});
 await panel.getByRole('combobox',{name:'Search Side'}).tap();assert.equal(await panel.getByRole('combobox',{name:'Search Side'}).evaluate(el=>el===document.activeElement),true);
 await panel.getByRole('option',{name:'SELL',exact:true}).tap();await panel.waitFor({state:'hidden'});
 await page.screenshot({path:'/workspace/scratch/mobile-entry-preview/mobile-clean.png'});
 await page.setViewportSize({width:1280,height:900});
 assert.equal(await page.getByRole('button',{name:'Reorder field Side',exact:true}).isVisible(),true);
 assert.deepEqual(errors,[]);await cdp.detach();await page.close();
 console.log('PASS: mobile tap settings, long-press reorder, swipe scrolling, no search autofocus, bottom sheet selection, and desktop grip retained.');
}finally{await browser?.close();await server.close();}
