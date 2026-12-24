import {openTradePicker} from './support/controls.mjs';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {mkdir} from 'node:fs/promises';
import { chromium } from "./support/browser.mjs";
const server=await createServer({server:{host:'127.0.0.1',port:4219,strictPort:true}});await server.listen();let browser;
try {
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4219/tests/trade-form.html?edit=1&options=1');
 await page.evaluate(()=>{
  localStorage.setItem('fixture-custom-definitions',JSON.stringify([
   {id:1,section:'psychology',label:'Psychology dropdown',field_type:'select',options:Array.from({length:35},(_,i)=>`Choice ${i+1}`)},
   {id:2,section:'psychology',label:'Confluences',field_type:'multiselect',options:['Trend','Level','News']},
  ]));
  localStorage.setItem('fixture-option-lists',JSON.stringify({assets:['EURUSD','GBPUSD'],setups:['Breakout','Pullback'],emotionTags:Array.from({length:30},(_,i)=>`Emotion ${i+1}`),mistakeTags:Array.from({length:30},(_,i)=>`Mistake ${i+1}`)}));
 });
 await page.goto('http://127.0.0.1:4219/tests/trade-form.html?edit=1&options=1&custom=1');
 await page.locator('.rich-notes-editor').first().waitFor();
 const labels=['Asset','Reference TF','Opportunity TF','Entry TF','Trend','Session','Setup','Emotion','Mistake','Psychology dropdown','Confluences'];
 async function open(label){return openTradePicker(page,label);}
 async function checkLayout(label) {
  const panel=page.getByRole('dialog',{name:label+' options',exact:true});
  const box=await panel.boundingBox(), viewport=page.viewportSize();
  assert.ok(box.x>=-1&&box.x+box.width<=viewport.width+1,`${label} fits horizontally`);
  assert.ok(box.y>=-1&&box.y+box.height<=viewport.height+1,`${label} fits vertically`);
  assert.ok(box.height<=Math.min(640,viewport.height*.75)+1,`${label} has a bounded height`);
  if(viewport.width<640)assert.ok(Math.abs(box.y+box.height-viewport.height)<2,'Mobile picker stays at the bottom');
  else assert.equal(await panel.getAttribute('data-slot'),'popover-content','Desktop picker is anchored to its trigger');
  assert.equal(await page.locator('[data-option-panel]').count(),1);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
 }
 await mkdir('artifacts/dropdown-layout',{recursive:true});
 for(const [width,height] of [[320,740],[390,844],[768,900],[1280,900],[1280,480],[390,480]]) {
  await page.setViewportSize({width,height});
  for(const label of labels) {
   const panel=await open(label);await checkLayout(label);
   const list=panel.getByRole('listbox');
   if(['Emotion','Mistake','Psychology dropdown'].includes(label)) {
    assert.ok(await list.evaluate(e=>e.scrollHeight>e.clientHeight),'Long option lists scroll internally');
    await list.evaluate(e=>e.scrollTop=e.scrollHeight);assert.ok(await list.evaluate(e=>e.scrollTop>0));
    await list.evaluate(e=>e.scrollTop=0);
    if(width===390&&height===844)await page.screenshot({path:`artifacts/dropdown-layout/${label.replaceAll(' ','-').toLowerCase()}-390.png`});
   }
   if(label==='Mistake') {
    await panel.getByRole('button',{name:'Actions for Mistake 1',exact:true}).click();await checkLayout(label);await panel.getByRole('button',{name:'Cancel',exact:true}).click();await checkLayout(label);
   }
   await page.keyboard.press('Escape');assert.equal(await panel.count(),0);assert.equal(await page.getByRole('button',{name:'Save Trade',exact:true}).isVisible(),true,'Escape closes the list and preserves the trade dialog');
  }
 }
 // Opening another picker closes the previous one; it never covers the editor.
 await page.setViewportSize({width:390,height:844});await open('Emotion');await page.keyboard.press('Escape');await open('Mistake');assert.equal(await page.locator('[data-option-panel]').count(),1);await checkLayout('Mistake');
 await page.keyboard.press('Escape');
 const editor=page.locator('.rich-notes-editor .tiptap').first();await editor.fill('Notes remain editable after using the psychology fields.');assert.match(await editor.innerText(),/Notes remain editable/);
 assert.equal(await page.evaluate(()=>window.__tradeSaves),0);
 assert.deepEqual(errors,[]);
 console.log('PASS: all 11 journal dropdowns use portaled mobile sheets or anchored desktop popovers; bounded scrolling, edit actions, one open list, keyboard dismissal and editable notes at 320/390/768/1280 and short mobile heights.');
} finally {await browser?.close();await server.close();}
